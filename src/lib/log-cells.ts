import type { Trip } from '@/db/schema';
import type { LogColumnKey } from '@/lib/states/rules';
import { formatHMM } from '@/lib/utils';

// What each driving-log column shows, shared by the HTML log and the PDF so a
// column key is filled the same way in both. Styling stays with each renderer.

export const locationLabels: Record<string, string> = {
  highway: 'Highway',
  residential: 'Residential',
  rural: 'Rural',
  urban: 'Urban',
  parking_lot: 'Parking Lot',
  race_track: 'Race Track',
};

export const weatherLabels: Record<string, string> = {
  clear: 'Clear',
  rain: 'Rain',
  snow: 'Snow',
  fog: 'Fog',
  ice: 'Ice',
};

export type LogRow = Trip & { runningDay: number; runningNight: number; grandTotal: number };

// A trip row's cell. An empty string is a blank cell (initials and lesson
// numbers are written in by hand).
export function logCellText(key: LogColumnKey, row: LogRow): string {
  switch (key) {
    case 'date': return row.tripDate;
    case 'location': return locationLabels[row.locationType] ?? row.locationType;
    case 'weather': return weatherLabels[row.weather] ?? row.weather;
    case 'daytime': return formatHMM(row.daytimeMinutes);
    case 'daytimeTotal': return formatHMM(row.runningDay);
    case 'nighttime': return formatHMM(row.nighttimeMinutes);
    case 'nighttimeTotal': return formatHMM(row.runningNight);
    case 'grandTotal': return formatHMM(row.grandTotal);
    case 'notes': return row.notes ?? '';
    case 'initials':
    case 'lessonNo':
      return '';
  }
}

// The totals row's cell for a column, or null where the totals row is blank.
export function logTotalText(key: LogColumnKey, totalDay: number, totalNight: number): string | null {
  switch (key) {
    case 'daytime': return formatHMM(totalDay);
    case 'nighttime': return formatHMM(totalNight);
    case 'grandTotal': return formatHMM(totalDay + totalNight);
    default: return null;
  }
}

// How many leading columns the totals row's label spans: every column before
// the first one with a total.
export function totalsLabelSpan(keys: LogColumnKey[]): number {
  const first = keys.findIndex((key) => logTotalText(key, 0, 0) !== null);
  return first < 0 ? keys.length : first;
}
