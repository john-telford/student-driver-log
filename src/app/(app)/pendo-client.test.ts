import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadPendo, locationTransforms, maskIds, stopPendo } from './pendo-client';

const appendChild = vi.fn();

beforeEach(() => {
  appendChild.mockClear();
  vi.stubGlobal('window', {});
  vi.stubGlobal('document', { createElement: () => ({}), head: { appendChild } });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const options = { visitor: { id: 'hash' } };

describe('stopPendo', () => {
  it('does nothing where the agent never loaded', () => {
    expect(() => stopPendo()).not.toThrow();
  });

  it('drops queued calls when the script has not loaded yet', () => {
    loadPendo('key');
    window.pendo!.initialize(options);
    expect(window.pendo!._q).toHaveLength(1);

    stopPendo();
    expect(window.pendo!._q).toHaveLength(0);
  });

  it('tears the loaded agent down, and it can start again without a second script', () => {
    loadPendo('key');
    const teardown = vi.fn();
    const initialize = vi.fn();
    Object.assign(window.pendo!, { teardown, initialize });

    stopPendo();
    expect(teardown).toHaveBeenCalledOnce();

    loadPendo('key');
    window.pendo!.initialize(options);
    expect(initialize).toHaveBeenCalledWith(options);
    expect(appendChild).toHaveBeenCalledOnce();
  });
});

describe('the URLs Pendo records', () => {
  it('masks a trip id in the path and leaves other paths alone', () => {
    expect(maskIds('/trips/123/edit')).toBe('/trips/:id/edit');
    expect(maskIds('/trips/123')).toBe('/trips/:id');
    expect(maskIds('/trips/new')).toBe('/trips/new');
    expect(maskIds('/dashboard')).toBe('/dashboard');
    expect(maskIds('/')).toBe('/');
  });

  it('masks ids in the page URL and in clicked links', () => {
    const path = locationTransforms.find((t) => t.attr === 'pathname');
    expect(path).toMatchObject({ action: 'Replace', target: 'both' });
  });

  it('keeps the password reset token out', () => {
    const search = locationTransforms.find((t) => t.attr === 'search')!;
    expect(search.data('?token=x', { pathname: '/reset-password' })).toEqual(['token']);
    expect(search.data('?token=x', { pathname: '/dashboard' })).toEqual([]);
  });
});
