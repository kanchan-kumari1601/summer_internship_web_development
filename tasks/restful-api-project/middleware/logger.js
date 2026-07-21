function logger(req, res, next) {
  const start = Date.now();
  const { method, url } = req;

  const originalEnd = res.end;
  res.end = function (...args) {
    const duration = Date.now() - start;
    if (!process.env.SILENT_LOGS) {
      console.log(`${new Date().toISOString()} ${method} ${url} -> ${res.statusCode} (${duration}ms)`);
    }
    originalEnd.apply(res, args);
  };

  next();
}

module.exports = logger;
