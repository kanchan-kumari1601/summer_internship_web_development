const { sendJSON } = require('../lib/http-utils');
const { ApiError } = require('../lib/errors');

// Converts any thrown error into a consistent JSON error response.
// Known ApiError subclasses (ValidationError, NotFoundError, ...) keep
// their intended status code and details; anything else becomes a 500
// so an unexpected bug never crashes the process or leaks a stack trace.
function handleError(err, req, res) {
  if (res.headersSent) {
    res.end();
    return;
  }

  if (err instanceof ApiError) {
    sendJSON(res, err.statusCode, {
      error: {
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    });
    return;
  }

  console.error(`Unhandled error on ${req.method} ${req.url}:`, err.stack || err.message);
  sendJSON(res, 500, { error: { message: 'Internal server error' } });
}

module.exports = handleError;
