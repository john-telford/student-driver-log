import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

vi.mock('./settings/actions', () => ({ setUsageDataAction: vi.fn() }));

import UsageNotice from './usage-notice';

// E04-REQ-28: the notice parents who signed up earlier see until they answer.
describe('UsageNotice', () => {
  const text = renderToStaticMarkup(<UsageNotice />).replaceAll('&#x27;', "'");

  it('says usage data is on for the whole family and links the policy', () => {
    expect(text).toContain('Usage data is on for your whole family, students included.');
    expect(text).toContain('href="/privacy#usage-data"');
  });

  it('offers both answers, each of which records the notice', () => {
    expect(text).toMatch(/<button type="submit" value="on"[^>]*name="choice">Keep it on</);
    expect(text).toMatch(/<button type="submit" value="off"[^>]*name="choice">Turn it off</);
  });
});
