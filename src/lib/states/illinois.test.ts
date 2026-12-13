import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync, mkdirSync, copyFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, sep } from 'node:path';

// Story 1.1, "Illinois runs on its rule set":
// - INV-1: an Illinois student's report, dashboard, HTML log and PDF equal the
//   fixtures captured before the rule-set change (__fixtures__/, captured at
//   0e1da95 with the same harness).
// - INV-6 / E01-REQ-02: the state migration gives every existing user 'IL'.
// - INV-2: requirement and form literals live only in src/lib/states/.
// - INV-5: the rule set cites its sources and the date they were checked.
//
// Story 1.2 (E01-REQ-11) re-captured only the dashboard fixture: it gains the
// state-name line under the Progress heading and nothing else. The report,
// HTML log and PDF fixtures are still the 1.1 captures.

vi.hoisted(() => {
  process.env.DATABASE_URL = ':memory:';
});
const { session, selected, renderToBufferMock } = vi.hoisted(() => ({
  session: { current: null as unknown },
  selected: { id: null as number | null },
  renderToBufferMock: vi.fn<(element: unknown) => Promise<Buffer>>(async () => Buffer.from('pdf')),
}));
vi.mock('@/auth', () => ({ auth: async () => session.current }));
vi.mock('@/app/(app)/actions', () => ({ resolveSelectedStudentId: async () => selected.id }));
vi.mock('next/navigation', () => ({ redirect: () => { throw new Error('redirect'); } }));
vi.mock('@react-pdf/renderer', async (orig) => ({
  ...(await orig<typeof import('@react-pdf/renderer')>()),
  renderToBuffer: renderToBufferMock,
}));

import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { migrate } from 'drizzle-orm/libsql/migrator';
import type { ReactElement } from 'react';
import { db } from '@/db';
import { getReport } from '@/services/report';
import { buildReportPdf } from '@/app/api/report/pdf/build';
import ReportPage from '@/app/(app)/report/page';
import DashboardPage from '@/app/(app)/dashboard/page';
import { FIXED_NOW, markup, pdfText, pdfTree, reportContainer, seedFamily, textOf, type Family } from './__fixtures__/harness';
import reportFixture from './__fixtures__/illinois-report.json';
import htmlFixture from './__fixtures__/illinois-html.json';
import pdfFixture from './__fixtures__/illinois-pdf.json';
import dashboardFixture from './__fixtures__/illinois-dashboard.json';
import { illinois } from './illinois';
import { getStateRules, isStateCode } from './rules';

const MIGRATIONS = fileURLToPath(new URL('../../../drizzle', import.meta.url));
const SRC = fileURLToPath(new URL('../..', import.meta.url));

let fam: Family;

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(FIXED_NOW);
  await migrate(db, { migrationsFolder: MIGRATIONS });
  fam = await seedFamily();
});

afterAll(() => {
  vi.useRealTimers();
});

function asParent() {
  session.current = { user: { id: String(fam.parentId), userType: 'parent', name: 'Pat Parent' } };
  selected.id = fam.studentId;
}

function asEmptyStudent() {
  session.current = { user: { id: String(fam.emptyStudentId), userType: 'student', name: 'Blake Student' } };
}

async function pdf(studentId: number, studentName: string | null, parentName: string | null) {
  renderToBufferMock.mockClear();
  await buildReportPdf(studentId, studentName, parentName);
  const tree = pdfTree(renderToBufferMock.mock.calls[0][0] as ReactElement);
  return { text: pdfText(tree), tree };
}

const ORIGINAL_REPORT_FIELDS = [
  'daytimeMinutes', 'nighttimeMinutes', 'totalMinutes', 'totalRequiredMinutes',
  'nightRequiredMinutes', 'totalPercent', 'nightPercent',
] as const;

function originalFields(report: Record<string, unknown>) {
  return Object.fromEntries(ORIGINAL_REPORT_FIELDS.map((k) => [k, report[k]]));
}

describe('INV-1: Illinois output is unchanged', () => {
  it('report JSON: the seven original fields equal the baseline', async () => {
    expect(originalFields(await getReport(fam.studentId))).toEqual(reportFixture.withTrips);
    expect(originalFields(await getReport(fam.emptyStudentId))).toEqual(reportFixture.noTrips);
  });

  it('HTML log: header, columns, rows, totals and signatures equal the baseline markup', async () => {
    asParent();
    const withTrips = reportContainer(markup(await ReportPage()));
    expect(textOf(withTrips)).toEqual(htmlFixture.parentWithTrips.text);
    expect(withTrips).toBe(htmlFixture.parentWithTrips.markup);

    asEmptyStudent();
    const empty = reportContainer(markup(await ReportPage()));
    expect(textOf(empty)).toEqual(htmlFixture.studentNoTrips.text);
    expect(empty).toBe(htmlFixture.studentNoTrips.markup);
  });

  it('PDF: the document text and layout equal the baseline', async () => {
    const withTrips = await pdf(fam.studentId, 'Avery Student', 'Pat Parent');
    expect(withTrips.text).toEqual(pdfFixture.withTrips.text);
    expect(withTrips.tree).toEqual(pdfFixture.withTrips.tree);

    const empty = await pdf(fam.emptyStudentId, 'Blake Student', null);
    expect(empty.text).toEqual(pdfFixture.noTrips.text);
    expect(empty.tree).toEqual(pdfFixture.noTrips.tree);
  });

  it('dashboard: progress labels and numbers equal the baseline markup', async () => {
    asParent();
    const parentDash = markup(await DashboardPage());
    expect(textOf(parentDash)).toEqual(dashboardFixture.parentWithTrips.text);
    expect(parentDash).toBe(dashboardFixture.parentWithTrips.markup);

    asEmptyStudent();
    const emptyDash = markup(await DashboardPage());
    expect(textOf(emptyDash)).toEqual(dashboardFixture.studentNoTrips.text);
    expect(emptyDash).toBe(dashboardFixture.studentNoTrips.markup);
  });
});

