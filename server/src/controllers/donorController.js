const Donor = require('../models/Donor');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { pick, escapeRegex, parseBloodGroup, parseLimit } = require('../utils/helpers');
const { isEligible, nextEligibleDate, cooldownCutoff } = require('../utils/cooldown');

// POST /api/donors  - register a new donor
const registerDonor = asyncHandler(async (req, res) => {
  const data = pick(req.body, ['name', 'bloodGroup', 'city', 'phone', 'age']);
  const donor = await Donor.create(data);
  res.status(201).json({ donor });
});

// GET /api/donors?bloodGroup=A%2B&city=hyd&availableOnly=true
const searchDonors = asyncHandler(async (req, res) => {
  const { bloodGroup, city, availableOnly = 'true' } = req.query;
  const filter = {};

  if (bloodGroup) filter.bloodGroup = parseBloodGroup(bloodGroup);
  if (city && String(city).trim()) {
    filter.city = new RegExp(escapeRegex(String(city).trim()), 'i'); // contains, case-insensitive
  }

  // By default only show donors who can donate right now:
  // switched on by the donor AND (never donated OR cooldown is over).
  if (availableOnly !== 'false') {
    filter.isAvailable = true;
    filter.$or = [{ lastDonationDate: null }, { lastDonationDate: { $lte: cooldownCutoff() } }];
  }

  const donors = await Donor.find(filter).sort({ createdAt: -1 }).limit(parseLimit(req.query.limit));
  res.json({ count: donors.length, donors });
});

// GET /api/donors/:id
const getDonor = asyncHandler(async (req, res) => {
  const donor = await Donor.findById(req.params.id);
  if (!donor) throw new ApiError(404, 'Donor not found');
  res.json({ donor });
});

// PATCH /api/donors/:id/availability   body: { "isAvailable": true | false }
const setAvailability = asyncHandler(async (req, res) => {
  const { isAvailable } = req.body;
  if (typeof isAvailable !== 'boolean') {
    throw new ApiError(400, '"isAvailable" must be true or false');
  }
  const donor = await Donor.findById(req.params.id);
  if (!donor) throw new ApiError(404, 'Donor not found');

  donor.isAvailable = isAvailable;
  await donor.save();
  res.json({ donor });
});

// POST /api/donors/:id/donations   body (optional): { "donatedOn": "2026-12-01" }
// Records a donation and starts the 90-day cooldown.
const recordDonation = asyncHandler(async (req, res) => {
  const donor = await Donor.findById(req.params.id);
  if (!donor) throw new ApiError(404, 'Donor not found');

  const now = new Date();
  const donatedOn = req.body.donatedOn ? new Date(req.body.donatedOn) : now;

  if (Number.isNaN(donatedOn.getTime())) {
    throw new ApiError(400, '"donatedOn" must be a valid date');
  }
  if (donatedOn.getTime() > now.getTime()) {
    throw new ApiError(400, '"donatedOn" cannot be in the future');
  }
  if (!isEligible(donor.lastDonationDate, donatedOn)) {
    const next = nextEligibleDate(donor.lastDonationDate).toISOString().slice(0, 10);
    throw new ApiError(409, `Donor is in the 90-day cooldown and can donate again on ${next}`, {
      nextEligibleDate: next,
    });
  }

  donor.lastDonationDate = donatedOn;
  await donor.save();
  res.status(201).json({ message: 'Donation recorded', donor });
});

module.exports = { registerDonor, searchDonors, getDonor, setAvailability, recordDonation };
