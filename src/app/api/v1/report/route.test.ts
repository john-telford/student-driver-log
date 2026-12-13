import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import { fileURLToPath } from 'node:url';

// requireApiUser is mocked (auth is exercised in api-auth.test.ts);
// resolveApiStudentId stays real so the parent studentId policy is tested for real.
// The report service is real too, against an in-memory DB, so the response
// shape is the one iOS gets; getReport is wrapped only to observe its calls.
vi.hoisted(() => {
  process.env.DATABASE_URL = ':memory:';
});
vi.mock('@/services/accounts', () => ({ assertParentOwnsStudent: vi.fn() }));
vi.mock('@/lib/api-auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api-auth')>();
  return { ...actual, requireApiUser: vi.fn() };
});
vi.mock('@/services/report', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/report')>();
  return { ...actual, getReport: vi.fn(actual.getReport) };
});

import { migrate } from 'drizzle-orm/libsql/migrator';
import { eq, sql } from 'drizzle-orm';
import { db } from '@/db';
import { trips, users } from '@/db/schema';
import { requireApiUser } from '@/lib/api-auth';
import { getReport } from '@/services/report';
import { UnauthorizedError } from '@/services/errors';
import { GET, OPTIONS } from './route';

const ALLOWED = 'http://localhost:3000';

beforeAll(async () => {
  process.env.API_ALLOWED_ORIGINS = ALLOWED;
  await migrate(db, { migrationsFolder: fileURLToPath(new URL('../../../../../drizzle', import.meta.url)) });
});

beforeEach(async () => {
  await db.delete(trips);
  await db.delete(users);
  await db.insert(users).values([
    { id: 7, email: 'p@example.com', passwordHash: 'x', name: 'Pat', userType: 'parent' },
    { id: 42, email: 's@example.com', passwordHash: 'x', name: 'Sam', userType: 'student', parentId: 7 },
  ]);
  await db.insert(trips).values([
    { studentId: 42, createdBy: 42, tripDate: '2026-10-01', locationType: 'urban', weather: 'clear', daytimeMinutes: 90, nighttimeMinutes: 0 },
    { studentId: 42, createdBy: 7, tripDate: '2026-10-02', locationType: 'rural', weather: 'rain', daytimeMinutes: 30, nighttimeMinutes: 30 },
  ]);
});

beforeEach(() => {
  vi.clearAllMocks();
});

function get(origin?: string): Request {
  return new Request('http://localhost:3000/api/v1/report', {
    headers: origin ? { origin } : {},
  });
}

describe('GET /api/v1/report', () => {
  it('returns the caller report on a valid student token, with every original field unchanged', async () => {
    vi.mocked(requireApiUser).mockResolvedValue({
      userId: 42,
      userType: 'student',
      parentId: 7,
    });

    const res = await GET(get(ALLOWED));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      daytimeMinutes: 120,
      nighttimeMinutes: 30,
      totalMinutes: 150,
      totalRequiredMinutes: 3000,
      nightRequiredMinutes: 600,
      totalPercent: 5,
      nightPercent: 5,
    });
    expect(getReport).toHaveBeenCalledWith(42);
    expect(res.headers.get('access-control-allow-origin')).toBe(ALLOWED);
  });

  it("adds the student's state, form, night definition, milestones and log columns (additive)", async () => {
    vi.mocked(requireApiUser).mockResolvedValue({ userId: 42, userType: 'student', parentId: 7 });

    const body = await (await GET(get())).json();
    expect(body).toMatchObject({
      state: 'IL',
      stateName: 'Illinois',
      formName: 'Behind-the-Wheel Driving Log',
      formReference: 'Illinois Secretary of State — DSD X 152.4',
      nightDefinition: null,
      milestones: [
        { id: 'license', totalRequiredMinutes: 3000, nightRequiredMinutes: 600, totalPercent: 5, nightPercent: 5 },
      ],
    });
    expect(typeof body.milestones[0].label).toBe('string');
    expect(body.logForm.columns.map((c: { key: string }) => c.key)).toEqual([
      'date', 'location', 'weather', 'daytime', 'daytimeTotal',
      'nighttime', 'nighttimeTotal', 'grandTotal', 'initials',
    ]);
    expect(body.logForm.signatures).toHaveLength(2);
    // The original seven fields keep their JSON types (INV-3).
    for (const key of ['daytimeMinutes', 'nighttimeMinutes', 'totalMinutes', 'totalRequiredMinutes',
      'nightRequiredMinutes', 'totalPercent', 'nightPercent']) {
      expect(typeof body[key]).toBe('number');
    }
  });

  it('returns the selected student report for a parent token with a studentId', async () => {
    vi.mocked(requireApiUser).mockResolvedValue({ userId: 7, userType: 'parent', parentId: null });

    const res = await GET(new Request('http://localhost:3000/api/v1/report?studentId=42'));
    expect(res.status).toBe(200);
    expect((await res.json()).state).toBe('IL');
    expect(getReport).toHaveBeenCalledWith(42);
  });

  it('returns 500 when the stored state code has no rule set', async () => {
    vi.mocked(requireApiUser).mockResolvedValue({ userId: 42, userType: 'student', parentId: 7 });
    await db.update(users).set({ state: sql`'ZZ'` }).where(eq(users.id, 42));
    const errorLog = vi.spyOn(console, 'error').mockImplementation(() => {});

    const res = await GET(get());
    expect(res.status).toBe(500);
    expect((await res.json()).error.code).toBe('internal_error');
    errorLog.mockRestore();
  });

  it('returns 401 when the token is missing or invalid', async () => {
    vi.mocked(requireApiUser).mockRejectedValue(new UnauthorizedError());

    const res = await GET(get());
    expect(res.status).toBe(401);
    expect(getReport).not.toHaveBeenCalled();
  });

  it('returns 400 for a parent token with no studentId', async () => {
    vi.mocked(requireApiUser).mockResolvedValue({
      userId: 1,
      userType: 'parent',
      parentId: null,
    });

    const res = await GET(get());
    expect(res.status).toBe(400);
    expect(getReport).not.toHaveBeenCalled();
  });
});

describe('OPTIONS /api/v1/report', () => {
  it('returns a 204 preflight', async () => {
    const res = await OPTIONS(get(ALLOWED));
    expect(res.status).toBe(204);
    expect(res.headers.get('access-control-allow-origin')).toBe(ALLOWED);
  });
});
