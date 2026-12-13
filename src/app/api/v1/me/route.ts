import { requireApiUser } from '@/lib/api-auth';
import { errorResponse } from '@/lib/api-error';
import { preflight, withCors } from '@/lib/cors';
import { usageApiFields } from '@/lib/usage';
import { getUserProfile } from '@/services/users';
import { familyUsage } from '@/services/usage-data';

// GET /api/v1/me — the caller's own identity ({ id, name, email, userType, state };
// state is null for a parent), plus the usage fields (E04-REQ-11, additive):
// usageDataEnabled is the family's setting (true only once the parent has seen
// the family notice and left usage on); usageId and usageFamilyId are keyed
// hashes, null unless the app may send usage now. A client starts usage
// tracking only when both ids are present and usageDataEnabled is true.
// Deliberately does NOT call resolveApiStudentId: it returns only the caller's
// own row, so it is safe for parent tokens too (parents are rejected on the
// data routes, which lets a client show "parents aren't supported yet").
export async function GET(request: Request): Promise<Response> {
  try {
    const caller = await requireApiUser(request);
    const profile = await getUserProfile(caller.userId);
    const familyParentId = caller.userType === 'parent' ? caller.userId : caller.parentId;
    const family =
      familyParentId === null
        ? { usageOn: false, noticeSeen: false }
        : await familyUsage(familyParentId);
    const usage = usageApiFields(
      { id: caller.userId, userType: caller.userType, parentId: caller.parentId },
      family
    );
    // Personal data + bearer-authenticated: never let an intermediary cache it.
    return withCors(
      request,
      Response.json({ ...profile, ...usage }, { headers: { 'Cache-Control': 'no-store' } })
    );
  } catch (err) {
    return withCors(request, errorResponse(err, request));
  }
}

export async function OPTIONS(request: Request): Promise<Response> {
  return preflight(request);
}
