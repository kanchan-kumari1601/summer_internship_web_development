const { sendJSON } = require('../lib/http-utils');

// Catches anything thrown by a route handler so the server never
// crashes on a bad request — it always responds with JSON instead.
function handleError(err, req, res) {
  console.error(`Unhandled error on ${req.method} ${req.url}:`, err.stack || err.message);

  if (res.headersSent) {
    res.end();
    return;
  }

  sendJSON(res, 500, { error: 'Internal server error' });
}

module.exports = handleError;
