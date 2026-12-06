import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { fileURLToPath } from 'node:url';
import { rmSync } from 'node:fs';

// The service uses db.transaction(), after which libsql opens a fresh
// connection; a :memory: DB would be empty there, so this test uses a
// throwaway file DB in the OS temp directory instead.
const tmpDir = await vi.hoisted(async () => {
  const { mkdtempSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const dir = mkdtempSync(join(tmpdir(), 'password-reset-test-'));
  process.env.DATABASE_URL = `file:${join(dir, 'test.db')}`;
  return dir;
});
vi.mock('resend', () => ({
  Resend: class {
    emails = { send: vi.fn().mockResolvedValue({}) };
  },
}));

import { migrate } from 'drizzle-orm/libsql/migrator';
import { db } from '@/db';
import { passwordResetTokens, users } from '@/db/schema';
import { requestPasswordReset } from './password-reset';

beforeAll(async () => {
  if (!process.env.DATABASE_URL?.startsWith(`file:${tmpDir}`)) throw new Error('refusing to run against a real database');
  await migrate(db, { migrationsFolder: fileURLToPath(new URL('../../drizzle', import.meta.url)) });
  await db.insert(users).values([
    { id: 1, email: 'pat@example.com', passwordHash: 'h1', name: 'Pat', userType: 'parent' },
    { id: 2, email: 'lee@example.com', passwordHash: 'h2', name: 'Lee', userType: 'parent' },
  ]);
});

afterAll(() => {
  rmSync(tmpDir, { recursive: true, force: true });
});

describe('requestPasswordReset', () => {
  it("clears other users' expired tokens and keeps their live ones", async () => {
    await db.insert(passwordResetTokens).values([
      { userId: 2, tokenHash: 'expired', expiresAt: '2000-01-01T00:00:00.000Z' },
      { userId: 2, tokenHash: 'live', expiresAt: '2099-01-01T00:00:00.000Z' },
    ]);

    expect(await requestPasswordReset('pat@example.com', 'http://localhost:3000')).toBe('sent');

    const rows = await db.select().from(passwordResetTokens);
    expect(rows.map((r) => [r.userId, r.tokenHash === 'live' ? 'live' : r.tokenHash === 'expired' ? 'expired' : 'new'])).toEqual([
      [2, 'live'],
      [1, 'new'],
    ]);
  });

  it('answers unknown_email without touching any tokens', async () => {
    const before = await db.select().from(passwordResetTokens);
    expect(await requestPasswordReset('nobody@example.com', 'http://localhost:3000')).toBe('unknown_email');
    expect(await db.select().from(passwordResetTokens)).toEqual(before);
  });
});
