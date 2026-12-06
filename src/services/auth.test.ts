import { describe, it, expect, vi, beforeEach } from 'vitest';

// verifyCredentials talks to the DB and bcrypt; mock both so the unit test is
// pure logic (found/not-found, password match/mismatch).
const whereMock = vi.fn();
vi.mock('@/db', () => ({
  db: {
    select: () => ({ from: () => ({ where: whereMock }) }),
  },
}));
vi.mock('bcryptjs', () => ({
  default: { compare: vi.fn() },
}));

import bcrypt from 'bcryptjs';
import { passwordStamp } from '@/lib/password-stamp';
import { currentPasswordStamp, verifyCredentials } from './auth';

const row = {
  id: 42,
  email: 'jimmy@example.com',
  passwordHash: '$2a$12$hash',
  name: 'Jimmy',
  userType: 'student' as const,
  parentId: 7,
  createdAt: '2026-01-01',
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('verifyCredentials', () => {
  it('returns the user identity on valid credentials', async () => {
    whereMock.mockResolvedValue([row]);
    vi.mocked(bcrypt.compare).mockResolvedValue(true as never);

    const user = await verifyCredentials({
      email: 'jimmy@example.com',
      password: 'correct',
    });

    expect(user).toEqual({
      id: 42,
      name: 'Jimmy',
      email: 'jimmy@example.com',
      userType: 'student',
      parentId: 7,
      passwordStamp: passwordStamp('$2a$12$hash'),
    });
  });

  it('returns null when the password does not match', async () => {
    whereMock.mockResolvedValue([row]);
    vi.mocked(bcrypt.compare).mockResolvedValue(false as never);

    const user = await verifyCredentials({
      email: 'jimmy@example.com',
      password: 'wrong',
    });

    expect(user).toBeNull();
  });

  it('returns null when the email is unknown', async () => {
    whereMock.mockResolvedValue([]);

    const user = await verifyCredentials({
      email: 'nobody@example.com',
      password: 'whatever',
    });

    expect(user).toBeNull();
    // Still one bcrypt check, against a fixed hash, so timing doesn't reveal
    // whether the email has an account.
    expect(bcrypt.compare).toHaveBeenCalledTimes(1);
    expect(vi.mocked(bcrypt.compare).mock.calls[0][1]).toMatch(/^\$2[ab]\$12\$/);
  });

  it('returns null and skips the DB on empty input', async () => {
    const user = await verifyCredentials({ email: '', password: '' });
    expect(user).toBeNull();
    expect(whereMock).not.toHaveBeenCalled();
  });
});

describe('currentPasswordStamp', () => {
  it("returns the stamp of the user's current password hash", async () => {
    whereMock.mockResolvedValue([{ passwordHash: '$2a$12$hash' }]);
    expect(await currentPasswordStamp(42)).toBe(passwordStamp('$2a$12$hash'));
  });

  it('returns null when the account no longer exists', async () => {
    whereMock.mockResolvedValue([]);
    expect(await currentPasswordStamp(42)).toBeNull();
  });

  it('returns null for a non-integer id without querying', async () => {
    expect(await currentPasswordStamp(NaN)).toBeNull();
    expect(whereMock).not.toHaveBeenCalled();
  });
});
