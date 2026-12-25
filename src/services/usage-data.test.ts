import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import { fileURLToPath } from 'node:url';

// The family usage setting and notice record. Runs against an in-memory DB.
vi.hoisted(() => {
  process.env.DATABASE_URL = ':memory:';
});

import { migrate } from 'drizzle-orm/libsql/migrator';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { passwordResetTokens, trips, users } from '@/db/schema';
import { usageApiFields } from '@/lib/usage';
import { ValidationError } from './errors';
import { familyUsage, setFamilyUsage } from './usage-data';

beforeAll(async () => {
  if (process.env.DATABASE_URL !== ':memory:') throw new Error('refusing to run against a real database');
  await migrate(db, { migrationsFolder: fileURLToPath(new URL('../../drizzle', import.meta.url)) });
});

beforeEach(async () => {
  await db.delete(passwordResetTokens);
  await db.delete(trips);
  await db.delete(users);
});

async function seedFamily() {
  const [parent] = await db
    .insert(users)
    .values({ email: 'p@example.com', passwordHash: 'x', name: 'Parent', userType: 'parent' })
    .returning({ id: users.id });
  const [student] = await db
    .insert(users)
    .values({ email: 's@example.com', passwordHash: 'x', name: 'Student', userType: 'student', parentId: parent.id })
    .returning({ id: users.id });
  return { parentId: parent.id, studentId: student.id };
}

describe('familyUsage', () => {
  it('starts on but unseen for a family that predates the notice (E04-REQ-10, E04-REQ-29)', async () => {
    const { parentId } = await seedFamily();
    expect(await familyUsage(parentId)).toEqual({ usageOn: true, noticeSeen: false });
  });

  it('shares nothing for a missing or non-parent id', async () => {
    const { studentId } = await seedFamily();
    expect(await familyUsage(studentId)).toEqual({ usageOn: false, noticeSeen: false });
    expect(await familyUsage(999999)).toEqual({ usageOn: false, noticeSeen: false });
  });

  it('keeps every account in an unseen family disabled', async () => {
    const { parentId, studentId } = await seedFamily();
    const family = await familyUsage(parentId);
    const secret = 'test-only';
    expect(usageApiFields({ id: parentId, userType: 'parent', parentId: null }, family, { live: true, secret }).usageDataEnabled).toBe(false);
    expect(usageApiFields({ id: studentId, userType: 'student', parentId }, family, { live: true, secret }).usageDataEnabled).toBe(false);
  });
});

describe('setFamilyUsage', () => {
  it('records the notice once and keeps the first date (E04-REQ-28)', async () => {
    const { parentId } = await seedFamily();
    expect(await setFamilyUsage(parentId, { noticeSeen: true })).toEqual({ usageOn: true, noticeSeen: true });
    const [first] = await db.select({ at: users.usageNoticeAt }).from(users).where(eq(users.id, parentId));
    expect(first.at).toMatch(/^\d{4}-\d{2}-\d{2}T/);

    await new Promise((r) => setTimeout(r, 5));
    await setFamilyUsage(parentId, { noticeSeen: true });
    const [again] = await db.select({ at: users.usageNoticeAt }).from(users).where(eq(users.id, parentId));
    expect(again.at).toBe(first.at);
  });

  it('saves off, then on, for the whole family, on the parent row only (E04-REQ-09)', async () => {
    const { parentId, studentId } = await seedFamily();
    expect(await setFamilyUsage(parentId, { enabled: false })).toEqual({ usageOn: false, noticeSeen: true });
    expect(await setFamilyUsage(parentId, { enabled: true })).toEqual({ usageOn: true, noticeSeen: true });
    const [student] = await db
      .select({ usageData: users.usageData, usageNoticeAt: users.usageNoticeAt })
      .from(users)
      .where(eq(users.id, studentId));
    expect(student).toEqual({ usageData: null, usageNoticeAt: null });
  });

  it('never writes a student row', async () => {
    const { studentId } = await seedFamily();
    await setFamilyUsage(studentId, { enabled: false, noticeSeen: true });
    const [student] = await db
      .select({ usageData: users.usageData, usageNoticeAt: users.usageNoticeAt })
      .from(users)
      .where(eq(users.id, studentId));
    expect(student).toEqual({ usageData: null, usageNoticeAt: null });
  });

  it('rejects a wrong type, a false notice and an empty update', async () => {
    const { parentId } = await seedFamily();
    await expect(setFamilyUsage(parentId, { enabled: 'yes' })).rejects.toBeInstanceOf(ValidationError);
    await expect(setFamilyUsage(parentId, { noticeSeen: false })).rejects.toBeInstanceOf(ValidationError);
    await expect(setFamilyUsage(parentId, {})).rejects.toBeInstanceOf(ValidationError);
    expect(await familyUsage(parentId)).toEqual({ usageOn: true, noticeSeen: false });
  });
});
