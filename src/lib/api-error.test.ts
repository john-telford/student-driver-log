import { describe, it, expect, vi } from 'vitest';
import { errorResponse } from './api-error';
import { ValidationError } from '@/services/errors';

describe('errorResponse', () => {
  it('maps a typed error to its status', async () => {
    const res = errorResponse(new ValidationError('Bad.'));
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe('validation_error');
  });

  it('turns an unknown error into a 500 JSON body without leaking its message', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = errorResponse(new Error('SQLITE_BUSY: database is locked'));
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({
      error: { code: 'internal_error', message: 'Something went wrong. Try again.' },
    });
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });
});
