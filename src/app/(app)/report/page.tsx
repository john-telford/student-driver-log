import { auth } from '@/auth';
import { db } from '@/db';
import { trips, users, type UserType } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { resolveSelectedStudentId } from '../actions';
import ReportActions from './print-button';
import { withRunningTotals } from '@/lib/running-totals';
import { getStudentStateRules } from '@/services/report';
import DrivingLog from './driving-log';

export default async function ReportPage() {
  const session = await auth();
  if (!session?.user) redirect('/login');

  const { id, userType: userTypeRaw } = session.user;
  const userType = userTypeRaw as UserType;
  const userId = Number(id);

  let studentId: number;
  let studentName: string | null = null;
  let parentName: string | null = null;

  if (userType === 'parent') {
    const resolved = await resolveSelectedStudentId(userId);
    if (!resolved) redirect('/dashboard');
    studentId = resolved;
    const [student] = await db
      .select({ name: users.name })
      .from(users)
      .where(and(eq(users.id, studentId), eq(users.parentId, userId)));
    studentName = student?.name ?? null;
    const [parent] = await db.select({ name: users.name }).from(users).where(eq(users.id, userId));
    parentName = parent?.name ?? null;
  } else {
    studentId = userId;
    const [student] = await db.select({ name: users.name }).from(users).where(eq(users.id, userId));
    studentName = student?.name ?? null;
  }

  const tripRows = await db
    .select()
    .from(trips)
    .where(eq(trips.studentId, studentId))
    // Oldest first, exactly like the PDF: running totals accrue forward in time.
    .orderBy(trips.tripDate, trips.id);

  const { rows, totalDay, totalNight } = withRunningTotals(tripRows);
  const { logForm, name: stateName } = await getStudentStateRules(studentId);

  const today = new Date().toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
  });

  return (
    <>
      {/* Print button — hidden when printing */}
      <div className="mb-6 flex items-center justify-between print:hidden">
        <div>
          <h1 className="text-xl font-black uppercase tracking-wide text-foreground">Driving Log Report</h1>
          {studentName && (
            <p className="text-sm text-muted-foreground mt-0.5">{studentName}</p>
          )}
          <p className="text-xs text-muted-foreground mt-0.5">{stateName}</p>
        </div>
        <ReportActions />
      </div>

      {/* Report — styled for both screen and print, laid out as the student's state log form */}
      <DrivingLog
        logForm={logForm}
        rows={rows}
        totalDay={totalDay}
        totalNight={totalNight}
        studentName={studentName}
        parentName={parentName}
        printedDate={today}
      />
    </>
  );
}
