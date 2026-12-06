import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { CredentialsSignin } from 'next-auth';

// NextAuth() reads these when src/auth.ts is imported.
vi.hoisted(() => {
  process.env.AUTH_SECRET = 'test-auth-secret-at-least-32-characters-long!!';
  process.env.AUTH_TRUST_HOST = 'true';
});

// Only the limiter wiring is under test; the bcrypt/DB check has its own tests.
vi.mock('@/services/auth', () => ({ verifyCredentials: vi.fn(), currentPasswordStamp: vi.fn() }));

import { currentPasswordStamp, verifyCredentials } from '@/services/auth';
import { authorizeCredentials, handlers, RateLimitedSignin, sessionJwt } from './auth';

const USER = { id: 42, name: 'Jimmy', email: 'jimmy@example.com', userType: 'student', parentId: 7, passwordStamp: 'stamp-42' } as const;
const CREDS = { email: 'jimmy@example.com', password: 'whatever-it-is' };

// The limiter's store is module-level, so each test signs in from its own IP.
function request(ip: string): Request {
  return new Request('http://localhost:3000/api/auth/callback/credentials', {
    method: 'POST',
    headers: { 'x-forwarded-for': ip },
  });
}

async function failTimes(ip: string, times: number, creds = CREDS) {
  vi.mocked(verifyCredentials).mockResolvedValue(null);
  for (let i = 0; i < times; i++) {
    expect(await authorizeCredentials(creds, request(ip))).toBeNull();
  }
}

async function succeed(ip: string) {
  vi.mocked(verifyCredentials).mockResolvedValue({ ...USER });
  expect(await authorizeCredentials(CREDS, request(ip))).not.toBeNull();
}

