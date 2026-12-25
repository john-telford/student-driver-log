import Link from 'next/link';
import { setUsageDataAction } from './settings/actions';

// The family usage notice for parents who signed up before it existed
// (E04-REQ-28). It shows on every page until the parent answers; the answer is
// the record. Until then no account in the family sends usage (E04-REQ-29).
export default function UsageNotice() {
  return (
    <section
      aria-labelledby="usage-notice-title"
      className="mb-6 rounded-lg border-2 border-primary/40 bg-primary/5 p-4 space-y-3"
    >
      <h2 id="usage-notice-title" className="text-sm font-black uppercase tracking-widest text-primary">
        Usage data for your family
      </h2>
      <p className="text-sm text-muted-foreground">
        Usage data is on for your whole family, students included. It tells us
        which screens and features get used, under a coded ID. It never
        includes names, emails, trips or anything you type. You can change this
        anytime in Settings.{' '}
        <Link href="/privacy#usage-data" className="font-bold text-primary underline">
          Privacy policy
        </Link>
      </p>
      <form action={setUsageDataAction} className="flex flex-wrap gap-2">
        <button
          type="submit"
          name="choice"
          value="on"
          className="rounded bg-primary px-4 py-2 text-xs font-black uppercase tracking-widest text-primary-foreground hover:opacity-90"
        >
          Keep it on
        </button>
        <button
          type="submit"
          name="choice"
          value="off"
          className="rounded border-2 border-primary px-4 py-2 text-xs font-black uppercase tracking-widest text-primary hover:bg-primary/10"
        >
          Turn it off
        </button>
      </form>
    </section>
  );
}
