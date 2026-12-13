import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy — Student Driver Log',
};

const EFFECTIVE_DATE = 'December 13, 2026';

export default function PrivacyPage() {
  return (
    <div className="space-y-8 text-sm leading-relaxed text-black/80">

      <div className="space-y-2">
        <h1 className="text-2xl font-black uppercase tracking-widest text-primary">Privacy Policy</h1>
        <p className="text-black/40 text-xs uppercase tracking-widest">Effective {EFFECTIVE_DATE}</p>
      </div>

      <p>
        Student Driver Log is a free, personal project. This policy explains what data is collected,
        how it's used, and what your options are. Plain English throughout.
      </p>

      <p>
        It covers both the website (studentdriver.site) and the iOS app,{' '}
        <span className="font-bold">Teen Driver Log</span> (on your home screen the app is named
        Driver Log). Both use the same accounts and store data in the same place.
      </p>

      <section className="space-y-3">
        <h2 className="font-black uppercase tracking-widest text-primary">What we collect</h2>
        <ul className="space-y-2">
          <li><span className="font-bold">Account data</span> — your name and email address when you register.</li>
          <li><span className="font-bold">Password</span> — stored as a one-way hash (bcrypt). We cannot read your password.</li>
          <li><span className="font-bold">Driving sessions</span> — date, duration (day/night minutes), location type, weather conditions, and optional notes that you enter.</li>
          <li><span className="font-bold">Student accounts</span> — names and emails of student accounts you create as a parent.</li>
          <li><span className="font-bold">Cookies</span> — on the website, used to keep you logged in (8-hour expiry). A separate cookie remembers which student account a parent last selected, for 30 days.</li>
          <li><span className="font-bold">iOS app</span> — signs in with the same email and password and sends the same driving-session data. A parent can also register, add student accounts and request a password reset in the app, which sends the same name, email and password as the website&apos;s forms. It stores your email, password and an access token in the iOS Keychain on your device (instead of cookies), and remembers the last email you used to prefill sign-in. Your email and password are sent only to sign in; the access token, which identifies your account (your account ID), goes with every request to our server.</li>
          <li><span className="font-bold">Technical data</span> — our hosting provider records IP addresses in its request logs. Sign-in on the website and in the iOS app counts attempts by IP address and the email entered, to limit repeated failed attempts; that count is held only in the server&apos;s memory, never in our database, and stops applying after 15 minutes.</li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="font-black uppercase tracking-widest text-primary">Analytics</h2>
        <p>
          The website uses <span className="font-bold">Google Analytics 4</span> to understand aggregate
          usage patterns (page views, general traffic). It loads on every page of the website,
          including signed-in pages, sets its own cookies (named starting with{' '}
          <span className="font-bold">_ga</span>), and collects your IP address and browser
          information. You can opt out using the{' '}
          <a
            href="https://tools.google.com/dlpage/gaoptout"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary font-bold underline underline-offset-2 hover:opacity-70"
          >
            Google Analytics Opt-out Browser Add-on
          </a>
          .
        </p>
      </section>

      <section id="usage-data" className="space-y-3">
        <h2 className="font-black uppercase tracking-widest text-primary">Usage data (Pendo)</h2>
        <p>
          The website uses <span className="font-bold">Pendo</span> to learn which screens and
          features get used, so we know what to fix and improve. It runs only on signed-in pages,
          and only for families that share usage data.
        </p>
        <p>
          <span className="font-bold">What Pendo receives:</span> a coded ID for your account and
          one for your family (each is a keyed one-way hash, not your account number), whether the
          account is a parent or a student, that it came from the website, the pages you visit and
          the buttons and links you use. Like any web service, Pendo also receives your IP address
          and browser information. It sets its own cookies and local storage on the website (named
          starting with <span className="font-bold">_pendo</span>).
        </p>
        <p>
          <span className="font-bold">What Pendo never receives:</span> names, email addresses,
          account numbers, trip dates, minutes, locations, weather, notes, report contents, or
          anything you type. Text capture and session recording are off.
        </p>
        <p>
          <span className="font-bold">Your choice:</span> usage data is on for the whole family,
          students included, unless the parent turns it off. A parent sees this when signing up,
          or once at their next sign-in for accounts made before December 2026, and can turn it off
          then or anytime in <span className="font-bold">Settings → Usage Data</span>. The setting
          covers every account in the family. Nothing is sent until the parent has seen that
          notice, and nothing is sent from a browser that has Global Privacy Control turned on.
        </p>
        <p>
          Pendo stores this data in the United States. If we stop using Pendo, it deletes the data
          within 30 days of our account closing.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-black uppercase tracking-widest text-primary">The iOS app</h2>
        <p>
          The iOS app contains <span className="font-bold">no analytics and no tracking</span> — no
          Google Analytics and no other analytics, advertising or tracking code.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-black uppercase tracking-widest text-primary">Third-party services</h2>
        <p>Your data passes through these services to run the website and the iOS app:</p>
        <ul className="space-y-2">
          <li><span className="font-bold">Vercel</span> — hosting and serving the application.</li>
          <li><span className="font-bold">Turso</span> — the database where your account and driving log data is stored.</li>
          <li><span className="font-bold">Pendo</span> — website usage data, for families that share it (see Usage data above).</li>
          <li><span className="font-bold">Resend</span> — sends password reset emails on your request. Your email address is transmitted to Resend only when a reset is initiated.</li>
        </ul>
        <p>No data is sold to third parties. Ever.</p>
      </section>

      <section className="space-y-3">
        <h2 className="font-black uppercase tracking-widest text-primary">Students</h2>
        <p>
          A parent or guardian creates each student account and controls it.
          The parent can see and edit the student&apos;s driving log.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-black uppercase tracking-widest text-primary">Data retention & deletion</h2>
        <p>
          Your account data is kept for as long as your account exists. You can delete your account in
          the iOS app (<span className="font-bold">Account → Delete account</span>) or, for a parent or
          guardian, on the website (<span className="font-bold">Settings → Danger Zone → Delete My
          Account</span>). Deleting a parent account also deletes all of its student accounts and every
          driving session.
        </p>
        <p>
          Deletion removes your data from our live database immediately and can&apos;t be undone.
          Copies in our service providers&apos; backups and logs (database backups, hosting logs,
          email delivery logs) are deleted on their own schedules.
        </p>
        <p>
          A student can delete their own account in the iOS app. That deletes the student and their
          driving sessions; the parent account stays.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-black uppercase tracking-widest text-primary">Questions</h2>
        <p>
          For privacy-related questions or requests, email{' '}
          <a
            href="mailto:support@studentdriver.site"
            className="text-primary font-bold underline underline-offset-2 hover:opacity-70"
          >
            support@studentdriver.site
          </a>{' '}
          or{' '}
          <a
            href="https://github.com/john-telford/student-driver-log"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary font-bold underline underline-offset-2 hover:opacity-70"
          >
            open an issue on GitHub
          </a>{' '}
          (issues are public, so please do not post personal information in one). This app is governed by the laws of the State of Illinois, USA.
        </p>
      </section>

    </div>
  );
}
