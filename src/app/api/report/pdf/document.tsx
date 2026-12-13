import { Document, Page, View, Text, StyleSheet } from '@react-pdf/renderer';
import type { LogColumnKey, LogForm } from '@/lib/states/rules';
import { logCellText, logTotalText, totalsLabelSpan, type LogRow } from '@/lib/log-cells';

// Pantone 342 / FHWA guide-sign green — the brand colour used by the app
// (#006B3C, same value as global-error.tsx and the PWA manifest) and by the
// iOS app. The old #1a5c2e was a mis-transcription: close enough to look
// green, not the brand shade.
const GREEN = '#006B3C';
const LIGHT_GREEN = '#e8f2eb';

const s = StyleSheet.create({
  page: { fontFamily: 'Helvetica', fontSize: 7, padding: 32, backgroundColor: '#ffffff' },

  // Header
  headerCenter: { alignItems: 'center', marginBottom: 10 },
  headerSub:    { fontSize: 7, color: '#555555', marginBottom: 2 },
  headerTitle:  { fontSize: 12, fontFamily: 'Helvetica-Bold', marginBottom: 4 },
  headerMeta:   { flexDirection: 'row', gap: 24, fontSize: 7 },
  headerLabel:  { fontFamily: 'Helvetica-Bold' },

  // Table
  table:     { width: '100%' },
  headerRow: { flexDirection: 'row', backgroundColor: GREEN },
  row:       { flexDirection: 'row' },
  rowAlt:    { flexDirection: 'row', backgroundColor: LIGHT_GREEN },
  totalsRow: { flexDirection: 'row', backgroundColor: '#d4e8da' },

  // Cells
  cell:       { borderRight: '0.5px solid #999', borderBottom: '0.5px solid #999', paddingHorizontal: 3, paddingVertical: 3, justifyContent: 'center' },
  cellHeader: { borderRight: '0.5px solid rgba(255,255,255,0.4)', paddingHorizontal: 3, paddingVertical: 4, justifyContent: 'center', alignItems: 'center' },
  cellText:   { color: '#111111' },
  cellHeaderText: { color: '#ffffff', fontFamily: 'Helvetica-Bold', fontSize: 6, textAlign: 'center' },
  cellCenter: { textAlign: 'center' },
  cellBold:   { fontFamily: 'Helvetica-Bold' },

  // Signature
  sigRow:   { flexDirection: 'row', marginTop: 24, gap: 40 },
  sigBlock: { flex: 1 },
  sigLine:  { borderBottom: '0.5px solid #333', marginBottom: 3 },
  sigLabel: { fontSize: 6, color: '#555555' },
});

// PDF styling per column key: numeric columns centred, running totals bold.
// The columns themselves (order, titles, widths) come from the state log form.
const columnStyle: Record<LogColumnKey, { center: boolean; bold: boolean }> = {
  date:           { center: true,  bold: false },
  location:       { center: false, bold: false },
  weather:        { center: false, bold: false },
  daytime:        { center: true,  bold: false },
  daytimeTotal:   { center: true,  bold: true },
  nighttime:      { center: true,  bold: false },
  nighttimeTotal: { center: true,  bold: true },
  grandTotal:     { center: true,  bold: true },
  initials:       { center: false, bold: false },
  lessonNo:       { center: true,  bold: false },
  notes:          { center: false, bold: false },
};

function cellTextStyle(key: LogColumnKey) {
  const { center, bold } = columnStyle[key];
  return [s.cellText, ...(center ? [s.cellCenter] : []), ...(bold ? [s.cellBold] : [])];
}

export function ReportDocument({
  logForm,
  rows,
  studentName,
  parentName,
  totalDay,
  totalNight,
  printedDate,
}: {
  logForm: LogForm;
  rows: LogRow[];
  studentName: string | null;
  parentName: string | null;
  totalDay: number;
  totalNight: number;
  printedDate: string;
}) {
  const { columns } = logForm;
  const labelSpan = totalsLabelSpan(columns.map((c) => c.key));
  const labelFlex = columns.slice(0, labelSpan).reduce((total, c) => total + c.width, 0);

  return (
    <Document>
      <Page size="LETTER" orientation="landscape" style={s.page}>

        {/* Header */}
        <View style={s.headerCenter}>
          <Text style={s.headerSub}>{logForm.reference}</Text>
          <Text style={s.headerTitle}>{logForm.title}</Text>
          <View style={s.headerMeta}>
            {studentName && <Text><Text style={s.headerLabel}>Student: </Text>{studentName}</Text>}
            {parentName  && <Text><Text style={s.headerLabel}>Parent/Guardian: </Text>{parentName}</Text>}
            <Text><Text style={s.headerLabel}>Printed: </Text>{printedDate}</Text>
          </View>
        </View>

        {/* Table */}
        <View style={s.table}>
          {/* Header row */}
          <View style={s.headerRow}>
            {columns.map((col) => (
              <View key={col.key} style={[s.cellHeader, { flex: col.width }]}>
                <Text style={s.cellHeaderText}>{col.title.toUpperCase()}</Text>
              </View>
            ))}
          </View>

          {/* Data rows */}
          {rows.map((row, i) => (
            <View key={row.id} style={i % 2 === 1 ? s.rowAlt : s.row}>
              {columns.map((col) => {
                const text = logCellText(col.key, row);
                return (
                  <View key={col.key} style={[s.cell, { flex: col.width }]}>
                    {text
                      ? <Text style={cellTextStyle(col.key)}>{text}</Text>
                      : <Text style={s.cellText}> </Text>}
                  </View>
                );
              })}
            </View>
          ))}

          {/* Totals row */}
          <View style={s.totalsRow}>
            {labelSpan > 0 && (
              <View style={[s.cell, { flex: labelFlex }]}>
                <Text style={[s.cellText, s.cellBold, { textAlign: 'right' }]}>TOTALS</Text>
              </View>
            )}
            {columns.slice(labelSpan).map((col) => {
              const total = logTotalText(col.key, totalDay, totalNight);
              return (
                <View key={col.key} style={[s.cell, { flex: col.width }]}>
                  {total !== null
                    ? <Text style={[s.cellText, s.cellCenter, s.cellBold]}>{total}</Text>
                    : <Text style={s.cellText}> </Text>}
                </View>
              );
            })}
          </View>
        </View>

        {/* Signature block */}
        <View style={s.sigRow}>
          {logForm.signatures.map((label) => (
            <View key={label} style={s.sigBlock}>
              <View style={s.sigLine}><Text> </Text></View>
              <Text style={s.sigLabel}>{label}</Text>
            </View>
          ))}
        </View>

      </Page>
    </Document>
  );
}
