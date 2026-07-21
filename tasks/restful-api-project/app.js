const http = require('http');
const { URL } = require('url');

const Router = require('./lib/router');
const logger = require('./middleware/logger');
const bodyParser = require('./middleware/bodyParser');
const handleError = require('./middleware/errorHandler');
const { sendJSON } = require('./lib/http-utils');

const bookRoutes = require('./routes/books');

function createApp() {
  const router = new Router();

  router.get('/', (req, res) => {
    sendJSON(res, 200, {
      name: 'Library RESTful API',
      status: 'running',
      endpoints: [
        'GET    /api/books',
        'GET    /api/books/:id',
        'POST   /api/books',
        'PUT    /api/books/:id',
        'PATCH  /api/books/:id',
        'DELETE /api/books/:id',
      ],
    });
  });

  router.get('/api/health', (req, res) => {
    sendJSON(res, 200, { status: 'ok', uptimeSeconds: Math.round(process.uptime()) });
  });

  bookRoutes.register(router);

  function dispatch(req, res) {
    const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = parsedUrl.pathname;
    const query = Object.fromEntries(parsedUrl.searchParams.entries());

    try {
      const match = router.match(req.method, pathname);

      if (match) {
        match.handler(req, res, match.params, query);
        return;
      }

      if (router.pathExists(pathname)) {
        const allowed = router.allowedMethods(pathname);
        res.setHeader('Allow', allowed.join(', '));
        sendJSON(res, 405, { error: { message: `Method ${req.method} not allowed on ${pathname}`, allowed } });
        return;
      }

      sendJSON(res, 404, { error: { message: `No route for ${req.method} ${pathname}` } });
    } catch (err) {
      handleError(err, req, res);
    }
  }

  const server = http.createServer((req, res) => {
    logger(req, res, () => {
      bodyParser(req, res, () => {
        dispatch(req, res);
      });
    });
  });

  return server;
}

module.exports = { createApp };
