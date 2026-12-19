// Single source of truth for values used by models, controllers and tests.
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

// A donor must wait this many days between two donations.
const COOLDOWN_DAYS = 90;

const URGENCY_LEVELS = ['critical', 'high', 'normal'];

// Used to sort the urgent-requests board (lower number = shown first).
const URGENCY_RANK = { critical: 0, high: 1, normal: 2 };

const REQUEST_STATUSES = ['open', 'fulfilled'];

// Indian mobile numbers: 10 digits starting with 6, 7, 8 or 9.
const PHONE_REGEX = /^[6-9]\d{9}$/;

module.exports = {
  BLOOD_GROUPS,
  COOLDOWN_DAYS,
  URGENCY_LEVELS,
  URGENCY_RANK,
  REQUEST_STATUSES,
  PHONE_REGEX,
};
