import type { LogColumnKey, LogForm } from '@/lib/states/rules';
import { logCellText, logTotalText, totalsLabelSpan, type LogRow } from '@/lib/log-cells';

// The printable driving log, drawn from the student's state log form: header,
// one column per `logForm.columns` entry, a totals row and the signature lines.
// The PDF (src/app/api/report/pdf/document.tsx) draws the same form.

// Screen and print styling per column key. Numeric columns are centred; the
// running totals are emphasised.
const columnStyle: Record<LogColumnKey, { center: boolean; weight?: string }> = {
  date: { center: true },
  location: { center: false },
  weather: { center: false },
  daytime: { center: true },
  daytimeTotal: { center: true, weight: 'font-semibold' },
  nighttime: { center: true },
  nighttimeTotal: { center: true, weight: 'font-semibold' },
  grandTotal: { center: true, weight: 'font-bold' },
  initials: { center: false },
  lessonNo: { center: true },
  notes: { center: false },
};

function cls(...parts: (string | false | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

export default function DrivingLog({
  logForm,
  rows,
  totalDay,
  totalNight,
  studentName,
  parentName,
  printedDate,
}: {
  logForm: LogForm;
  rows: LogRow[];
  totalDay: number;
  totalNight: number;
  studentName: string | null;
  parentName: string | null;
  printedDate: string;
}) {
  const keys = logForm.columns.map((c) => c.key);
  const labelSpan = totalsLabelSpan(keys);

  return (
    <div className="report-container">
      {/* Header */}
      <div className="mb-6 text-center print:mb-4">
        <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground print:text-black">
          {logForm.reference}
        </p>
        <h2 className="text-lg font-black uppercase tracking-wide mt-1 text-foreground print:text-black">
          {logForm.title}
        </h2>
        <div className="mt-3 flex justify-center gap-8 text-sm print:gap-6">
          <span><span className="font-semibold">Student:</span> {studentName ?? '—'}</span>
          {parentName && <span><span className="font-semibold">Parent/Guardian:</span> {parentName}</span>}
          <span><span className="font-semibold">Printed:</span> {printedDate}</span>
        </div>
      </div>

      {/* Table */}
      {rows.length === 0 ? (
        <p className="text-center text-sm text-muted-foreground py-8 print:hidden">No trips logged yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-primary text-white print:bg-black print:text-white">
                {logForm.columns.map((col) => (
                  <th
                    key={col.key}
                    className="border border-primary/30 px-2 py-2 text-center font-bold uppercase tracking-wider print:border-black"
                  >
                    {col.title}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={row.id} className={i % 2 === 1 ? 'bg-muted/30' : ''}>
                  {keys.map((key) => {
                    const { center, weight } = columnStyle[key];
                    return (
                      <td
                        key={key}
                        className={cls('border border-border px-2 py-1.5', center && 'text-center tabular-nums', weight, 'print:border-black')}
                      >
                        {logCellText(key, row) || ' '}
                      </td>
                    );
                  })}
                </tr>
              ))}
              {/* Totals row */}
              <tr className="bg-primary/10 font-bold print:bg-transparent">
                {labelSpan > 0 && (
                  <td colSpan={labelSpan} className="border border-border px-2 py-2 text-right uppercase tracking-wider text-xs print:border-black">
                    Totals
                  </td>
                )}
                {keys.slice(labelSpan).map((key) => {
                  const total = logTotalText(key, totalDay, totalNight);
                  const align = total !== null ? 'text-center tabular-nums' : columnStyle[key].center && 'text-center';
                  return (
                    <td key={key} className={cls('border border-border px-2 py-2', align, 'print:border-black')}>
                      {total}
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* Signature block */}
      <div className="mt-8 grid grid-cols-2 gap-8 text-sm print:mt-6">
        {logForm.signatures.map((label) => (
          <div key={label}>
            <div className="border-b border-foreground/40 pb-1 print:border-black">&nbsp;</div>
            <p className="mt-1 text-xs text-muted-foreground uppercase tracking-wider print:text-black">{label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
