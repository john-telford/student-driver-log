import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import { fileURLToPath } from 'node:url';

// Story 1.2 (E01-REQ-10): a parent changes a student's state on the students
// page. Runs against an in-memory DB; only the session and revalidatePath are
// stubbed.
vi.hoisted(() => {
  process.env.DATABASE_URL = ':memory:';
});
const session = vi.hoisted(() => ({ current: null as unknown }));
vi.mock('@/auth', () => ({ auth: async () => session.current }));
const revalidatePath = vi.hoisted(() => vi.fn());
vi.mock('next/cache', () => ({ revalidatePath }));

import { migrate } from 'drizzle-orm/libsql/migrator';
import { eq, sql } from 'drizzle-orm';
import { db } from '@/db';
import { trips, users } from '@/db/schema';
import { changeStudentStateAction } from './actions';

const trip = { tripDate: '2026-10-01', locationType: 'highway', weather: 'clear', daytimeMinutes: 30 } as const;

beforeAll(async () => {
  if (process.env.DATABASE_URL !== ':memory:') throw new Error('refusing to run against a real database');
  await migrate(db, { migrationsFolder: fileURLToPath(new URL('../../../../drizzle', import.meta.url)) });
  await db.insert(users).values([
    { id: 1, email: 'p@example.com', passwordHash: 'x', name: 'Parent', userType: 'parent' },
    { id: 2, email: 's@example.com', passwordHash: 'x', name: 'Avery', userType: 'student', parentId: 1 },
    { id: 3, email: 'other@example.com', passwordHash: 'x', name: 'Other Parent', userType: 'parent' },
    { id: 4, email: 'o@example.com', passwordHash: 'x', name: 'Casey', userType: 'student', parentId: 3 },
  ]);
  await db.insert(trips).values([
    { ...trip, studentId: 2, createdBy: 1 },
    { ...trip, studentId: 2, createdBy: 2, nighttimeMinutes: 45 },
  ]);
});

beforeEach(async () => {
  // IL is the only supported code and every row defaults to it, so start the
  // students at a value no rule set has: a save must visibly change one row.
  await db.run(sql`UPDATE users SET state = 'XX' WHERE user_type = 'student'`);
  session.current = { user: { id: '1', userType: 'parent' } };
  revalidatePath.mockClear();
});

function form(studentId: string | number, state: string): FormData {
  const f = new FormData();
  f.set('studentId', String(studentId));
  f.set('state', state);
  return f;
}

async function stateOf(id: number) {
  const [row] = await db.select({ state: users.state }).from(users).where(eq(users.id, id));
  return row.state;
}

describe('changeStudentStateAction', () => {
  it("saves the parent's student's state and keeps their trips", async () => {
    const before = await db.select().from(trips).where(eq(trips.studentId, 2)).orderBy(trips.id);
    expect(before).toHaveLength(2);

    const res = await changeStudentStateAction(undefined, form(2, 'IL'));
    expect(res).toEqual({ saved: true });
    expect(await stateOf(2)).toBe('IL');
    expect(await stateOf(4)).toBe('XX');
    expect(await db.select().from(trips).where(eq(trips.studentId, 2)).orderBy(trips.id)).toEqual(before);
    expect(revalidatePath).toHaveBeenCalledWith('/students');
    expect(revalidatePath).toHaveBeenCalledWith('/dashboard');
  });

  it("refuses another family's student", async () => {
    const res = await changeStudentStateAction(undefined, form(4, 'IL'));
    expect(res).toEqual({ errors: { form: 'Student not found.' } });
    expect(await stateOf(4)).toBe('XX');
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('refuses a missing or malformed student id', async () => {
    for (const id of ['', 'abc', '-1', '2.5']) {
      expect(await changeStudentStateAction(undefined, form(id, 'IL'))).toEqual({ errors: { form: 'Student not found.' } });
    }
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('refuses an unsupported state under the state field', async () => {
    const res = await changeStudentStateAction(undefined, form(2, 'ZZ'));
    expect(res).toEqual({ errors: { state: 'Choose a supported state.' } });
    expect(await stateOf(2)).toBe('XX');
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('refuses a student session and logs web.forbidden', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    session.current = { user: { id: '2', userType: 'student' } };
    const res = await changeStudentStateAction(undefined, form(2, 'IL'));
    expect(res).toEqual({ errors: { form: 'Unauthorized.' } });
    const events = warn.mock.calls
      .map((c) => String(c[0]))
      .filter((l) => l.startsWith('SEC '))
      .map((l) => JSON.parse(l.slice(4)));
    expect(events).toEqual([expect.objectContaining({ event: 'web.forbidden', userId: 2, outcome: 'change_student_state' })]);
    expect(revalidatePath).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('logs a state change and a probe for another family\'s student', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await changeStudentStateAction(undefined, form(2, 'IL'));
    await changeStudentStateAction(undefined, form(4, 'IL'));
    const events = warn.mock.calls
      .map((c) => String(c[0]))
      .filter((l) => l.startsWith('SEC '))
      .map((l) => JSON.parse(l.slice(4)));
    expect(events).toEqual([
      expect.objectContaining({ event: 'student.state_changed', userId: 1, path: 'students/2', outcome: 'IL' }),
      expect.objectContaining({ event: 'student.not_found', userId: 1, path: 'students/4', outcome: 'change_state' }),
    ]);
    warn.mockRestore();
  });

  it('refuses without a session', async () => {
    session.current = null;
    expect(await changeStudentStateAction(undefined, form(2, 'IL'))).toEqual({ errors: { form: 'Unauthorized.' } });
  });
});
