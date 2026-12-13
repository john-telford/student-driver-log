import { requireApiUser } from '@/lib/api-auth';
import { readJsonObject } from '@/lib/api-body';
import { errorResponse } from '@/lib/api-error';
import { preflight, withCors } from '@/lib/cors';
import { clientIp } from '@/lib/rate-limit';
import { securityEvent } from '@/lib/security-event';
import { setStudentState } from '@/services/accounts';
import { ForbiddenError, ValidationError } from '@/services/errors';

// One of a parent's students. Parent tokens only: a student gets 403.

function parseStudentId(id: string): number {
  // Positive canonical decimal integers only, as trip ids.
  const studentId = /^\d+$/.test(id) ? Number(id) : NaN;
  if (!Number.isSafeInteger(studentId) || studentId <= 0) {
    throw new ValidationError('Invalid student id.', { id: 'Invalid student id.' });
  }
  return studentId;
}

// PATCH /api/v1/students/:id — { state } → 200 { id, name, email, state }.
// A parent moves one of their students to another supported state, as the
// website's Students page does (arch-multi-state AD-7). Only `state` is read;
// trips are never rewritten. An unsupported code is a 400 on `fields.state`,
// and a student who isn't the parent's own is a 404.
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  try {
    const caller = await requireApiUser(request);
    if (caller.userType !== 'parent') {
      throw new ForbiddenError('Only parent accounts can manage students.');
    }
    const parentId = caller.userId;
    const studentId = parseStudentId((await params).id);
    const body = await readJsonObject(request);
    const student = await setStudentState(parentId, studentId, body.state);
    securityEvent('student.state_changed', {
      surface: 'api',
      ip: clientIp(request.headers),
      userId: parentId,
      path: `students/${studentId}`,
      outcome: student.state,
    });
    return withCors(request, Response.json(student));
  } catch (err) {
    return withCors(request, errorResponse(err, request));
  }
}

export async function OPTIONS(request: Request): Promise<Response> {
  return preflight(request);
}