async function expectLimited(ip: string, creds = CREDS) {
  vi.mocked(verifyCredentials).mockClear();
  await expect(authorizeCredentials(creds, request(ip))).rejects.toBeInstanceOf(RateLimitedSignin);
  expect(verifyCredentials).not.toHaveBeenCalled();
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('authorizeCredentials', () => {
  it('returns the user on valid credentials', async () => {
    vi.mocked(verifyCredentials).mockResolvedValue({ ...USER });
    expect(await authorizeCredentials(CREDS, request('192.0.2.1'))).toEqual({
      id: '42',
      name: 'Jimmy',
      email: 'jimmy@example.com',
      userType: 'student',
      parentId: 7,
      passwordStamp: 'stamp-42',
    });
  });

  it('throws a rate_limited CredentialsSignin after 5 failures, without checking credentials', async () => {
    await failTimes('192.0.2.2', 5);
    vi.mocked(verifyCredentials).mockClear();

    const attempt = authorizeCredentials(CREDS, request('192.0.2.2'));
    await expect(attempt).rejects.toBeInstanceOf(RateLimitedSignin);
    await expect(attempt).rejects.toBeInstanceOf(CredentialsSignin);
    await expect(attempt).rejects.toMatchObject({ code: 'rate_limited' });
    expect(verifyCredentials).not.toHaveBeenCalled();
  });

  it('keys on the client IP and the normalized email', async () => {
    await failTimes('192.0.2.3', 5);
    // Same IP, other email; same email, other IP: both still get a real check.
    await failTimes('192.0.2.3', 1, { email: 'pat@example.com', password: 'x' });
    await failTimes('192.0.2.4', 1);
    // Case and surrounding spaces don't make a new key.
    await expectLimited('192.0.2.3', { email: '  JIMMY@Example.com ', password: 'x' });
  });

  it('counts concurrent attempts before checking credentials, so at most 5 of a burst reach it', async () => {
    let release!: (value: null) => void;
    const slow = new Promise<null>((resolve) => { release = resolve; });
    vi.mocked(verifyCredentials).mockReturnValue(slow);

    const burst = Array.from({ length: 10 }, () => authorizeCredentials(CREDS, request('192.0.2.5')));
    release(null);
    const results = await Promise.allSettled(burst);

    expect(verifyCredentials).toHaveBeenCalledTimes(5);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(5);
    const rejected = results.filter((r): r is PromiseRejectedResult => r.status === 'rejected');
    expect(rejected).toHaveLength(5);
    for (const r of rejected) expect(r.reason).toBeInstanceOf(RateLimitedSignin);
  });

  it('does not reset earlier failures on a success', async () => {
    await failTimes('192.0.2.6', 4);
    await succeed('192.0.2.6');
    await failTimes('192.0.2.6', 1);
    await expectLimited('192.0.2.6');
  });

  it('limits a repeated 4 failures + 1 success cycle', async () => {
    await failTimes('192.0.2.7', 4);
    await succeed('192.0.2.7');
    await failTimes('192.0.2.7', 1);
    await expectLimited('192.0.2.7');
    // Still limited even for the right password.
    vi.mocked(verifyCredentials).mockResolvedValue({ ...USER });
    await expect(authorizeCredentials(CREDS, request('192.0.2.7'))).rejects.toBeInstanceOf(RateLimitedSignin);
  });

  it('does not count a request missing the email or password', async () => {
    for (let i = 0; i < 6; i++) {
      expect(await authorizeCredentials({ email: CREDS.email }, request('192.0.2.8'))).toBeNull();
      expect(await authorizeCredentials({ password: 'x' }, request('192.0.2.8'))).toBeNull();
    }
    expect(verifyCredentials).not.toHaveBeenCalled();
    await failTimes('192.0.2.8', 5);
  });

  // The iOS app's token route uses `token:<ip>:<email>`; a website lockout
  // must not lock the app out, or the reverse.
  it('keeps its count separate from the token route', async () => {
    const { consumeAttempt } = await import('@/lib/rate-limit');
    for (let i = 0; i < 6; i++) consumeAttempt(`token:192.0.2.9:${CREDS.email}`);
    await failTimes('192.0.2.9', 1);
  });
});

describe('authorizeCredentials security events', () => {
  function captureEvents() {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    return () =>
      warn.mock.calls
        .map((c) => String(c[0]))
        .filter((line) => line.startsWith('SEC '))
        .map((line) => JSON.parse(line.slice(4)) as Record<string, unknown>);
  }

  it('logs signin.failed for a wrong password, without the email', async () => {
    const events = captureEvents();
    await failTimes('192.0.2.20', 1);
    expect(events()).toEqual([expect.objectContaining({ event: 'signin.failed', surface: 'web', ip: '192.0.2.20' })]);
    expect(JSON.stringify(events())).not.toContain(CREDS.email);
    vi.mocked(console.warn).mockRestore();
  });

  it('logs signin.succeeded with the user id, without the email', async () => {
    const events = captureEvents();
    await succeed('192.0.2.22');
    expect(events()).toEqual([expect.objectContaining({ event: 'signin.succeeded', surface: 'web', ip: '192.0.2.22', userId: 42 })]);
    expect(events()[0].account).toMatch(/^[0-9a-f]{12}$/);
    expect(JSON.stringify(events())).not.toContain(CREDS.email);
    vi.mocked(console.warn).mockRestore();
  });

  it('logs signin.ratelimited when the limit blocks an attempt', async () => {
    await failTimes('192.0.2.21', 5);
    const events = captureEvents();
    await expectLimited('192.0.2.21');
    expect(events()).toEqual([expect.objectContaining({ event: 'signin.ratelimited', surface: 'web', ip: '192.0.2.21' })]);
    vi.mocked(console.warn).mockRestore();
  });
});

// Through Auth.js itself: a form POST to the credentials callback must reach
// authorizeCredentials, so dropping the limiter from the provider's
// `authorize` fails here.
describe('Auth.js credentials callback', () => {
  const BASE = 'http://localhost:3000/api/auth';

  async function csrf(): Promise<{ token: string; cookie: string }> {
    const res = await handlers.GET(new NextRequest(`${BASE}/csrf`));
    const { csrfToken } = (await res.json()) as { csrfToken: string };
    const cookie = res.headers
      .getSetCookie()
      .map((c) => c.split(';')[0])
      .join('; ');
    return { token: csrfToken, cookie };
  }

  async function postCallback(ip: string): Promise<string> {
    const { token, cookie } = await csrf();
    const res = await handlers.POST(
      new NextRequest(`${BASE}/callback/credentials`, {
        method: 'POST',
        headers: {
          'content-type': 'application/x-www-form-urlencoded',
          'x-forwarded-for': ip,
          cookie,
        },
        body: new URLSearchParams({ ...CREDS, csrfToken: token }),
      })
    );
    return res.headers.get('location') ?? '';
  }

  it('limits the 6th failed sign-in posted to the callback', async () => {
    vi.mocked(verifyCredentials).mockResolvedValue(null);
    for (let i = 0; i < 5; i++) {
      expect(await postCallback('192.0.2.10')).toContain('code=credentials');
    }
    expect(verifyCredentials).toHaveBeenCalledTimes(5);
    expect(await postCallback('192.0.2.10')).toContain('code=rate_limited');
    expect(verifyCredentials).toHaveBeenCalledTimes(5);
  });
});

describe('sessionJwt', () => {
  const signedIn = { id: '42', userType: 'student', parentId: 7, pwd: 'stamp-42' };

  it('stamps a new session with the password it signed in with', async () => {
    const token = await sessionJwt({
      token: {},
      user: { id: '42', userType: 'student', parentId: 7, passwordStamp: 'stamp-42' },
    });
    expect(token).toMatchObject(signedIn);
    expect(currentPasswordStamp).not.toHaveBeenCalled();
  });

  it('keeps a session whose password is unchanged', async () => {
    vi.mocked(currentPasswordStamp).mockResolvedValue('stamp-42');
    expect(await sessionJwt({ token: { ...signedIn } })).toMatchObject(signedIn);
    expect(currentPasswordStamp).toHaveBeenCalledWith(42);
  });

  it('ends the session once the password has been reset', async () => {
    vi.mocked(currentPasswordStamp).mockResolvedValue('stamp-after-reset');
    expect(await sessionJwt({ token: { ...signedIn } })).toBeNull();
  });

  it('ends the session once the account is deleted', async () => {
    vi.mocked(currentPasswordStamp).mockResolvedValue(null);
    expect(await sessionJwt({ token: { ...signedIn } })).toBeNull();
  });

  it('stamps a session from before the check, so a later reset ends it', async () => {
    vi.mocked(currentPasswordStamp).mockResolvedValue('stamp-42');
    expect(await sessionJwt({ token: { ...signedIn, pwd: undefined } })).toMatchObject(signedIn);
  });
});
