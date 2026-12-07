import type { StateRules } from './rules';

// Illinois. Rules and sources as recorded in
// docs/bmad/initiative-multi-state/research-state-rules.md (checked 2026-12-06).
//
// The log keeps the app's long-standing DSD X 152.4 layout (INV-1): Location of
// Practice second and two signature lines. The Feb 2023 print puts Location
// last and has one signature line; changing that is a separate decision.
export const illinois: StateRules = {
  code: 'IL',
  name: 'Illinois',
  agency: 'Illinois Secretary of State',
  milestones: [
    // 625 ILCS 5/6-107: at least 50 hours, at least 10 of them at night.
    { id: 'license', label: "Driver's license", totalMinutes: 50 * 60, nightMinutes: 10 * 60 },
  ],
  // No official definition in the statute, the rule or the form.
  nightDefinition: null,
  logForm: {
    id: 'dsd-x-152.4',
    title: 'Behind-the-Wheel Driving Log',
    reference: 'Illinois Secretary of State — DSD X 152.4',
    columns: [
      { key: 'date', title: 'Date', width: 7 },
      { key: 'location', title: 'Location of Practice', width: 13 },
      { key: 'weather', title: 'Weather Conditions', width: 10 },
      { key: 'daytime', title: 'Daytime', width: 6 },
      { key: 'daytimeTotal', title: 'Daytime Total', width: 7 },
      { key: 'nighttime', title: 'Nighttime', width: 6 },
      { key: 'nighttimeTotal', title: 'Nighttime Total', width: 8 },
      { key: 'grandTotal', title: 'Grand Total', width: 7 },
      { key: 'initials', title: 'Initials', width: 5 },
    ],
    signatures: ['Student Signature', 'Parent / Guardian Signature'],
  },
  sources: [
    {
      title: '625 ILCS 5/6-107 (graduated license: 50 hours, 10 at night)',
      url: 'https://ilga.gov/documents/legislation/ilcs/documents/062500050K6-107.htm',
    },
    {
      title: '92 Ill. Adm. Code 1030.5(c) (certification on a Secretary of State form)',
      url: 'https://www.ilga.gov/ftp/JCAR/AdminCode/092/092010300000050R.html',
    },
    {
      title: 'DSD X 152.4 50-hour log, Feb 2023 print (secondary copy; ilsos.gov unreachable when checked)',
      url: 'https://topdriver.com/wp-content/uploads/2023/04/50-hour-log-2023.pdf',
    },
  ],
  sourcesChecked: '2026-12-06',
};
