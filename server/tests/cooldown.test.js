const { nextEligibleDate, isEligible, cooldownCutoff, DAY_MS } = require('../src/utils/cooldown');
const { normalizePhone, parseBloodGroup } = require('../src/utils/helpers');

describe('cooldown helpers', () => {
  const now = new Date('2026-12-01T00:00:00Z');

  test('nextEligibleDate is null when the donor never donated', () => {
    expect(nextEligibleDate(null)).toBeNull();
  });

  test('nextEligibleDate is exactly 90 days after the last donation', () => {
    const last = new Date('2026-09-02T00:00:00Z');
    expect(nextEligibleDate(last).getTime() - last.getTime()).toBe(90 * DAY_MS);
  });

  test('isEligible is true if never donated', () => {
    expect(isEligible(null, now)).toBe(true);
  });

  test('isEligible is false at day 89 and true at day 90', () => {
    const at = (daysAgo) => new Date(now.getTime() - daysAgo * DAY_MS);
    expect(isEligible(at(89), now)).toBe(false);
    expect(isEligible(at(90), now)).toBe(true);
    expect(isEligible(at(120), now)).toBe(true);
  });

  test('cooldownCutoff is 90 days before now', () => {
    expect(now.getTime() - cooldownCutoff(now).getTime()).toBe(90 * DAY_MS);
  });
});

describe('input helpers', () => {
  test('normalizePhone strips spaces, dashes and the +91 prefix', () => {
    expect(normalizePhone('98765 43210')).toBe('9876543210');
    expect(normalizePhone('+91 98765-43210')).toBe('9876543210');
    expect(normalizePhone('919876543210')).toBe('9876543210');
  });

  test('normalizePhone does not cut a real number that starts with 91', () => {
    expect(normalizePhone('9123456789')).toBe('9123456789');
  });

  test('parseBloodGroup accepts a space for "+" and lowercase', () => {
    expect(parseBloodGroup('A ')).toBe('A+');
    expect(parseBloodGroup('ab-')).toBe('AB-');
  });

  test('parseBloodGroup rejects unknown groups', () => {
    expect(() => parseBloodGroup('Z+')).toThrow(/Invalid blood group/);
  });
});
