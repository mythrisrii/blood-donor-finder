const { COOLDOWN_DAYS } = require('./constants');

const DAY_MS = 24 * 60 * 60 * 1000;

// Date when a donor may donate again (null if they have never donated).
function nextEligibleDate(lastDonationDate) {
  if (!lastDonationDate) return null;
  return new Date(new Date(lastDonationDate).getTime() + COOLDOWN_DAYS * DAY_MS);
}

// Can a donor whose last donation was on `lastDonationDate` donate at time `at`?
function isEligible(lastDonationDate, at = new Date()) {
  const next = nextEligibleDate(lastDonationDate);
  return next === null || new Date(at).getTime() >= next.getTime();
}

// Any donor whose last donation is on/before this date is out of cooldown.
// Used in database queries: { lastDonationDate: { $lte: cooldownCutoff() } }
function cooldownCutoff(now = new Date()) {
  return new Date(new Date(now).getTime() - COOLDOWN_DAYS * DAY_MS);
}

module.exports = { nextEligibleDate, isEligible, cooldownCutoff, DAY_MS };
