const ApiError = require('../utils/ApiError');

// 404 for any URL that no route matched.
function notFound(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// Every error in the app ends up here and leaves as the same JSON shape:
// { "error": { "message": "...", "details": { field: "message" } } }
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Errors we threw on purpose (ApiError).
  if (err instanceof ApiError) {
    return res.status(err.status).json({ error: { message: err.message, details: err.details } });
  }

  // Mongoose validation failed (required field missing, wrong format, ...).
  if (err.name === 'ValidationError') {
    const details = {};
    for (const [field, problem] of Object.entries(err.errors)) details[field] = problem.message;
    return res.status(400).json({ error: { message: 'Validation failed', details } });
  }

  // Bad value for a field's type, e.g. a malformed id.
  if (err.name === 'CastError') {
    return res.status(400).json({ error: { message: `Invalid value for "${err.path}"` } });
  }

  // MongoDB duplicate key (unique index), e.g. same phone registered twice.
  if (err.code === 11000) {
    // Real MongoDB fills keyPattern; as a fallback read the index name from the message
    // (e.g. "... index: phone_1 dup key ..." -> "phone").
    const fromMessage = /index: (\w+?)_\d/.exec(err.message || '');
    const field =
      Object.keys(err.keyPattern || err.keyValue || {})[0] || (fromMessage && fromMessage[1]) || 'value';
    return res
      .status(409)
      .json({ error: { message: `A record with this ${field} already exists` } });
  }

  // Request body was not valid JSON.
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { message: 'Request body is not valid JSON' } });
  }

  // Anything else is a bug on our side: log it, but do not leak internals.
  if (process.env.NODE_ENV !== 'test') console.error(err);
  return res.status(500).json({ error: { message: 'Something went wrong on the server' } });
}

module.exports = { notFound, errorHandler };
