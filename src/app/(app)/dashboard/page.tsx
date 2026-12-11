import { auth } from '@/auth';
import { db } from '@/db';
import { users, trips, type UserType } from '@/db/schema';
import { eq, and, desc } from 'drizzle-orm';
import Link from 'next/link';
import { Fragment, type ReactNode } from 'react';
import { resolveSelectedStudentId } from '../actions';
import { formatHMM } from '@/lib/utils';
import { getReport } from '@/services/report';
import { locationLabels } from '@/lib/log-cells';

function formatMinutes(min: number): string {
  if (min === 0) return '—';
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function remainingHours(current: number, required: number): string {
  const rem = Math.max(0, required - current);
  const h = Math.floor(rem / 60);
  const m = rem % 60;
  if (rem === 0) return 'Complete';
  if (h === 0) return `${m}m left`;
  if (m === 0) return `${h}h left`;
  return `${h}h ${m}m left`;
}

// Whole hours as a label number ("50"); a requirement is set in minutes.
function hours(min: number): string {
  return String(min / 60);
}

function RequirementBar({
  label,
  current,
  required,
  percent,
  barClassName,
  tooltip,
}: {
  label: string;
  current: number;
  required: number;
  percent: number;
  barClassName: string;
  tooltip: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between">
        <p className="text-xs font-bold uppercase tracking-wider text-foreground">{label}</p>
        <p className="text-xs text-muted-foreground">{remainingHours(current, required)}</p>
      </div>
      <div className="relative group">
        <div className="h-4 w-full rounded-full bg-muted overflow-hidden">
          <div
            className={`h-full rounded-full ${barClassName} transition-all`}
            style={{ width: `${percent}%` }}
          />
        </div>
        <div className="pointer-events-none absolute left-0 -top-8 hidden group-hover:block rounded bg-popover px-2 py-1 text-xs text-popover-foreground shadow-md whitespace-nowrap">
          {tooltip}
        </div>
      </div>
      <p className="text-xs text-muted-foreground text-right">{percent}% of {formatHMM(required)}</p>
    </div>
  );
}

export default async function DashboardPage() {
  const session = await auth();
  const { name, userType: userTypeRaw, id } = session!.user;
  const userType = userTypeRaw as UserType;
  const userId = Number(id);

  let students: { id: number; name: string; email: string }[] = [];
  if (userType === 'parent') {
    students = await db
      .select({ id: users.id, name: users.name, email: users.email })
      .from(users)
      .where(eq(users.parentId, userId));
  }

  // Resolve selected student (falls back to first student if no cookie)
  let selectedStudentId: number | null = null;
  let selectedStudentName: string | null = null;
  if (userType === 'parent') {
    selectedStudentId = await resolveSelectedStudentId(userId);
    if (selectedStudentId) {
      const [student] = await db
        .select({ name: users.name })
        .from(users)
        .where(and(eq(users.id, selectedStudentId), eq(users.parentId, userId)));
      selectedStudentName = student?.name ?? null;
    }
  } else {
    selectedStudentId = userId;
  }

  // Aggregate totals + progress
  const report = selectedStudentId ? await getReport(selectedStudentId) : null;

  // Recent trips (last 5)
  const recentTrips = selectedStudentId
    ? await db
        .select()
        .from(trips)
        .where(eq(trips.studentId, selectedStudentId))
        .orderBy(desc(trips.tripDate), desc(trips.id))
        .limit(5)
    : [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-black uppercase tracking-wide text-foreground">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">Welcome back, {name}.</p>
      </div>

      {/* Hour totals + progress */}
      {report ? (
        <div className="rounded border border-border bg-card p-6 space-y-6">
          <h2 className="text-sm font-black uppercase tracking-wide text-foreground">
            Progress{selectedStudentName ? ` — ${selectedStudentName}` : ''}
          </h2>
          {/* The student's state, from the rule set. -mt-5 pulls it up under the
              heading against the card's space-y-6, so the card gains only this line. */}
          <p className="-mt-5 text-xs text-muted-foreground">{report.stateName} requirements</p>

          {/* Stat row */}
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: 'Daytime', value: formatHMM(report.daytimeMinutes) },
              { label: 'Nighttime', value: formatHMM(report.nighttimeMinutes) },
              { label: 'Total', value: formatHMM(report.totalMinutes) },
            ].map(({ label, value }) => (
              <div key={label} className="rounded border border-border p-4 text-center">
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
                <p className="mt-1 text-2xl font-black tabular-nums text-foreground">{value}</p>
              </div>
            ))}
          </div>

          {/* Progress toward each requirement in the student's state rule set */}
          {report.milestones.map((m) => (
            <Fragment key={m.id}>
              <RequirementBar
                label={`${hours(m.totalRequiredMinutes)}-Hour Requirement`}
                current={report.totalMinutes}
                required={m.totalRequiredMinutes}
                percent={m.totalPercent}
                barClassName="bg-primary"
                tooltip={<>{formatHMM(report.totalMinutes)} total ({formatHMM(report.daytimeMinutes)} day + {formatHMM(report.nighttimeMinutes)} night)</>}
              />
              <RequirementBar
                label={`${hours(m.nightRequiredMinutes)}-Hour Night Requirement`}
                current={report.nighttimeMinutes}
                required={m.nightRequiredMinutes}
                percent={m.nightPercent}
                barClassName="bg-accent"
                tooltip={<>{formatHMM(report.nighttimeMinutes)} nighttime</>}
              />
            </Fragment>
          ))}
        </div>
      ) : (
        <div className="rounded border border-border bg-card p-6 text-center text-sm text-muted-foreground">
          Select a student to view progress.
        </div>
      )}

      {/* Recent trips */}
      <div className="rounded border border-border bg-card overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-sm font-black uppercase tracking-wide text-foreground">Recent Trips</h2>
          <Link href="/trips" className="text-xs font-bold text-primary uppercase tracking-widest hover:underline">
            View All
          </Link>
        </div>
        {recentTrips.length === 0 ? (
          <div className="px-6 py-8 text-center text-sm text-muted-foreground">
            No trips yet.{' '}
            <Link href="/trips/new" className="font-semibold text-primary hover:underline">
              Log the first one.
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/40">
                  <th className="px-4 py-2 text-left text-xs font-bold uppercase tracking-wider text-muted-foreground">Date</th>
                  <th className="px-4 py-2 text-left text-xs font-bold uppercase tracking-wider text-muted-foreground">Location</th>
                  <th className="px-4 py-2 text-right text-xs font-bold uppercase tracking-wider text-muted-foreground">Daytime</th>
                  <th className="px-4 py-2 text-right text-xs font-bold uppercase tracking-wider text-muted-foreground">Nighttime</th>
                </tr>
              </thead>
              <tbody>
                {recentTrips.map((trip, i) => (
                  <tr key={trip.id} className={`border-t border-border ${i % 2 === 1 ? 'bg-muted/20' : ''}`}>
                    <td className="px-4 py-2 tabular-nums">{trip.tripDate}</td>
                    <td className="px-4 py-2">{locationLabels[trip.locationType] ?? trip.locationType}</td>
                    <td className="px-4 py-2 text-right tabular-nums">{formatMinutes(trip.daytimeMinutes)}</td>
                    <td className="px-4 py-2 text-right tabular-nums">{formatMinutes(trip.nighttimeMinutes)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Parent: student list */}
      {userType === 'parent' && (
        <div className="rounded border border-border bg-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black uppercase tracking-wide text-foreground">Students</h2>
            <Link
              href="/students/new"
              className="text-xs font-bold text-primary uppercase tracking-widest hover:underline"
            >
              + Add a Student
            </Link>
          </div>
          {students.length > 0 ? (
            <ul className="space-y-1">
              {students.map((s) => (
                <li key={s.id} className="flex items-center gap-3 text-sm">
                  <span className="font-semibold text-foreground">{s.name}</span>
                  <span className="text-muted-foreground">{s.email}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              No students yet.{' '}
              <Link href="/students/new" className="font-semibold text-primary hover:underline">
                Add one to get started.
              </Link>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
