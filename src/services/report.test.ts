import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import { fileURLToPath } from 'node:url';

// The report service against an in-memory DB: totals from the trips, the
// requirements from the student's state rule set.
vi.hoisted(() => {
  process.env.DATABASE_URL = ':memory:';
});

import { migrate } from 'drizzle-orm/libsql/migrator';
import { eq, sql } from 'drizzle-orm';
import { db } from '@/db';
import { trips, users } from '@/db/schema';
import { illinois } from '@/lib/states/illinois';
import { NotFoundError } from './errors';
import { getReport } from './report';

const IL = illinois.milestones[0];

beforeAll(async () => {
  if (process.env.DATABASE_URL !== ':memory:') throw new Error('refusing to run against a real database');
  await migrate(db, { migrationsFolder: fileURLToPath(new URL('../../drizzle', import.meta.url)) });
});

let studentId: number;

beforeEach(async () => {
  await db.delete(trips);
  await db.delete(users);
  const [student] = await db
    .insert(users)
    .values({ email: 's@example.com', passwordHash: 'x', name: 'Sam', userType: 'student' })
    .returning();
  studentId = student.id;
});

async function addTrips(...minutes: [number, number][]) {
  for (const [daytimeMinutes, nighttimeMinutes] of minutes) {
    await db.insert(trips).values({
      studentId, createdBy: studentId, tripDate: '2026-10-01',
      locationType: 'urban', weather: 'clear', daytimeMinutes, nighttimeMinutes,
    });
  }
}

describe('getReport', () => {
  it("aggregates a student's totals and progress against the Illinois rule set", async () => {
    await addTrips([90, 0], [30, 30]);

    const report = await getReport(studentId);

    expect(report).toMatchObject({
      daytimeMinutes: 120,
      nighttimeMinutes: 30,
      totalMinutes: 150,
      totalRequiredMinutes: IL.totalMinutes,
      nightRequiredMinutes: IL.nightMinutes,
      totalPercent: 5, // round(150/3000*100)
      nightPercent: 5, // round(30/600*100)
    });
  });

  it('names the state, the form and the milestones from the rule set', async () => {
    await addTrips([120, 30]);

    const report = await getReport(studentId);

    expect(report.state).toBe('IL');
    expect(report.stateName).toBe('Illinois');
    expect(report.formName).toBe(illinois.logForm.title);
    expect(report.formReference).toBe(illinois.logForm.reference);
    expect(report.nightDefinition).toBeNull();
    expect(report.milestones).toEqual([
      {
        id: 'license',
        label: IL.label,
        totalRequiredMinutes: 3000,
        nightRequiredMinutes: 600,
        totalPercent: 5,
        nightPercent: 5,
      },
    ]);
    expect(report.logForm).toEqual(illinois.logForm);
    expect(report.logForm.columns.map((c) => c.key)).toEqual([
      'date', 'location', 'weather', 'daytime', 'daytimeTotal',
      'nighttime', 'nighttimeTotal', 'grandTotal', 'initials',
    ]);
  });

  it('returns all-zero totals (not NaN) for a student with no trips', async () => {
    const report = await getReport(studentId);

    expect(report).toMatchObject({
      daytimeMinutes: 0,
      nighttimeMinutes: 0,
      totalMinutes: 0,
      totalPercent: 0,
      nightPercent: 0,
    });
    expect(report.milestones[0]).toMatchObject({ totalPercent: 0, nightPercent: 0 });
  });

  it('clamps percent at 100 when totals exceed the requirement', async () => {
    await addTrips([600, 0], [600, 0], [600, 0], [600, 0], [600, 0], [0, 600], [0, 300]);

    const report = await getReport(studentId);

    expect(report.totalPercent).toBe(100);
    expect(report.nightPercent).toBe(100);
    expect(report.milestones[0]).toMatchObject({ totalPercent: 100, nightPercent: 100 });
  });

  it('rounds a non-round percent fraction', async () => {
    // 1000/3000 = 33.33...% -> rounds to 33
    await addTrips([600, 0], [400, 0]);

    const report = await getReport(studentId);

    expect(report.totalPercent).toBe(33);
  });

  it('throws NotFoundError for a missing student', async () => {
    await expect(getReport(studentId + 1000)).rejects.toBeInstanceOf(NotFoundError);
  });

  it('fails loudly for a stored state code with no rule set', async () => {
    // The column is an enum only in TypeScript; SQLite stores any text.
    await db.update(users).set({ state: sql`'ZZ'` }).where(eq(users.id, studentId));

    await expect(getReport(studentId)).rejects.toThrow(/No rule set for state code "ZZ"/);
  });
});
