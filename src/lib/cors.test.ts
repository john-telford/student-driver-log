import { describe, it, expect, beforeAll } from 'vitest';
import { corsHeaders } from './cors';

beforeAll(() => {
  process.env.API_ALLOWED_ORIGINS = 'http://localhost:3000';
});

describe('corsHeaders', () => {
  it('echoes an allow-listed origin without allowing credentials', () => {
    const headers = corsHeaders('http://localhost:3000');
    expect(headers['Access-Control-Allow-Origin']).toBe('http://localhost:3000');
    // Bearer-only API: the browser must not send the session cookie along.
    expect(headers).not.toHaveProperty('Access-Control-Allow-Credentials');
  });

  it('grants nothing to an origin that is not allow-listed', () => {
    expect(corsHeaders('https://evil.example')).not.toHaveProperty('Access-Control-Allow-Origin');
  });
});
