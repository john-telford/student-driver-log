import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import { fileURLToPath } from 'node:url';

// The state tests below run the real createStudent against an in-memory DB.
vi.hoisted(() => {
  process.env.DATABASE_URL = ':memory:';
});

vi.mock('@/lib/api-auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api-auth')>();
  return { ...actual, requireApiUser: vi.fn() };
});
vi.mock('@/services/accounts', () => ({
  listStudents: vi.fn(),
  createStudent: vi.fn(),
  assertParentOwnsStudent: vi.fn(),
}));

import { migrate } from 'drizzle-orm/libsql/migrator';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { users } from '@/db/schema';
import { requireApiUser } from '@/lib/api-auth';
import { createStudent, listStudents } from '@/services/accounts';
import { UnauthorizedError, ValidationError } from '@/services/errors';
import { GET, POST } from './route';

const realAccounts = await vi.importActual<typeof import('@/services/accounts')>('@/services/accounts');

const parent = { userId: 7, userType: 'parent' as const, parentId: null };
const student = { userId: 42, userType: 'student' as const, parentId: 7 };

beforeEach(() => {
  vi.clearAllMocks();
});

const url = 'http://localhost:3000/api/v1/students';
function post(body: unknown): Request {
  return new Request(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
}

describe('GET /api/v1/students', () => {
  it("lists the parent's students", async () => {
    vi.mocked(requireApiUser).mockResolvedValue(parent);
    vi.mocked(listStudents).mockResolvedValue([{ id: 42, name: 'Avery', email: 'a@example.com', state: 'IL' }]);
    const res = await GET(new Request(url));
    expect(res.status).toBe(200);
    // Each row names the student's state (E01-REQ-06), beside the original fields.
    expect(await res.json()).toEqual([{ id: 42, name: 'Avery', email: 'a@example.com', state: 'IL' }]);
    expect(listStudents).toHaveBeenCalledWith(7);
  });

  it('returns 403 for a student', async () => {
    vi.mocked(requireApiUser).mockResolvedValue(student);
    expect((await GET(new Request(url))).status).toBe(403);
    expect(listStudents).not.toHaveBeenCalled();
  });

  it('returns 401 without a valid token', async () => {
    vi.mocked(requireApiUser).mockRejectedValue(new UnauthorizedError());
    expect((await GET(new Request(url))).status).toBe(401);
  });
});

describe('POST /api/v1/students', () => {
  it('adds a student under the parent with 201', async () => {
    vi.mocked(requireApiUser).mockResolvedValue(parent);
    vi.mocked(createStudent).mockResolvedValue({ id: 43, name: 'Blake', email: 'b@example.com', state: 'IL' });
    const body = { name: 'Blake', email: 'b@example.com', password: 'granite-orbit-47' };
    const res = await POST(post(body));
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ id: 43, name: 'Blake', email: 'b@example.com', state: 'IL' });
    expect(createStudent).toHaveBeenCalledWith(7, body);
  });

  it('returns 400 with fields on invalid input', async () => {
    vi.mocked(requireApiUser).mockResolvedValue(parent);
    vi.mocked(createStudent).mockRejectedValue(
      new ValidationError('That email is already in use.', { email: 'That email is already in use.' })
    );
    const res = await POST(post({ name: 'Blake', email: 'a@example.com', password: 'x' }));
    expect(res.status).toBe(400);
    expect((await res.json()).error.fields).toEqual({ email: 'That email is already in use.' });
  });

  it('returns 403 for a student', async () => {
    vi.mocked(requireApiUser).mockResolvedValue(student);
    expect((await POST(post({}))).status).toBe(403);
    expect(createStudent).not.toHaveBeenCalled();
  });
});

// Story 1.2: optional `state` on create (E01-REQ-07, E01-REQ-08, E01-REQ-09).
describe('POST /api/v1/students state', () => {
  beforeAll(async () => {
    if (process.env.DATABASE_URL !== ':memory:') throw new Error('refusing to run against a real database');
    await migrate(db, { migrationsFolder: fileURLToPath(new URL('../../../../../drizzle', import.meta.url)) });
    await db.insert(users).values({ id: 7, email: 'p@example.com', passwordHash: 'x', name: 'Parent', userType: 'parent' });
  });

  beforeEach(() => {
    vi.mocked(requireApiUser).mockResolvedValue(parent);
    vi.mocked(createStudent).mockImplementation(realAccounts.createStudent);
  });

  async function stored(email: string) {
    return db.select({ state: users.state, parentId: users.parentId }).from(users).where(eq(users.email, email));
  }

  it('saves the given state and returns it', async () => {
    const res = await POST(post({ name: 'Casey', email: 'casey@example.com', password: 'granite-orbit-47', state: 'IL' }));
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ id: expect.any(Number), name: 'Casey', email: 'casey@example.com', state: 'IL' });
    expect(await stored('casey@example.com')).toEqual([{ state: 'IL', parentId: 7 }]);
  });

  it('defaults to Illinois without a state, as iOS 1.0 sends', async () => {
    const res = await POST(post({ name: 'Drew', email: 'drew@example.com', password: 'granite-orbit-47' }));
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ id: expect.any(Number), name: 'Drew', email: 'drew@example.com', state: 'IL' });
    expect(await stored('drew@example.com')).toEqual([{ state: 'IL', parentId: 7 }]);
  });

  it.each([['ZZ'], ['il'], [5], ['']])('returns 400 validation_error on state %j and creates no student', async (state) => {
    const res = await POST(post({ name: 'Ellis', email: 'ellis@example.com', password: 'granite-orbit-47', state }));
    expect(res.status).toBe(400);
    const { error } = await res.json();
    expect(error.code).toBe('validation_error');
    expect(error.fields).toEqual({ state: 'Choose a supported state.' });
    expect(await stored('ellis@example.com')).toEqual([]);
  });
});
