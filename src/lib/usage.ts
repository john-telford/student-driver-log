// The one place that decides what, if anything, the app sends Pendo (Novus).
//
// Pendo gets keyed hashes of account ids, the account's role and the surface,
// nothing else: no name, email, raw database id, trip data or typed text
// (initiative-multi-state INV-7). A family that has turned usage data off, or
// whose parent has not yet seen the family notice, sends nothing (INV-8).
//
// Server-only: it reads USAGE_ID_SECRET. Import it from server components.
import { createHmac } from 'node:crypto';

// Pendo's browser API key, from Novus's install. It is a public client key
// (it ships in every page that loads the agent), not a secret.
export const PENDO_API_KEY = '54d89464-9a11-41cd-86eb-a4ae38efdaa3';

// Off until the family notice and the privacy-policy update ship (epic 4,
// story 2). Flip it in the same pull request that ships them.
export const USAGE_NOTICE_LIVE = false;

export type UsageRole = 'parent' | 'student';

export type UsageVisitor = {
  id: string; // keyed hash of the account id
  familyId: string; // keyed hash of the parent's account id
  role: UsageRole;
  surface: 'web';
};

export type FamilyUsage = {
  usageOn: boolean; // the parent's family switch
  noticeSeen: boolean; // the parent has seen the family notice
};

// HMAC-SHA256 keyed by USAGE_ID_SECRET, so Pendo can't reverse or join the
// value to a database id. Returns null when the secret isn't set.
export function usageHash(
  kind: 'account' | 'family',
  id: number | string,
  secret: string | undefined = process.env.USAGE_ID_SECRET,
): string | null {
  if (!secret) return null;
  return createHmac('sha256', secret).update(`${kind}:${id}`).digest('hex');
}

// STUB until story 2 adds the family setting and the notice record to the
// database. John chose "everyone on by default", so usageOn is true, but no
// parent has seen a notice yet, so nothing is sent.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function familyUsage(parentAccountId: number): Promise<FamilyUsage> {
  return { usageOn: true, noticeSeen: false };
}

export function usageVisitor(
  account: { id: number | string; userType: string; parentId: number | null },
  family: FamilyUsage,
  options: { live?: boolean; secret?: string | undefined } = {},
): UsageVisitor | null {
  const live = options.live ?? USAGE_NOTICE_LIVE;
  const secret = 'secret' in options ? options.secret : process.env.USAGE_ID_SECRET;
  if (!live || !family.usageOn || !family.noticeSeen) return null;
  if (account.userType !== 'parent' && account.userType !== 'student') return null;

  const familyParentId = account.userType === 'parent' ? account.id : account.parentId;
  if (familyParentId === null || familyParentId === undefined) return null;

  const id = usageHash('account', account.id, secret);
  const familyId = usageHash('family', familyParentId, secret);
  if (!id || !familyId) return null;

  return { id, familyId, role: account.userType, surface: 'web' };
}
