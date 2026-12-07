import { stateCodes, type StateCode } from '@/db/schema';
import { illinois } from './illinois';

// One rule set per supported state (arch-multi-state AD-2). Every requirement,
// form name and log layout the app shows comes from here (INV-2); screens and
// services read the student's rule set through getStateRules.

// A requirement a student works toward. A rule set lists them in the order
// they are reached; the last one is the license requirement.
export type Milestone = {
  id: string;
  label: string;
  totalMinutes: number;
  nightMinutes: number;
};

// What a log column shows. The HTML log and the PDF know how to fill each key
// (src/lib/log-cells.ts); a rule set picks which keys, in what order.
export type LogColumnKey =
  | 'date'
  | 'location'
  | 'weather'
  | 'daytime'
  | 'daytimeTotal'
  | 'nighttime'
  | 'nighttimeTotal'
  | 'grandTotal'
  | 'initials'
  | 'lessonNo'
  | 'notes';

// `width` is the column's relative share of the page width (a flex weight in
// the PDF).
export type LogColumn = { key: LogColumnKey; title: string; width: number };

export type LogForm = {
  id: string;
  // The form's heading, e.g. "Behind-the-Wheel Driving Log".
  title: string;
  // The line above the heading that names the agency and form number.
  reference: string;
  columns: LogColumn[];
  // Labels under the blank signature lines, left to right.
  signatures: string[];
};

export type Source = { title: string; url: string };

export type StateRules = {
  code: StateCode;
  name: string;
  agency: string;
  milestones: Milestone[];
  // How the state defines night driving, shown as guidance; null where the
  // state publishes no definition.
  nightDefinition: string | null;
  logForm: LogForm;
  sources: Source[];
  // The date the sources were last checked (YYYY-MM-DD).
  sourcesChecked: string;
};

const RULES: Record<StateCode, StateRules> = {
  IL: illinois,
};

export function isStateCode(value: unknown): value is StateCode {
  return typeof value === 'string' && (stateCodes as readonly string[]).includes(value);
}

// Throws on a code with no rule set: a report built on the wrong rules is
// worse than a failed one.
export function getStateRules(code: string): StateRules {
  if (!isStateCode(code)) {
    throw new Error(`No rule set for state code ${JSON.stringify(code)}`);
  }
  return RULES[code];
}

// The license requirement: the last milestone.
export function licenseMilestone(rules: StateRules): Milestone {
  return rules.milestones[rules.milestones.length - 1];
}

// The supported states as form options, built on the server and passed to
// client forms so the rule sets stay out of the browser bundle.
export type StateOption = { code: StateCode; name: string };

export function stateOptions(): StateOption[] {
  return stateCodes.map((code) => ({ code, name: getStateRules(code).name }));
}
