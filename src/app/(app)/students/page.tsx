import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getStateRules, stateOptions } from '@/lib/states/rules';
import { listStudents } from '@/services/accounts';
import StudentStateForm from './state-form';

// A parent's students and the state each one's permit is from. Changing the
// state changes which requirements and log form apply; trips are kept.
export default async function StudentsPage() {
  const session = await auth();
  if (!session?.user) redirect('/login');
  if (session.user.userType !== 'parent') redirect('/dashboard');

  const students = await listStudents(Number(session.user.id));
  const options = stateOptions();

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-black uppercase tracking-wide text-foreground">Students</h1>
        <Link
          href="/students/new"
          className="text-xs font-bold text-primary uppercase tracking-widest hover:underline"
        >
          + Add a Student
        </Link>
      </div>

      {students.length === 0 ? (
        <div className="rounded border border-border bg-card p-6 text-sm text-muted-foreground">
          No students yet.{' '}
          <Link href="/students/new" className="font-semibold text-primary hover:underline">
            Add one to get started.
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {students.map((s) => (
            <li key={s.id} className="rounded border border-border bg-card p-6 space-y-4">
              <div>
                <p className="font-semibold text-foreground">{s.name}</p>
                <p className="text-sm text-muted-foreground">{s.email}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Following {getStateRules(s.state).name} rules.
                </p>
              </div>
              <StudentStateForm studentId={s.id} studentName={s.name} state={s.state} stateOptions={options} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
