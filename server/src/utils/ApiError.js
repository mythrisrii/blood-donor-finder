// An error we throw on purpose. The central error handler turns it into a
// clean JSON response with the right HTTP status code.
class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

module.exports = ApiError;
