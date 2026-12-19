// Express 4 does not catch errors thrown inside async route handlers.
// This wrapper forwards any rejected promise to next(), i.e. to our error handler.
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
