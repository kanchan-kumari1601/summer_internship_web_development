// Custom error types so route handlers can just `throw` and the central
// error handler knows exactly what HTTP status and shape to respond with.

class ApiError extends Error {
  constructor(statusCode, message, details = null) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

class ValidationError extends ApiError {
  constructor(details) {
    super(400, 'Validation failed', details);
    this.name = 'ValidationError';
  }
}

class NotFoundError extends ApiError {
  constructor(resource, id) {
    super(404, `${resource} with id ${id} not found`);
    this.name = 'NotFoundError';
  }
}

module.exports = { ApiError, ValidationError, NotFoundError };
