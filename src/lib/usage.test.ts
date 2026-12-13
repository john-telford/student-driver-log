import { describe, it, expect } from 'vitest';
import { usageHash, usageVisitor, familyUsage, USAGE_NOTICE_LIVE, type FamilyUsage } from './usage';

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

describe('the gate as shipped in this pull request', () => {
  it('is closed: the notice flag is off and no family has seen a notice', async () => {
    expect(USAGE_NOTICE_LIVE).toBe(false);
    const family = await familyUsage(7);
    expect(family.noticeSeen).toBe(false);
    expect(usageVisitor(parent, family, { secret: SECRET })).toBeNull();
  });
});
