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

// The master switch for sending anything to Pendo. Story 2 shipped the family
// setting, the notice and the privacy policy; John decides after review when
// to turn this on (and sets USAGE_ID_SECRET in Vercel). Until then nothing is
// sent and the API reports no usage ids.
export const USAGE_NOTICE_LIVE = false;

export type UsageRole = 'parent' | 'student';

export type UsageVisitor = {
  id: string; // keyed hash of the account id
  familyId: string; // keyed hash of the parent's account id
  role: UsageRole;
  surface: 'web';
};

export type FamilyUsage = {
  usageOn: boolean; // the parent's family switch (no choice yet counts as on)
  noticeSeen: boolean; // the parent has seen the family notice
};

// The family's stored choice and notice record (parent row, arch AD-9) as the
// gate reads them. Read from the database by src/services/usage-data.ts.
export function familyUsageFrom(row: { usageData: 'on' | 'off' | null; usageNoticeAt: string | null } | undefined): FamilyUsage {
  if (!row) return { usageOn: false, noticeSeen: false };
  return { usageOn: row.usageData !== 'off', noticeSeen: row.usageNoticeAt !== null };
}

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

export type UsageApiFields = {
  usageId: string | null;
  usageFamilyId: string | null;
  usageDataEnabled: boolean;
};

// The three fields GET /api/v1/me adds (E04-REQ-11). usageDataEnabled is the
// family's effective setting: on only once the parent has seen the notice and
// left usage on. The ids are null unless the app may send right now (the
// master switch is on and USAGE_ID_SECRET is set), so a client starts its SDK
// only when both ids are present and usageDataEnabled is true.
export function usageApiFields(
  account: { id: number | string; userType: string; parentId: number | null },
  family: FamilyUsage,
  options: { live?: boolean; secret?: string | undefined } = {},
): UsageApiFields {
  const usageDataEnabled = family.usageOn && family.noticeSeen;
  const visitor = usageVisitor(account, family, options);
  return {
    usageId: visitor?.id ?? null,
    usageFamilyId: visitor?.familyId ?? null,
    usageDataEnabled,
  };
}
