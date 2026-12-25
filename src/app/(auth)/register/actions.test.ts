import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import { fileURLToPath } from 'node:url';

// Registration applies the password rule with the new account's name and
// email. Runs against an in-memory DB; only the post-signup sign-in is stubbed.
vi.hoisted(() => {
  process.env.DATABASE_URL = ':memory:';
});
const signIn = vi.hoisted(() => vi.fn(async () => undefined));
vi.mock('@/auth', () => ({ signIn }));

import { migrate } from 'drizzle-orm/libsql/migrator';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { users } from '@/db/schema';
import { registerAction } from './actions';

beforeAll(async () => {
  if (process.env.DATABASE_URL !== ':memory:') throw new Error('refusing to run against a real database');
  await migrate(db, { migrationsFolder: fileURLToPath(new URL('../../../../drizzle', import.meta.url)) });
});

beforeEach(() => {
  signIn.mockClear();
});

function form(name: string, email: string, password: string): FormData {
  const f = new FormData();
  f.set('name', name);
  f.set('email', email);
  f.set('password', password);
  return f;
}

async function userExists(email: string) {
  return (await db.select().from(users).where(eq(users.email, email))).length > 0;
}

describe('registerAction password rule', () => {
  it('rejects a common password and creates no account', async () => {
    const res = await registerAction(undefined, form('Pat Lee', 'pat@example.com', 'Football'));
    expect(res).toEqual({ errors: { password: 'That password is too common. Choose something harder to guess.' }, usageOn: false });
    expect(await userExists('pat@example.com')).toBe(false);
    expect(signIn).not.toHaveBeenCalled();
  });

  it("rejects a password containing the user's name", async () => {
    const res = await registerAction(undefined, form('Pat Morgan', 'pat@example.com', 'morgan-river-9'));
    expect(res).toEqual({ errors: { password: "Password can't contain your name or email address." }, usageOn: false });
    expect(await userExists('pat@example.com')).toBe(false);
  });

  it("rejects a password containing the email's local part", async () => {
    const res = await registerAction(undefined, form('Pat Lee', 'driverdad@example.com', 'x-DriverDad-1'));
    expect(res).toEqual({ errors: { password: "Password can't contain your name or email address." }, usageOn: false });
  });

  it('still enforces the 8-character minimum', async () => {
    const res = await registerAction(undefined, form('Pat Lee', 'pat@example.com', 'k7#vQ2m'));
    expect(res).toEqual({ errors: { password: 'Password must be at least 8 characters.' }, usageOn: false });
  });

  it('creates the account and signs in with an acceptable password', async () => {
    const res = await registerAction(undefined, form('Pat Lee', 'pat@example.com', 'gravel-lantern-42'));
    expect(res).toBeUndefined();
    expect(await userExists('pat@example.com')).toBe(true);
    expect(signIn).toHaveBeenCalledOnce();
  });

  it('logs register events for a new account and a duplicate email, without the email', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await registerAction(undefined, form('Sam Ray', 'sam@example.com', 'gravel-lantern-42'));
    await registerAction(undefined, form('Sam Ray', 'sam@example.com', 'gravel-lantern-42'));
    const lines = warn.mock.calls.map((c) => String(c[0])).filter((l) => l.startsWith('SEC '));
    const events = lines.map((l) => JSON.parse(l.slice(4)));
    expect(events).toEqual([
      expect.objectContaining({ event: 'register', outcome: 'created' }),
      expect.objectContaining({ event: 'register', outcome: 'duplicate_email' }),
    ]);
    expect(events[0].account).toBe(events[1].account);
    expect(lines.join('\n')).not.toContain('sam@example.com');
    warn.mockRestore();
  });
});

describe('registerAction family usage notice (E04-REQ-27)', () => {
  async function usageRow(email: string) {
    const [row] = await db
      .select({ usageData: users.usageData, usageNoticeAt: users.usageNoticeAt })
      .from(users)
      .where(eq(users.email, email));
    return row;
  }

  it('records the notice and keeps usage on when the box stays checked', async () => {
    const f = form('Lee Park', 'lee@example.com', 'gravel-lantern-42');
    f.set('usageData', 'on');
    await registerAction(undefined, f);
    const row = await usageRow('lee@example.com');
    expect(row.usageData).toBe('on');
    expect(row.usageNoticeAt).not.toBeNull();
  });

  it('records the notice and saves off when the parent unchecks the box', async () => {
    await registerAction(undefined, form('Kim Diaz', 'kim@example.com', 'gravel-lantern-42'));
    const row = await usageRow('kim@example.com');
    expect(row.usageData).toBe('off');
    expect(row.usageNoticeAt).not.toBeNull();
  });

  it('hands the choice back with an error, so the form keeps it', async () => {
    const off = await registerAction(undefined, form('Ana Cole', 'ana@example.com', 'Football'));
    expect(off).toMatchObject({ usageOn: false });
    const f = form('Ana Cole', 'ana@example.com', 'Football');
    f.set('usageData', 'on');
    expect(await registerAction(undefined, f)).toMatchObject({ usageOn: true });
  });
});
