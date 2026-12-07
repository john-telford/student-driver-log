import { renderToBuffer } from '@react-pdf/renderer';
import { db } from '@/db';
import { trips } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { withRunningTotals } from '@/lib/running-totals';
import { getStudentStateRules } from '@/services/report';
import { ReportDocument } from './document';

// Shared by the web PDF route (session-cookie auth) and the `/api/v1/report/pdf`
// route (Bearer auth) — each resolves its own studentId/studentName/parentName
// per its own auth model, then hands off here for the actual PDF bytes. The
// log is laid out as the student's state log form.
export async function buildReportPdf(
  studentId: number,
  studentName: string | null,
  parentName: string | null
): Promise<{ buffer: Buffer; filename: string }> {
  const tripRows = await db
    .select()
    .from(trips)
    .where(eq(trips.studentId, studentId))
    .orderBy(trips.tripDate, trips.id);

  const { rows, totalDay, totalNight } = withRunningTotals(tripRows);
  const { logForm } = await getStudentStateRules(studentId);

  const printedDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
  });

  const buffer = await renderToBuffer(
    <ReportDocument
      logForm={logForm}
      rows={rows}
      studentName={studentName}
      parentName={parentName}
      totalDay={totalDay}
      totalNight={totalNight}
      printedDate={printedDate}
    />
  );

  const slug = studentName?.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const filename = `driving-log-${slug || 'report'}.pdf`;

  return { buffer, filename };
}
