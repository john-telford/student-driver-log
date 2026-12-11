import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import { fileURLToPath } from 'node:url';

// Runs the real setStudentState against an in-memory DB.
vi.hoisted(() => {
  process.env.DATABASE_URL = ':memory:';
});

vi.mock('@/lib/api-auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api-auth')>();
  return { ...actual, requireApiUser: vi.fn() };
});

import { migrate } from 'drizzle-orm/libsql/migrator';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { trips, users } from '@/db/schema';
import { requireApiUser } from '@/lib/api-auth';
import { UnauthorizedError } from '@/services/errors';
import { OPTIONS, PATCH } from './route';

const parent = { userId: 7, userType: 'parent' as const, parentId: null };
const otherParent = { userId: 8, userType: 'parent' as const, parentId: null };
const student = { userId: 42, userType: 'student' as const, parentId: 7 };

function patch(id: string, body: unknown): [Request, { params: Promise<{ id: string }> }] {
  const request = new Request(`http://localhost:3000/api/v1/students/${id}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  return [request, { params: Promise.resolve({ id }) }];
}

async function storedState(id: number) {
  const [row] = await db.select({ state: users.state }).from(users).where(eq(users.id, id));
  return row?.state;
}

beforeAll(async () => {
  if (process.env.DATABASE_URL !== ':memory:') throw new Error('refusing to run against a real database');
  await migrate(db, { migrationsFolder: fileURLToPath(new URL('../../../../../../drizzle', import.meta.url)) });
  await db.insert(users).values([
    { id: 7, email: 'p@example.com', passwordHash: 'x', name: 'Parent', userType: 'parent' },
    { id: 8, email: 'q@example.com', passwordHash: 'x', name: 'Other parent', userType: 'parent' },
    { id: 42, email: 'a@example.com', passwordHash: 'x', name: 'Avery', userType: 'student', parentId: 7 },
  ]);
  await db.insert(trips).values({
    studentId: 42, createdBy: 7, tripDate: '2026-11-01', daytimeMinutes: 60, nighttimeMinutes: 15,
    weather: 'clear', locationType: 'residential',
  });
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireApiUser).mockResolvedValue(parent);
});

describe('PATCH /api/v1/students/:id', () => {
  it("sets the parent's student to a supported state and keeps their trips", async () => {
    const res = await PATCH(...patch('42', { state: 'IL' }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ id: 42, name: 'Avery', email: 'a@example.com', state: 'IL' });
    expect(await storedState(42)).toBe('IL');
    expect(await db.select().from(trips).where(eq(trips.studentId, 42))).toHaveLength(1);
  });

  it.each([['ZZ'], ['il'], [5], [''], [undefined]])('returns 400 on state %j', async (state) => {
    const res = await PATCH(...patch('42', { state }));
    expect(res.status).toBe(400);
    const { error } = await res.json();
    expect(error.code).toBe('validation_error');
    expect(error.fields).toEqual({ state: 'Choose a supported state.' });
    expect(await storedState(42)).toBe('IL');
  });

  it('returns 400 on a body that is not a JSON object', async () => {
    const res = await PATCH(...patch('42', '[1]'));
    expect(res.status).toBe(400);
    expect((await res.json()).error.fields).toEqual({ body: 'Invalid JSON body.' });
  });

  it.each([['abc'], ['0'], ['-1'], ['1e3'], ['0x2a']])('returns 400 on student id %j', async (id) => {
    const res = await PATCH(...patch(id, { state: 'IL' }));
    expect(res.status).toBe(400);
    expect((await res.json()).error.fields).toEqual({ id: 'Invalid student id.' });
  });

  it("returns 404 for another family's student, a parent's own id and an unknown id", async () => {
    vi.mocked(requireApiUser).mockResolvedValue(otherParent);
    expect((await PATCH(...patch('42', { state: 'IL' }))).status).toBe(404);
    expect((await PATCH(...patch('8', { state: 'IL' }))).status).toBe(404);
    expect((await PATCH(...patch('999', { state: 'IL' }))).status).toBe(404);
  });

  it('returns 403 for a student', async () => {
    vi.mocked(requireApiUser).mockResolvedValue(student);
    expect((await PATCH(...patch('42', { state: 'IL' }))).status).toBe(403);
  });

  it('returns 401 without a valid token', async () => {
    vi.mocked(requireApiUser).mockRejectedValue(new UnauthorizedError());
    expect((await PATCH(...patch('42', { state: 'IL' }))).status).toBe(401);
  });

  it('answers the CORS preflight', async () => {
    const res = await OPTIONS(new Request('http://localhost:3000/api/v1/students/42', { method: 'OPTIONS' }));
    expect(res.status).toBe(204);
    expect(res.headers.get('Access-Control-Allow-Methods')).toContain('PATCH');
  });
});
