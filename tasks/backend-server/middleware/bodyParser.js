// Reads the raw request stream, applies a size cap, and parses JSON bodies.
// Populates req.body (object, or {} if there was nothing to parse).

const MAX_BODY_BYTES = 1024 * 1024; // 1MB safety cap

function bodyParser(req, res, next) {
  const methodsWithBody = ['POST', 'PUT', 'PATCH'];
  if (!methodsWithBody.includes(req.method)) {
    req.body = {};
    return next();
  }

  let size = 0;
  const chunks = [];
  let aborted = false;

  req.on('data', (chunk) => {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      aborted = true;
      res.statusCode = 413;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Payload too large' }));
      req.destroy();
      return;
    }
    chunks.push(chunk);
  });

  req.on('end', () => {
    if (aborted) return;

    const raw = Buffer.concat(chunks).toString('utf8').trim();
    if (!raw) {
      req.body = {};
      return next();
    }

    try {
      req.body = JSON.parse(raw);
      next();
    } catch (err) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Malformed JSON in request body' }));
    }
  });

  req.on('error', (err) => {
    if (aborted) return;
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Error reading request body' }));
  });
}

module.exports = bodyParser;
