import { auth } from '@/auth';
import { db } from '@/db';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import Link from 'next/link';
import AppNav from './app-nav';
import PendoAgent from './pendo-agent';
import UsageNotice from './usage-notice';
import { PENDO_API_KEY, usageVisitor } from '@/lib/usage';
import { familyUsage } from '@/services/usage-data';

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) redirect('/login');

  const { id, name, userType, parentId } = session.user;

  // Pendo sees only hashed ids, role and surface, and only for a family that
  // shares usage and has seen the family notice (src/lib/usage.ts).
  const familyParentId = userType === 'parent' ? Number(id) : parentId;
  const family = familyParentId === null ? null : await familyUsage(familyParentId);
  const usage = family === null ? null : usageVisitor({ id, userType, parentId }, family);
  // A parent who hasn't seen the family notice gets it once, until they answer.
  const showUsageNotice = userType === 'parent' && family !== null && !family.noticeSeen;

  let students: { id: number; name: string }[] = [];
  if (userType === 'parent') {
    students = await db
      .select({ id: users.id, name: users.name })
      .from(users)
      .where(eq(users.parentId, Number(id)));
  }

  const jar = await cookies();
  const cookieVal = jar.get('selected_student_id')?.value;
  const cookieId = cookieVal ? Number(cookieVal) : null;
  const selectedStudent =
    students.find((s) => s.id === cookieId) ?? students[0] ?? null;

  const canLogTrip = userType === 'student' || (userType === 'parent' && students.length > 0);

  return (
    <div className="min-h-screen flex flex-col">
      {usage && <PendoAgent apiKey={PENDO_API_KEY} visitor={usage} />}
      <header className="bg-primary border-b-4 border-accent relative">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center gap-4">
          <Link
            href="/dashboard"
            className="text-white font-black text-sm uppercase tracking-widest shrink-0 hover:opacity-80"
          >
            Student Driver Log
          </Link>
          <AppNav
            userType={userType ?? ''}
            userName={name ?? ''}
            students={students}
            selectedStudent={selectedStudent}
            canLogTrip={canLogTrip}
          />
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8">
        {showUsageNotice && <UsageNotice />}
        {children}
      </main>

      <footer className="border-t border-black/10 py-4 mt-4">
        <div className="max-w-4xl mx-auto px-4 flex flex-wrap items-center gap-4">
          <div className="flex gap-4 text-[10px] text-black/40 uppercase tracking-widest">
            <Link href="/about" className="hover:text-black/70">About</Link>
            <Link href="/privacy" className="hover:text-black/70">Privacy</Link>
            <Link href="/terms" className="hover:text-black/70">Terms</Link>
            <Link href="/faq" className="hover:text-black/70">FAQ</Link>
            <Link href="/support" className="hover:text-black/70">Support</Link>
          </div>
          {(process.env.NEXT_PUBLIC_APP_VERSION || process.env.NEXT_PUBLIC_GIT_SHA) && (
            <span className="ml-auto text-xs text-black/30 font-mono">
              {process.env.NEXT_PUBLIC_APP_VERSION && `v${process.env.NEXT_PUBLIC_APP_VERSION}`}
              {process.env.NEXT_PUBLIC_APP_VERSION && process.env.NEXT_PUBLIC_GIT_SHA && ' · '}
              {process.env.NEXT_PUBLIC_GIT_SHA && process.env.NEXT_PUBLIC_GIT_SHA.slice(0, 7)}
            </span>
          )}
        </div>
      </footer>
    </div>
  );
}
