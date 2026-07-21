const http = require('http');
const { URL } = require('url');

const Router = require('./lib/router');
const logger = require('./middleware/logger');
const bodyParser = require('./middleware/bodyParser');
const handleError = require('./middleware/errorHandler');
const { sendJSON } = require('./lib/http-utils');

const taskRoutes = require('./routes/tasks');
const productRoutes = require('./routes/products');

const PORT = process.env.PORT || 3000;

const router = new Router();

// ---- built-in routes ----
router.get('/', (req, res) => {
  sendJSON(res, 200, {
    name: 'Fathom & Field Backend',
    status: 'running',
    endpoints: [
      'GET    /api/health',
      'GET    /api/tasks',
      'GET    /api/tasks/:id',
      'POST   /api/tasks',
      'PATCH  /api/tasks/:id',
      'DELETE /api/tasks/:id',
      'GET    /api/products',
      'GET    /api/products/:id',
      'POST   /api/products',
    ],
  });
});

router.get('/api/health', (req, res) => {
  sendJSON(res, 200, { status: 'ok', uptimeSeconds: Math.round(process.uptime()) });
});

// ---- feature routes ----
taskRoutes.register(router);
productRoutes.register(router);

// ---- the server itself ----
const server = http.createServer((req, res) => {
  // Middleware chain: logger -> body parser -> route dispatch
  logger(req, res, () => {
    bodyParser(req, res, () => {
      dispatch(req, res);
    });
  });
});

function dispatch(req, res) {
  const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = parsedUrl.pathname;
  const query = Object.fromEntries(parsedUrl.searchParams.entries());

  const match = router.match(req.method, pathname);

  try {
    if (match) {
      match.handler(req, res, match.params, query);
      return;
    }

    if (router.pathExists(pathname)) {
      const allowed = router.allowedMethods(pathname);
      res.setHeader('Allow', allowed.join(', '));
      sendJSON(res, 405, { error: `Method ${req.method} not allowed on ${pathname}`, allowed });
      return;
    }

    sendJSON(res, 404, { error: `No route for ${req.method} ${pathname}` });
  } catch (err) {
    handleError(err, req, res);
  }
}

server.listen(PORT, () => {
  console.log(`Fathom & Field backend listening on http://localhost:${PORT}`);
  console.log(`Try: curl http://localhost:${PORT}/api/tasks`);
});

module.exports = server;
