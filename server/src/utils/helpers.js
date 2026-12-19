const { BLOOD_GROUPS } = require('./constants');
const ApiError = require('./ApiError');

// Copy only the allowed keys from an object (protects against mass assignment,
// e.g. a client sending { "isAdmin": true } or overwriting lastDonationDate).
function pick(source, keys) {
  const result = {};
  for (const key of keys) {
    if (source && source[key] !== undefined) result[key] = source[key];
  }
  return result;
}

// Escape regex special characters so user input is matched literally.
function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// "98765 43210", "+91 98765-43210", "919876543210" -> "9876543210"
function normalizePhone(value) {
  const digits = String(value).replace(/\D/g, '');
  return digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
}

// In a URL, an unencoded "+" is read as a space ("A+" arrives as "A "),
// so we turn spaces back into "+" before validating.
function parseBloodGroup(value) {
  const normalized = String(value).replace(/ /g, '+').trim().toUpperCase();
  if (!BLOOD_GROUPS.includes(normalized)) {
    throw new ApiError(400, `Invalid blood group. Use one of: ${BLOOD_GROUPS.join(', ')}`);
  }
  return normalized;
}

// Reads ?limit=... safely (default 50, max 100).
function parseLimit(value, fallback = 50, max = 100) {
  const n = Number.parseInt(value, 10);
  if (Number.isNaN(n) || n < 1) return fallback;
  return Math.min(n, max);
}

module.exports = { pick, escapeRegex, normalizePhone, parseBloodGroup, parseLimit };
