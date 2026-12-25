import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { familyUsage } from '@/services/usage-data';
import { setUsageDataAction } from './actions';
import DeleteAccountForm from './delete-account-form';

export default async function SettingsPage() {
  const session = await auth();
  if (session?.user?.userType !== 'parent') redirect('/dashboard');
  // What the family shares right now: on only once the notice has been seen.
  const family = await familyUsage(Number(session.user.id));
  const sharing = family.usageOn && family.noticeSeen;

  return (
    <div className="max-w-lg space-y-8">
      <h1 className="text-2xl font-black uppercase tracking-widest text-primary">
        Settings
      </h1>

      {/* Family usage setting (E04-REQ-09). One choice for the whole family. */}
      <section id="usage-data" className="rounded-lg border-2 border-primary/30 p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg font-black text-primary uppercase tracking-wide">
            Usage Data
          </h2>
          <p className="text-sm text-muted-foreground">
            Usage data tells us which screens and features get used, under a
            coded ID. It never includes names, emails, trips or anything you
            type. This setting covers your whole family, students included.{' '}
            <Link href="/privacy#usage-data" className="font-bold text-primary underline">
              Privacy policy
            </Link>
          </p>
          <p className="text-sm font-bold">
            Usage data is {sharing ? 'on' : 'off'} for your family.
          </p>
        </div>
        <form action={setUsageDataAction}>
          <input type="hidden" name="choice" value={sharing ? 'off' : 'on'} />
          <button
            type="submit"
            className="rounded border-2 border-primary px-4 py-2 text-xs font-black uppercase tracking-widest text-primary hover:bg-primary/10"
          >
            {sharing ? 'Turn usage data off' : 'Turn usage data on'}
          </button>
        </form>
      </section>

      <section className="rounded-lg border-2 border-destructive/40 p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg font-black text-destructive uppercase tracking-wide">
            Danger Zone
          </h2>
          <p className="text-sm text-muted-foreground">
            Permanently deletes your account, all student accounts, and every
            trip record. <strong>This cannot be undone.</strong>
          </p>
        </div>

        <DeleteAccountForm />
      </section>
    </div>
  );
}
