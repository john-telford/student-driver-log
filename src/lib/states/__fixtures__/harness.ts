import { renderToStaticMarkup } from 'react-dom/server';
import type { ReactElement, ReactNode } from 'react';
import { db } from '@/db';
import { passwordResetTokens, trips, users } from '@/db/schema';

// Test support for the INV-1 fixtures (story 1.1): seeds one Illinois family
// and renders every surface that shows the requirements or the log. The same
// code captured the fixtures before the rule-set change and checks them after,
// so the two runs differ only in the code under test.
//
// The caller's test file mocks '@/auth', '@/app/(app)/actions', 'next/navigation'
// and '@react-pdf/renderer' (renderToBuffer only), points DATABASE_URL at
// ':memory:', runs the migrations, and fakes Date at FIXED_NOW.

export const FIXED_NOW = new Date('2026-12-07T18:00:00Z');

export type Family = { parentId: number; studentId: number; emptyStudentId: number };

// A parent with two students: one with two trips (120 day, 30 night in all),
// one with none.
export async function seedFamily(): Promise<Family> {
  await db.delete(passwordResetTokens);
  await db.delete(trips);
  await db.delete(users);
  const [parent] = await db
    .insert(users)
    .values({ email: 'pat@example.com', passwordHash: 'x', name: 'Pat Parent', userType: 'parent' })
    .returning();
  const [student] = await db
    .insert(users)
    .values({ email: 'avery@example.com', passwordHash: 'x', name: 'Avery Student', userType: 'student', parentId: parent.id })
    .returning();
  const [empty] = await db
    .insert(users)
    .values({ email: 'blake@example.com', passwordHash: 'x', name: 'Blake Student', userType: 'student', parentId: parent.id })
    .returning();
  await db.insert(trips).values([
    {
      studentId: student.id, createdBy: parent.id, tripDate: '2026-10-03',
      locationType: 'highway', weather: 'rain', daytimeMinutes: 30, nighttimeMinutes: 30,
    },
    {
      studentId: student.id, createdBy: student.id, tripDate: '2026-10-01',
      locationType: 'parking_lot', weather: 'clear', daytimeMinutes: 90, nighttimeMinutes: 0,
    },
  ]);
  return { parentId: parent.id, studentId: student.id, emptyStudentId: empty.id };
}

// The printable part of the report screen: everything from the report
// container on (the header, the log table and the signatures).
export function reportContainer(html: string): string {
  const start = html.indexOf('<div class="report-container">');
  if (start < 0) throw new Error('report container not found');
  return html.slice(start);
}

export function markup(element: ReactElement): string {
  return renderToStaticMarkup(element);
}

// Visible text of a markup string, one entry per text run.
export function textOf(html: string): string[] {
  return html
    .replace(/<[^>]+>/g, '\n')
    .split('\n')
    .map((t) => t.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim())
    .filter((t) => t.length > 0);
}

// A react-pdf element tree as plain data: each primitive with its merged style
// and props, function components expanded. Equal trees draw the same PDF.
export type PdfNode = string | { type: string; props: Record<string, unknown>; style: Record<string, unknown>; children: PdfNode[] };

function mergeStyle(style: unknown): Record<string, unknown> {
  if (!style) return {};
  if (Array.isArray(style)) return Object.assign({}, ...style.map(mergeStyle));
  return { ...(style as Record<string, unknown>) };
}

export function pdfTree(node: ReactNode): PdfNode[] {
  if (node === null || node === undefined || typeof node === 'boolean') return [];
  if (typeof node === 'string' || typeof node === 'number') return [String(node)];
  if (Array.isArray(node)) return node.flatMap(pdfTree);
  const el = node as ReactElement<Record<string, unknown>>;
  if (typeof el.type === 'function') {
    return pdfTree((el.type as (p: unknown) => ReactNode)(el.props));
  }
  const { children, style, ...rest } = el.props ?? {};
  const props: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rest)) {
    if (typeof v !== 'function') props[k] = v;
  }
  return [{ type: String(el.type), props, style: mergeStyle(style), children: pdfTree(children as ReactNode) }];
}

// Every string in a PDF tree, in drawing order.
export function pdfText(tree: PdfNode[]): string[] {
  return tree.flatMap((n) => (typeof n === 'string' ? [n] : pdfText(n.children)));
}
