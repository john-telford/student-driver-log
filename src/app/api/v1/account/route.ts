import { requireApiUser } from '@/lib/api-auth';
import { readJsonObject } from '@/lib/api-body';
import { errorResponse } from '@/lib/api-error';
import { preflight, withCors } from '@/lib/cors';
import { clientIp } from '@/lib/rate-limit';
import { securityEvent } from '@/lib/security-event';
import { deleteAccount } from '@/services/accounts';
import { ForbiddenError } from '@/services/errors';
import { setFamilyUsage } from '@/services/usage-data';
import { getUserProfile } from '@/services/users';

// DELETE /api/v1/account — permanently delete the caller's account (App Store
// Guideline 5.1.1(v)). 204 on success. A parent's deletion removes the whole
// family: every student account and every trip. A student's removes only that
// student and their trips; the parent account stays (services/accounts).
// The app asks for confirmation before calling this; the server doesn't.
export async function DELETE(request: Request): Promise<Response> {
  try {
    const caller = await requireApiUser(request);
    // 401 if the account is already gone, so a retried delete is idempotent
    // from the app's side (it signs out on 401 either way).
    await getUserProfile(caller.userId);
    await deleteAccount(caller);
    securityEvent('account.deleted', {
      surface: 'api',
      ip: clientIp(request.headers),
      userId: caller.userId,
      outcome: caller.userType,
    });
    return withCors(request, new Response(null, { status: 204 }));
  } catch (err) {
    return withCors(request, errorResponse(err, request));
  }
}

// PATCH /api/v1/account — { usageDataEnabled?: boolean, usageNoticeSeen?: true }
// → 200 { usageDataEnabled, usageNoticeSeen }. The family usage setting
// (E04-REQ-12), parent tokens only: a student gets 403. usageDataEnabled saves
// on or off for the whole family; usageNoticeSeen records that the parent saw
// the family notice in the app. Either one records the notice, since the app
// shows the notice wherever it offers the choice. The response's
// usageDataEnabled is the family's effective setting, as GET /api/v1/me reports
// it. Other keys are ignored; a wrong type or neither key is a 400.
export async function PATCH(request: Request): Promise<Response> {
  try {
    const caller = await requireApiUser(request);
    if (caller.userType !== 'parent') {
      throw new ForbiddenError('Only parent accounts can change the family usage setting.');
    }
    const body = await readJsonObject(request);
    const family = await setFamilyUsage(caller.userId, {
      enabled: body.usageDataEnabled,
      noticeSeen: body.usageNoticeSeen,
    });
    securityEvent('usage_data.changed', {
      surface: 'api',
      ip: clientIp(request.headers),
      userId: caller.userId,
      outcome: family.usageOn ? 'on' : 'off',
    });
    return withCors(
      request,
      Response.json({
        usageDataEnabled: family.usageOn && family.noticeSeen,
        usageNoticeSeen: family.noticeSeen,
      })
    );
  } catch (err) {
    return withCors(request, errorResponse(err, request));
  }
}

export async function OPTIONS(request: Request): Promise<Response> {
  return preflight(request);
}
