function sendJSON(res, statusCode, payload) {
  const body = JSON.stringify(payload, null, 2);
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(body);
}

// Wraps an async route handler so thrown errors/rejections reach
// the central error handler instead of crashing the process.
function asyncRoute(fn) {
  return async (req, res, params, query) => {
    try {
      await fn(req, res, params, query);
    } catch (err) {
      req._routeError = err;
      throw err;
    }
  };
}

module.exports = { sendJSON, asyncRoute };
