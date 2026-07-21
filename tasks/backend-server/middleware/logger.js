// Logs every incoming request with method, path, status, and duration.
function logger(req, res, next) {
  const start = Date.now();
  const { method, url } = req;

  // Hook into res.end so we can log after the response is actually sent
  const originalEnd = res.end;
  res.end = function (...args) {
    const duration = Date.now() - start;
    console.log(`${new Date().toISOString()} ${method} ${url} -> ${res.statusCode} (${duration}ms)`);
    originalEnd.apply(res, args);
  };

  next();
}

module.exports = logger;
