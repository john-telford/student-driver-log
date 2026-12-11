import { requireApiUser, resolveApiStudentId } from '@/lib/api-auth';
import { errorResponse } from '@/lib/api-error';
import { preflight, withCors } from '@/lib/cors';
import { getReport } from '@/services/report';

// GET /api/v1/report — the student's totals + progress vs their state's rule set,
// with the state's form and log columns (arch-multi-state AD-3, AD-5).
export async function GET(request: Request): Promise<Response> {
  try {
    const caller = await requireApiUser(request);
    const studentId = await resolveApiStudentId(caller, request);
    const report = await getReport(studentId);
    return withCors(request, Response.json(report));
  } catch (err) {
    return withCors(request, errorResponse(err, request));
  }
}

export async function OPTIONS(request: Request): Promise<Response> {
  return preflight(request);
}
