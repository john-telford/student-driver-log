import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('@/lib/api-auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api-auth')>();
  return { ...actual, requireApiUser: vi.fn() };
});
vi.mock('@/services/accounts', () => ({ deleteAccount: vi.fn(), assertParentOwnsStudent: vi.fn() }));
vi.mock('@/services/users', () => ({ getUserProfile: vi.fn() }));
vi.mock('@/services/usage-data', () => ({ setFamilyUsage: vi.fn() }));

import { requireApiUser } from '@/lib/api-auth';
import { deleteAccount } from '@/services/accounts';
import { getUserProfile } from '@/services/users';
import { UnauthorizedError, ValidationError } from '@/services/errors';
import { setFamilyUsage } from '@/services/usage-data';
import { DELETE, PATCH } from './route';

beforeEach(() => {
  vi.clearAllMocks();
});

const del = () => new Request('http://localhost:3000/api/v1/account', { method: 'DELETE' });

describe('DELETE /api/v1/account', () => {
  it.each([
    { userId: 42, userType: 'student' as const, parentId: 7 },
    { userId: 7, userType: 'parent' as const, parentId: null },
  ])('deletes the $userType caller and returns 204', async (caller) => {
    vi.mocked(requireApiUser).mockResolvedValue(caller);
    vi.mocked(getUserProfile).mockResolvedValue({} as never);
    const res = await DELETE(del());
    expect(res.status).toBe(204);
    expect(await res.text()).toBe('');
    expect(deleteAccount).toHaveBeenCalledWith(caller);
  });

  it('returns 401 when the account is already gone', async () => {
    vi.mocked(requireApiUser).mockResolvedValue({ userId: 42, userType: 'student', parentId: 7 });
    vi.mocked(getUserProfile).mockRejectedValue(new UnauthorizedError('User no longer exists'));
    const res = await DELETE(del());
    expect(res.status).toBe(401);
    expect(deleteAccount).not.toHaveBeenCalled();
  });

  it('returns 401 without a valid token', async () => {
    vi.mocked(requireApiUser).mockRejectedValue(new UnauthorizedError());
    expect((await DELETE(del())).status).toBe(401);
    expect(deleteAccount).not.toHaveBeenCalled();
  });
});

const patch = (body: unknown) =>
  new Request('http://localhost:3000/api/v1/account', {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

describe('PATCH /api/v1/account (family usage setting, E04-REQ-12)', () => {
  const parent = { userId: 7, userType: 'parent' as const, parentId: null };

  it("saves a parent's choice and the notice, and reports the family's setting", async () => {
    vi.mocked(requireApiUser).mockResolvedValue(parent);
    vi.mocked(setFamilyUsage).mockResolvedValue({ usageOn: false, noticeSeen: true });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const res = await PATCH(patch({ usageDataEnabled: false, usageNoticeSeen: true, name: 'ignored' }));
    warn.mockRestore();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ usageDataEnabled: false, usageNoticeSeen: true });
    expect(setFamilyUsage).toHaveBeenCalledWith(7, { enabled: false, noticeSeen: true });
  });

  it('returns 403 for a student and saves nothing', async () => {
    vi.mocked(requireApiUser).mockResolvedValue({ userId: 42, userType: 'student', parentId: 7 });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const res = await PATCH(patch({ usageDataEnabled: false }));
    warn.mockRestore();
    expect(res.status).toBe(403);
    expect(setFamilyUsage).not.toHaveBeenCalled();
  });

  it('returns 400 for a bad body or a wrong type', async () => {
    vi.mocked(requireApiUser).mockResolvedValue(parent);
    expect((await PATCH(patch('not json'))).status).toBe(400);
    vi.mocked(setFamilyUsage).mockRejectedValue(
      new ValidationError('usageDataEnabled must be true or false.', {
        usageDataEnabled: 'usageDataEnabled must be true or false.',
      }),
    );
    const res = await PATCH(patch({ usageDataEnabled: 'yes' }));
    expect(res.status).toBe(400);
    expect((await res.json()).error.fields.usageDataEnabled).toBeDefined();
  });

  it('returns 401 without a valid token', async () => {
    vi.mocked(requireApiUser).mockRejectedValue(new UnauthorizedError('Missing token'));
    const res = await PATCH(patch({ usageDataEnabled: true }));
    expect(res.status).toBe(401);
    expect(setFamilyUsage).not.toHaveBeenCalled();
  });
});