describe('E01-REQ-11: the dashboard and the report screen name the state', () => {
  const name = getStateRules('IL').name;

  it('the dashboard shows the rule set name under the Progress heading', async () => {
    asParent();
    const html = markup(await DashboardPage());
    expect(textOf(html)).toContain(`${name} requirements`);
    expect(html).toMatch(new RegExp(`Progress — Avery Student</h2><p class="[^"]*">${name} requirements</p>`));

    asEmptyStudent();
    expect(textOf(markup(await DashboardPage()))).toContain(`${name} requirements`);
  });

  it('the report screen header shows the rule set name, outside the printed log', async () => {
    asParent();
    const html = markup(await ReportPage());
    const cut = html.indexOf('<div class="report-container">');
    expect(cut).toBeGreaterThan(0);
    const header = html.slice(0, cut);
    expect(header).toContain('print:hidden');
    expect(textOf(header)).toContain(name);

    asEmptyStudent();
    const emptyHtml = markup(await ReportPage());
    const emptyCut = emptyHtml.indexOf('<div class="report-container">');
    expect(emptyCut).toBeGreaterThan(0);
    expect(textOf(emptyHtml.slice(0, emptyCut))).toContain(name);
  });
});

describe('INV-6 / E01-REQ-02: the state migration backfills Illinois', () => {
  let dir: string;

  afterAll(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
  });

  it('gives every existing user state IL', async () => {
    // A migrations folder that stops at 0001, the schema before users.state.
    dir = mkdtempSync(join(tmpdir(), 'sdl-migrations-'));
    mkdirSync(join(dir, 'meta'));
    const journal = JSON.parse(readFileSync(join(MIGRATIONS, 'meta/_journal.json'), 'utf8'));
    const before = journal.entries.filter((e: { idx: number }) => e.idx <= 1);
    writeFileSync(join(dir, 'meta/_journal.json'), JSON.stringify({ ...journal, entries: before }));
    for (const e of before) copyFileSync(join(MIGRATIONS, `${e.tag}.sql`), join(dir, `${e.tag}.sql`));

    const client = createClient({ url: ':memory:' });
    const oldDb = drizzle(client);
    try {
      await migrate(oldDb, { migrationsFolder: dir });
      await client.execute(
        "INSERT INTO users (id, email, password_hash, name, user_type) VALUES (1, 'p@example.com', 'x', 'Pat', 'parent')"
      );
      await client.execute(
        "INSERT INTO users (id, email, password_hash, name, user_type, parent_id) VALUES (2, 's@example.com', 'x', 'Sam', 'student', 1)"
      );

      await migrate(oldDb, { migrationsFolder: MIGRATIONS });

      const { rows } = await client.execute('SELECT user_type, state FROM users ORDER BY id');
      expect(rows.map((r) => [r.user_type, r.state])).toEqual([
        ['parent', 'IL'],
        ['student', 'IL'],
      ]);
    } finally {
      client.close();
    }
  });
});

describe('the Illinois rule set', () => {
  it('is the rule set for IL', () => {
    expect(isStateCode('IL')).toBe(true);
    expect(getStateRules('IL')).toBe(illinois);
  });

  it('rejects an unsupported code', () => {
    expect(isStateCode('ZZ')).toBe(false);
    expect(isStateCode(null)).toBe(false);
    expect(() => getStateRules('ZZ')).toThrow(/No rule set/);
  });

  it('INV-5: cites its sources and the date they were checked', () => {
    expect(illinois.sources.length).toBeGreaterThan(0);
    for (const source of illinois.sources) {
      expect(source.title).not.toBe('');
      expect(source.url).toMatch(/^https:\/\//);
    }
    expect(illinois.sourcesChecked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('INV-2: requirements and the form layout live only in src/lib/states/', () => {
  // Literals that belong to a state rule set. The per-trip 0-600 minute limit
  // is not a state requirement, so a bare 600 is not on the list.
  const FORBIDDEN: [string, RegExp][] = [
    ['requirement minutes', /(?<![:\d])3000\b/],
    ['requirement minutes', /\b(?:50|10) \* 60\b/],
    ['hour requirement label', /\b(?:50|10)-Hour\b/],
    ['form number', /DSD X/],
    ['form title', /Behind-the-Wheel/],
    ['log column title', /Location of Practice|Weather Conditions|Daytime Total|Nighttime Total|Grand Total/],
    ['signature label', /Student Signature|Guardian Signature/],
  ];

  // Owned elsewhere: rule sets and their fixtures; tests; and the public pages
  // and brand page, whose copy story 3.1 makes state-neutral.
  function skipped(rel: string): boolean {
    return (
      rel.startsWith(`lib${sep}states${sep}`) ||
      rel.startsWith(`app${sep}(public)${sep}`) ||
      /\.test\.tsx?$/.test(rel)
    );
  }

  function sourceFiles(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) return sourceFiles(path);
      return /\.tsx?$/.test(name) ? [path] : [];
    });
  }

  it('finds no requirement, form name or log column literal elsewhere in src/', () => {
    const hits: string[] = [];
    for (const path of sourceFiles(SRC)) {
      const rel = relative(SRC, path);
      if (skipped(rel)) continue;
      readFileSync(path, 'utf8').split('\n').forEach((line, i) => {
        for (const [what, re] of FORBIDDEN) {
          if (re.test(line)) hits.push(`${rel}:${i + 1} (${what}): ${line.trim()}`);
        }
      });
    }
    expect(hits).toEqual([]);
  });
});
