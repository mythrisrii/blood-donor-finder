const BloodRequest = require('../models/BloodRequest');
const Donor = require('../models/Donor');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { pick, escapeRegex, parseBloodGroup, parseLimit } = require('../utils/helpers');
const { cooldownCutoff } = require('../utils/cooldown');
const { URGENCY_RANK, REQUEST_STATUSES } = require('../utils/constants');

// POST /api/requests  - post an urgent blood request
const createRequest = asyncHandler(async (req, res) => {
  const data = pick(req.body, [
    'patientName',
    'bloodGroup',
    'city',
    'hospital',
    'unitsNeeded',
    'urgency',
    'contactPhone',
    'notes',
  ]);
  const request = await BloodRequest.create(data);
  res.status(201).json({ request });
});

// GET /api/requests?status=open|fulfilled|all&bloodGroup=O-&city=pune
// The board: most urgent first, then newest first.
const listRequests = asyncHandler(async (req, res) => {
  const { status = 'open', bloodGroup, city } = req.query;
  const filter = {};

  if (status !== 'all') {
    if (!REQUEST_STATUSES.includes(status)) {
      throw new ApiError(400, `Invalid status. Use one of: ${REQUEST_STATUSES.join(', ')}, all`);
    }
    filter.status = status;
  }
  if (bloodGroup) filter.bloodGroup = parseBloodGroup(bloodGroup);
  if (city && String(city).trim()) {
    filter.city = new RegExp(escapeRegex(String(city).trim()), 'i');
  }

  const requests = await BloodRequest.find(filter)
    .sort({ createdAt: -1 })
    .limit(parseLimit(req.query.limit));

  // Sort by urgency in JavaScript. Array.sort is stable, so the newest-first
  // order from the database is kept inside each urgency level.
  requests.sort((a, b) => URGENCY_RANK[a.urgency] - URGENCY_RANK[b.urgency]);

  res.json({ count: requests.length, requests });
});

// PATCH /api/requests/:id/fulfil  - mark a request as fulfilled
const fulfilRequest = asyncHandler(async (req, res) => {
  const request = await BloodRequest.findById(req.params.id);
  if (!request) throw new ApiError(404, 'Request not found');
  if (request.status === 'fulfilled') {
    throw new ApiError(409, 'This request has already been fulfilled');
  }

  request.status = 'fulfilled';
  request.fulfilledAt = new Date();
  await request.save();
  res.json({ request });
});

// GET /api/requests/:id/matches - donors who can help with this request
// (same blood group, same city, switched on and out of cooldown).
const findMatches = asyncHandler(async (req, res) => {
  const request = await BloodRequest.findById(req.params.id);
  if (!request) throw new ApiError(404, 'Request not found');

  const donors = await Donor.find({
    bloodGroup: request.bloodGroup,
    city: new RegExp(`^${escapeRegex(request.city)}$`, 'i'),
    isAvailable: true,
    $or: [{ lastDonationDate: null }, { lastDonationDate: { $lte: cooldownCutoff() } }],
  })
    .sort({ createdAt: -1 })
    .limit(20);

  res.json({ count: donors.length, donors });
});

module.exports = { createRequest, listRequests, fulfilRequest, findMatches };
