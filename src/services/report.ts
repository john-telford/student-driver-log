import { eq, sum } from 'drizzle-orm';
import { db } from '@/db';
import { trips, users, type StateCode } from '@/db/schema';
import { getStateRules, licenseMilestone, type LogForm, type StateRules } from '@/lib/states/rules';
import { NotFoundError } from './errors';

// A student's totals and progress against their state's requirements, shared
// by the web dashboard and the `/api/v1/report` endpoint (architecture §6).
// The requirements come from the student's rule set (src/lib/states/).

export type MilestoneProgress = {
  id: string;
  label: string;
  totalRequiredMinutes: number;
  nightRequiredMinutes: number;
  totalPercent: number;
  nightPercent: number;
};

export type Report = {
  daytimeMinutes: number;
  nighttimeMinutes: number;
  totalMinutes: number;
  // The license requirement (the rule set's last milestone).
  totalRequiredMinutes: number;
  nightRequiredMinutes: number;
  totalPercent: number;
  nightPercent: number;
  // Added for multi-state support (arch-multi-state AD-3); additive to the
  // `/api/v1/report` contract.
  state: StateCode;
  stateName: string;
  formName: string;
  formReference: string;
  nightDefinition: string | null;
  milestones: MilestoneProgress[];
  logForm: LogForm;
};

// The rule set of a student's state. Throws NotFoundError for a missing
// student, and getStateRules throws for a code with no rule set.
export async function getStudentStateRules(studentId: number): Promise<StateRules> {
  const [student] = await db
    .select({ state: users.state })
    .from(users)
    .where(eq(users.id, studentId))
    .limit(1);
  if (!student) throw new NotFoundError('Student not found.');
  return getStateRules(student.state);
}

function percent(minutes: number, required: number): number {
  return Math.min(100, Math.round((minutes / required) * 100));
}

export async function getReport(studentId: number): Promise<Report> {
  const rules = await getStudentStateRules(studentId);

  const [totals] = await db
    .select({ daytime: sum(trips.daytimeMinutes), nighttime: sum(trips.nighttimeMinutes) })
    .from(trips)
    .where(eq(trips.studentId, studentId));

  const daytimeMinutes = Number(totals?.daytime ?? 0);
  const nighttimeMinutes = Number(totals?.nighttime ?? 0);
  const totalMinutes = daytimeMinutes + nighttimeMinutes;

  const milestones = rules.milestones.map((m) => ({
    id: m.id,
    label: m.label,
    totalRequiredMinutes: m.totalMinutes,
    nightRequiredMinutes: m.nightMinutes,
    totalPercent: percent(totalMinutes, m.totalMinutes),
    nightPercent: percent(nighttimeMinutes, m.nightMinutes),
  }));
  const license = licenseMilestone(rules);

  return {
    daytimeMinutes,
    nighttimeMinutes,
    totalMinutes,
    totalRequiredMinutes: license.totalMinutes,
    nightRequiredMinutes: license.nightMinutes,
    totalPercent: percent(totalMinutes, license.totalMinutes),
    nightPercent: percent(nighttimeMinutes, license.nightMinutes),
    state: rules.code,
    stateName: rules.name,
    formName: rules.logForm.title,
    formReference: rules.logForm.reference,
    nightDefinition: rules.nightDefinition,
    milestones,
    logForm: rules.logForm,
  };
}
