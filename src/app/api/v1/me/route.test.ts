import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import { SignJWT } from 'jose';

// Auth and the service are real: only the DB is mocked, so the expired/tampered
// token and deleted-user cases exercise the actual 401 paths end to end.
const limitMock = vi.fn();
const whereMock = vi.fn(() => ({ limit: limitMock }));
const fromMock = vi.fn(() => ({ where: whereMock }));
const selectMock = vi.fn<(columns: Record<string, unknown>) => unknown>(() => ({ from: fromMock }));
vi.mock('@/db', () => ({ db: { select: (cols: Record<string, unknown>) => selectMock(cols) } }));
// The token's account-exists check (lib/api-auth) has its own tests.
vi.mock('@/services/auth', () => ({ currentPasswordStamp: vi.fn() }));
// The family usage setting has its own tests (services/usage-data).
const familyUsageMock = vi.hoisted(() => vi.fn());
vi.mock('@/services/usage-data', () => ({ familyUsage: familyUsageMock }));

import { issueApiToken } from '@/lib/api-auth';
import { currentPasswordStamp } from '@/services/auth';
import { GET, OPTIONS } from './route';

const ALLOWED = 'http://localhost:3000';
const SECRET = 'test-secret-for-me-route';

beforeAll(() => {
  process.env.API_ALLOWED_ORIGINS = ALLOWED;
  process.env.API_JWT_SECRET = SECRET;
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(currentPasswordStamp).mockResolvedValue('stamp');
  familyUsageMock.mockResolvedValue({ usageOn: true, noticeSeen: false });
});

// A family whose parent hasn't seen the notice: nothing shared, no ids.
const NO_USAGE = { usageId: null, usageFamilyId: null, usageDataEnabled: false };

function get(token?: string, origin?: string): Request {
  const headers: Record<string, string> = {};
  if (token) headers.authorization = `Bearer ${token}`;
  if (origin) headers.origin = origin;
  return new Request('http://localhost:3000/api/v1/me', { headers });
}

// DB rows: every user row holds a state (the column default), parents included.
const student = { id: 42, name: 'Jimmy', email: 'jimmy@example.com', userType: 'student', state: 'IL' };
const parent = { id: 7, name: 'John', email: 'john@example.com', userType: 'parent', state: 'IL' };

describe('GET /api/v1/me', () => {
  it('returns the caller identity for a student token', async () => {
    limitMock.mockResolvedValue([student]);
    const token = await issueApiToken({ id: 42, userType: 'student', parentId: 7 });

    const res = await GET(get(token, ALLOWED));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ...student, ...NO_USAGE });
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('access-control-allow-origin')).toBe(ALLOWED);
  });

  it('returns 200 for a parent token (not rejected here; data routes reject parents)', async () => {
    limitMock.mockResolvedValue([parent]);
    const token = await issueApiToken({ id: 7, userType: 'parent', parentId: null });

    const res = await GET(get(token));
    expect(res.status).toBe(200);
    // A parent has no state of its own: the API reports null (AD-1).
    expect(await res.json()).toEqual({ ...parent, state: null, ...NO_USAGE });
  });

  it("includes a student's state", async () => {
    limitMock.mockResolvedValue([student]);
    const token = await issueApiToken({ id: 42, userType: 'student', parentId: 7 });

    const body = await (await GET(get(token))).json();
    expect(body.state).toBe('IL');
  });

  it('returns exactly the identity and usage fields and selects explicit columns only', async () => {
    // Even if the DB layer over-returned, the handler must not add columns; and
    // the query itself must never ask for passwordHash.
    limitMock.mockResolvedValue([student]);
    const token = await issueApiToken({ id: 42, userType: 'student', parentId: 7 });

    const res = await GET(get(token));
    const body = await res.json();
    expect(Object.keys(body).sort()).toEqual([
      'email',
      'id',
      'name',
      'state',
      'usageDataEnabled',
      'usageFamilyId',
      'usageId',
      'userType',
    ]);
    expect(Object.keys(selectMock.mock.calls[0][0]).sort()).toEqual([
      'email',
      'id',
      'name',
      'state',
      'userType',
    ]);
  });

  it("reads the family's setting from the parent for a student (E04-REQ-11)", async () => {
    familyUsageMock.mockResolvedValue({ usageOn: true, noticeSeen: true });
    limitMock.mockResolvedValue([student]);
    const token = await issueApiToken({ id: 42, userType: 'student', parentId: 7 });

    const body = await (await GET(get(token))).json();
    expect(familyUsageMock).toHaveBeenCalledWith(7);
    expect(body.usageDataEnabled).toBe(true);
    // The master switch is off in this pull request, so no ids are reported.
    expect(body.usageId).toBeNull();
    expect(body.usageFamilyId).toBeNull();
  });

  it('keeps every existing field unchanged (INV-3)', async () => {
    familyUsageMock.mockResolvedValue({ usageOn: false, noticeSeen: true });
    limitMock.mockResolvedValue([student]);
    const token = await issueApiToken({ id: 42, userType: 'student', parentId: 7 });

    const body = await (await GET(get(token))).json();
    expect(body).toMatchObject(student);
    expect(body.usageDataEnabled).toBe(false);
  });

  it('returns 401 with no Authorization header', async () => {
    const res = await GET(get());
    expect(res.status).toBe(401);
    expect(selectMock).not.toHaveBeenCalled();
  });

  it('returns 401 for an expired token', async () => {
    const expired = await new SignJWT({ userType: 'student', parentId: 7 })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject('42')
      .setIssuedAt(Math.floor(Date.now() / 1000) - 7200)
      .setExpirationTime(Math.floor(Date.now() / 1000) - 3600)
      .sign(new TextEncoder().encode(SECRET));

    const res = await GET(get(expired));
    expect(res.status).toBe(401);
    expect(selectMock).not.toHaveBeenCalled();
  });

  it('returns 401 for a tampered token', async () => {
    const token = await issueApiToken({ id: 42, userType: 'student', parentId: 7 });
    const [h, p, s] = token.split('.');
    const tampered = `${h}.${p}.${s.slice(0, -2)}${s.endsWith('AA') ? 'BB' : 'AA'}`;

    const res = await GET(get(tampered));
    expect(res.status).toBe(401);
    expect(selectMock).not.toHaveBeenCalled();
  });

  it('returns 401 (not 500) when the user was deleted but the token is still valid', async () => {
    limitMock.mockResolvedValue([]);
    const token = await issueApiToken({ id: 99, userType: 'student', parentId: 7 });

    const res = await GET(get(token));
    expect(res.status).toBe(401);
    expect((await res.json()).error.code).toBe('unauthorized');
  });
});

describe('OPTIONS /api/v1/me', () => {
  it('returns a 204 preflight', async () => {
    const res = await OPTIONS(get(undefined, ALLOWED));
    expect(res.status).toBe(204);
    expect(res.headers.get('access-control-allow-origin')).toBe(ALLOWED);
  });
});
