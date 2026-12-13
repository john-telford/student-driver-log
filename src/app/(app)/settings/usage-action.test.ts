import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import { fileURLToPath } from 'node:url';

// The Settings switch and the existing-parent notice both post here
// (E04-REQ-09, E04-REQ-28). Runs against an in-memory DB; only the session and
// the page refresh are stubbed.
vi.hoisted(() => {
  process.env.DATABASE_URL = ':memory:';
});
const session = vi.hoisted(() => ({ user: { id: '1', userType: 'parent' } }));
vi.mock('@/auth', () => ({ auth: async () => session, signOut: vi.fn() }));
const refresh = vi.hoisted(() => vi.fn());
vi.mock('next/cache', () => ({ refresh }));

import { migrate } from 'drizzle-orm/libsql/migrator';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { users } from '@/db/schema';
import { setUsageDataAction } from './actions';

beforeAll(async () => {
  if (process.env.DATABASE_URL !== ':memory:') throw new Error('refusing to run against a real database');
  await migrate(db, { migrationsFolder: fileURLToPath(new URL('../../../../drizzle', import.meta.url)) });
});

beforeEach(async () => {
  refresh.mockClear();
  session.user = { id: '1', userType: 'parent' };
  await db.delete(users);
  await db.insert(users).values([
    { id: 1, email: 'p@example.com', passwordHash: 'x', name: 'Parent', userType: 'parent' },
    { id: 2, email: 's@example.com', passwordHash: 'x', name: 'Student', userType: 'student', parentId: 1 },
  ]);
});

function choice(value: string): FormData {
  const f = new FormData();
  f.set('choice', value);
  return f;
}

async function row(id: number) {
  const [r] = await db
    .select({ usageData: users.usageData, usageNoticeAt: users.usageNoticeAt })
    .from(users)
    .where(eq(users.id, id));
  return r;
}

describe('setUsageDataAction', () => {
  it('records the notice with "keep it on" and saves off, then on', async () => {
    await setUsageDataAction(choice('on'));
    expect(await row(1)).toEqual({ usageData: 'on', usageNoticeAt: expect.any(String) });
    await setUsageDataAction(choice('off'));
    expect((await row(1)).usageData).toBe('off');
    await setUsageDataAction(choice('on'));
    expect((await row(1)).usageData).toBe('on');
    expect(refresh).toHaveBeenCalledTimes(3);
  });

  it('ignores a student and an unknown choice', async () => {
    session.user = { id: '2', userType: 'student' };
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await setUsageDataAction(choice('off'));
    warn.mockRestore();
    session.user = { id: '1', userType: 'parent' };
    await setUsageDataAction(choice('maybe'));
    expect(await row(1)).toEqual({ usageData: null, usageNoticeAt: null });
    expect(await row(2)).toEqual({ usageData: null, usageNoticeAt: null });
    expect(refresh).not.toHaveBeenCalled();
  });
});
