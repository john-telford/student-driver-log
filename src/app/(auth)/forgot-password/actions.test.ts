import { describe, it, expect, beforeEach, vi } from 'vitest';

// Only the limiter wiring is under test; the reset email has its own path.
const ip = vi.hoisted(() => ({ value: '198.51.100.1' }));
vi.mock('next/headers', () => ({
  headers: async () => new Headers({ 'x-forwarded-for': ip.value, host: 'localhost:3000' }),
}));
vi.mock('@/services/password-reset', () => ({
  RESET_REQUESTED_MESSAGE: "If that email is registered, you'll receive a link shortly.",
  requestPasswordReset: vi.fn().mockResolvedValue('sent'),
}));

import { requestPasswordReset } from '@/services/password-reset';
import { requestPasswordResetAction } from './actions';

function form(email: string): FormData {
  const f = new FormData();
  f.set('email', email);
  return f;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

describe('requestPasswordResetAction rate limit', () => {
  it('sends up to five requests per IP and email, then stops sending', async () => {
    ip.value = '198.51.100.1';
    for (let i = 0; i < 5; i++) {
      expect(await requestPasswordResetAction(undefined, form('pat@example.com'))).toEqual({
        message: "If that email is registered, you'll receive a link shortly.",
      });
    }
    expect(await requestPasswordResetAction(undefined, form('pat@example.com'))).toEqual({
      message: 'Too many attempts. Try again in a few minutes.',
      isError: true,
    });
    expect(requestPasswordReset).toHaveBeenCalledTimes(5);
  });

  it('counts each email separately, so one typo cannot block a shared network', async () => {
    ip.value = '198.51.100.2';
    for (let i = 0; i < 5; i++) await requestPasswordResetAction(undefined, form('pat@example.com'));
    expect(await requestPasswordResetAction(undefined, form('lee@example.com'))).not.toHaveProperty('isError');
  });
});
