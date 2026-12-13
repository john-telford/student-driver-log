import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import PrivacyPage from './page';

// The App Store listing's Privacy Policy URL points here, and App Review reads
// it against the app's privacy labels, so the statements that must match them
// are pinned.
describe('PrivacyPage', () => {
  const html = renderToStaticMarkup(<PrivacyPage />);
  // React escapes apostrophes; decode them so the copy can be matched verbatim.
  const text = html.replaceAll('&#x27;', "'");

  it('scopes Google Analytics to the website, not the app', () => {
    expect(html).toContain('The website uses');
    expect(html).not.toContain('inside the app');
  });

  it('states what deletion does and where it happens', () => {
    expect(html).toContain('Deleting a parent account also deletes all of its student accounts');
    // App Review 2026-10-29 (Guideline 5.1.1(v)): the iOS app deletes accounts too.
    expect(html).toContain('Account → Delete account');
    expect(html).toContain('A student can delete their own account in the iOS app.');
    expect(html).not.toContain('The iOS app cannot delete an account.');
  });

  // Decision 178: no retention number, and no "irreversible" claim that
  // ignores the providers' backups and logs.
  it('says deletion is immediate in the live database and copies follow the providers schedules', () => {
    expect(text).toContain(
      "Deletion removes your data from our live database immediately and can't be undone.",
    );
    expect(text).toMatch(
      /Copies in our service providers' backups and logs \(database backups, hosting logs,\s+email delivery logs\) are deleted on their own schedules\./,
    );
    expect(text).not.toContain('irreversible');
  });

  // Decision 180: each statement mirrors the code (see the commit message).
  it('discloses technical data, the GA cookies, the selected-student cookie and students', () => {
    expect(text).toContain('Technical data');
    expect(text).toContain('IP addresses in its request logs');
    expect(text).toContain(
      "Sign-in on the website and in the iOS app counts attempts by IP address and the email entered, to limit repeated failed attempts; that count is held only in the server's memory, never in our database, and stops applying after 15 minutes.",
    );
    expect(text).toMatch(/including signed-in pages/);
    expect(text).toContain('_ga');
    expect(text).toContain('a parent last selected, for 30 days');
    expect(text).toMatch(/creates each student account and controls it\. The parent can see/);
  });

  it('links the support email', () => {
    expect(html).toContain('href="mailto:support@studentdriver.site"');
  });

  // E04-REQ-13: Pendo is named, with what it gets, what it never gets, the
  // default and the family setting, under a new date. GA stays as it was.
  it('describes Pendo usage data, the family default and the setting', () => {
    expect(html).toContain('id="usage-data"');
    expect(text).toContain('Usage data (Pendo)');
    expect(text).toContain('a coded ID for your account and');
    expect(text).toMatch(/never receives:<\/span> names, email addresses,\s+account numbers, trip dates, minutes, locations, weather, notes, report contents, or\s+anything you type\./);
    expect(text).toMatch(/usage data is on for the whole family,\s+students included, unless the parent turns it off\./);
    expect(text).toContain('Settings → Usage Data');
    expect(text).toMatch(/Nothing is sent until the parent has seen that\s+notice/);
    expect(text).toContain('Effective December 13, 2026');
  });

  it('keeps the iOS app free of analytics until the iOS story ships', () => {
    expect(text).toContain('no analytics and no tracking');
  });
});

