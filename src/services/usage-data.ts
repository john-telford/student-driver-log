import { and, eq, isNull } from 'drizzle-orm';
import { db } from '@/db';
import { users } from '@/db/schema';
import { familyUsageFrom, type FamilyUsage } from '@/lib/usage';
import { ValidationError } from './errors';

// The family usage-data setting and the notice record, both on the parent's
// row (arch-multi-state AD-9). Shared by the website (Server Actions, the app
// layout) and /api/v1, so the two surfaces can't disagree about a family.

// Reads a family's setting by its parent's account id. A missing parent shares
// nothing.
export async function familyUsage(parentId: number): Promise<FamilyUsage> {
  const [row] = await db
    .select({ usageData: users.usageData, usageNoticeAt: users.usageNoticeAt })
    .from(users)
    .where(and(eq(users.id, parentId), eq(users.userType, 'parent')))
    .limit(1);
  return familyUsageFrom(row);
}

export type UsageDataUpdate = { enabled?: unknown; noticeSeen?: unknown };

// A parent's change to the family setting (E04-REQ-09, E04-REQ-12, E04-REQ-28).
// `enabled` saves on or off for the whole family. `noticeSeen: true` records
// that the parent saw the family notice; the first time is kept. Choosing on or
// off also records the notice, because every place that offers the choice
// shows the notice with it. The caller has already checked `parentId` is a
// parent. Throws ValidationError on a wrong type or an empty update.
export async function setFamilyUsage(parentId: number, update: UsageDataUpdate): Promise<FamilyUsage> {
  const { enabled, noticeSeen } = update;
  if (enabled !== undefined && typeof enabled !== 'boolean') {
    throw new ValidationError('usageDataEnabled must be true or false.', {
      usageDataEnabled: 'usageDataEnabled must be true or false.',
    });
  }
  if (noticeSeen !== undefined && noticeSeen !== true) {
    throw new ValidationError('usageNoticeSeen can only be true.', {
      usageNoticeSeen: 'usageNoticeSeen can only be true.',
    });
  }
  if (enabled === undefined && noticeSeen === undefined) {
    throw new ValidationError('Nothing to update.', { body: 'Send usageDataEnabled or usageNoticeSeen.' });
  }

  const parentRow = and(eq(users.id, parentId), eq(users.userType, 'parent'));
  // Only the first sighting is recorded, so the date stays the one the parent
  // first saw the notice.
  await db
    .update(users)
    .set({ usageNoticeAt: new Date().toISOString() })
    .where(and(parentRow, isNull(users.usageNoticeAt)));
  if (enabled !== undefined) {
    await db.update(users).set({ usageData: enabled ? 'on' : 'off' }).where(parentRow);
  }
  return familyUsage(parentId);
}
