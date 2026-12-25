import { describe, it, expect } from 'vitest';
import {
  familyUsageFrom,
  usageApiFields,
  usageHash,
  usageVisitor,
  USAGE_NOTICE_LIVE,
  type FamilyUsage,
} from './usage';

const SECRET = 'test-only-usage-secret';
const ON_AND_SEEN: FamilyUsage = { usageOn: true, noticeSeen: true };
const parent = { id: 7, userType: 'parent', parentId: null };
const student = { id: 12, userType: 'student', parentId: 7 };

describe('usageHash', () => {
  it('is a stable 64-character hex HMAC', () => {
    const a = usageHash('account', 7, SECRET);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(usageHash('account', 7, SECRET)).toBe(a);
  });

  it('depends on the secret and on the kind', () => {
    expect(usageHash('account', 7, SECRET)).not.toBe(usageHash('account', 7, 'other'));
    expect(usageHash('account', 7, SECRET)).not.toBe(usageHash('family', 7, SECRET));
  });

  it('returns null without a secret', () => {
    expect(usageHash('account', 7, undefined)).toBeNull();
    expect(usageHash('account', 7, '')).toBeNull();
  });
});

describe('usageVisitor', () => {
  it('sends only hashed ids, role and surface when every gate is open', () => {
    const v = usageVisitor(student, ON_AND_SEEN, { live: true, secret: SECRET });
    expect(v).toEqual({
      id: usageHash('account', 12, SECRET),
      familyId: usageHash('family', 7, SECRET),
      role: 'student',
      surface: 'web',
    });
    expect(Object.keys(v!).sort()).toEqual(['familyId', 'id', 'role', 'surface']);
  });

  it('puts a parent and their student in the same family', () => {
    const p = usageVisitor(parent, ON_AND_SEEN, { live: true, secret: SECRET });
    const s = usageVisitor(student, ON_AND_SEEN, { live: true, secret: SECRET });
    expect(p?.familyId).toBe(s?.familyId);
    expect(p?.id).not.toBe(s?.id);
  });

  it('sends nothing until the notice ships', () => {
    expect(usageVisitor(parent, ON_AND_SEEN, { live: false, secret: SECRET })).toBeNull();
  });

  it('sends nothing for a family that turned usage off', () => {
    expect(
      usageVisitor(student, { usageOn: false, noticeSeen: true }, { live: true, secret: SECRET }),
    ).toBeNull();
  });

  it('sends nothing while the parent has not seen the notice', () => {
    expect(
      usageVisitor(student, { usageOn: true, noticeSeen: false }, { live: true, secret: SECRET }),
    ).toBeNull();
  });

  it('sends nothing without the secret, or for a student with no parent', () => {
    expect(usageVisitor(parent, ON_AND_SEEN, { live: true, secret: undefined })).toBeNull();
    expect(
      usageVisitor({ id: 3, userType: 'student', parentId: null }, ON_AND_SEEN, {
        live: true,
        secret: SECRET,
      }),
    ).toBeNull();
  });
});

describe('familyUsageFrom', () => {
  it('counts a parent who has not chosen as on (John: everyone on by default)', () => {
    expect(familyUsageFrom({ usageData: null, usageNoticeAt: '2026-12-13T00:00:00.000Z' })).toEqual({
      usageOn: true,
      noticeSeen: true,
    });
  });

  it('reads off, and a missing notice', () => {
    expect(familyUsageFrom({ usageData: 'off', usageNoticeAt: null })).toEqual({
      usageOn: false,
      noticeSeen: false,
    });
    expect(familyUsageFrom({ usageData: 'on', usageNoticeAt: null }).noticeSeen).toBe(false);
  });

  it('shares nothing for a missing parent row', () => {
    expect(familyUsageFrom(undefined)).toEqual({ usageOn: false, noticeSeen: false });
  });
});

describe('usageApiFields (GET /api/v1/me)', () => {
  it('reports the ids and the setting when the app may send', () => {
    expect(usageApiFields(student, ON_AND_SEEN, { live: true, secret: SECRET })).toEqual({
      usageId: usageHash('account', 12, SECRET),
      usageFamilyId: usageHash('family', 7, SECRET),
      usageDataEnabled: true,
    });
  });

  it('is disabled for every account in a family whose parent has not seen the notice', () => {
    const unseen = { usageOn: true, noticeSeen: false };
    for (const account of [parent, student]) {
      expect(usageApiFields(account, unseen, { live: true, secret: SECRET })).toEqual({
        usageId: null,
        usageFamilyId: null,
        usageDataEnabled: false,
      });
    }
  });

  it('is disabled for a family that turned usage off', () => {
    expect(usageApiFields(parent, { usageOn: false, noticeSeen: true }, { live: true, secret: SECRET }).usageDataEnabled).toBe(false);
  });

  it('keeps the family setting but gives no ids while the master switch is off', () => {
    expect(usageApiFields(parent, ON_AND_SEEN, { live: false, secret: SECRET })).toEqual({
      usageId: null,
      usageFamilyId: null,
      usageDataEnabled: true,
    });
  });
});

describe('the gate as shipped in this pull request', () => {
  it('is closed: the master switch is off, so nothing is sent and no ids are reported', () => {
    expect(USAGE_NOTICE_LIVE).toBe(false);
    expect(usageVisitor(parent, ON_AND_SEEN, { secret: SECRET })).toBeNull();
    expect(usageApiFields(parent, ON_AND_SEEN, { secret: SECRET }).usageId).toBeNull();
  });
});
