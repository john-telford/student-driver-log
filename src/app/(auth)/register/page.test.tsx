import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

// The page is a client component around a Server Action; only the action is
// stubbed so the markup renders as the browser first sees it.
vi.mock('./actions', () => ({ registerAction: vi.fn() }));

import RegisterPage from './page';

describe('RegisterPage family usage notice (E04-REQ-27)', () => {
  const text = renderToStaticMarkup(<RegisterPage />).replaceAll('&#x27;', "'");

  it('says usage data is on for the whole family and how to turn it off', () => {
    expect(text).toContain('Usage data is on for your whole family, students included.');
    expect(text).toContain('You can turn it off here or anytime in Settings.');
    expect(text).toContain('href="/privacy#usage-data"');
  });

  it('offers the switch, checked by default', () => {
    expect(text).toMatch(/<input type="checkbox"[^>]*name="usageData"[^>]*checked=""/);
    expect(text).toContain('Share usage data for my family');
  });
});
