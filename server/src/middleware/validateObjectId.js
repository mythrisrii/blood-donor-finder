const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');

// Used with router.param('id', validateObjectId): rejects ids that are not
// valid MongoDB ObjectIds before any database call is made.
function validateObjectId(req, res, next, value) {
  if (!mongoose.isValidObjectId(value)) {
    return next(new ApiError(400, `Invalid id: ${value}`));
  }
  return next();
}

module.exports = validateObjectId;
