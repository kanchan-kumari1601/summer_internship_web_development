const { sendJSON } = require('../lib/http-utils');
const { ValidationError } = require('../lib/errors');
const Book = require('../models/book');

function parseListQuery(query) {
  const parsed = {
    author: query.author,
    genre: query.genre,
  };

  if (query.inStock !== undefined) {
    if (query.inStock !== 'true' && query.inStock !== 'false') {
      throw new ValidationError([{ field: 'inStock', message: 'query param must be "true" or "false"' }]);
    }
    parsed.inStock = query.inStock === 'true';
  }

  if (query.page !== undefined) {
    const page = Number(query.page);
    if (!Number.isInteger(page) || page < 1) {
      throw new ValidationError([{ field: 'page', message: 'must be a positive integer' }]);
    }
    parsed.page = page;
  }

  if (query.limit !== undefined) {
    const limit = Number(query.limit);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw new ValidationError([{ field: 'limit', message: 'must be an integer between 1 and 100' }]);
    }
    parsed.limit = limit;
  }

  return parsed;
}

function parseId(params) {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id < 1) {
    throw new ValidationError([{ field: 'id', message: 'must be a positive integer' }]);
  }
  return id;
}

function register(router) {
  router.get('/api/books', (req, res, params, query) => {
    const { items, total, page, limit } = Book.list(parseListQuery(query));
    sendJSON(res, 200, {
      data: items,
      meta: { total, page, limit, returned: items.length },
    });
  });

  router.get('/api/books/:id', (req, res, params) => {
    const book = Book.getById(parseId(params));
    sendJSON(res, 200, { data: book });
  });

  router.post('/api/books', (req, res) => {
    const book = Book.create(req.body);
    sendJSON(res, 201, { data: book });
  });

  router.put('/api/books/:id', (req, res, params) => {
    const book = Book.replace(parseId(params), req.body);
    sendJSON(res, 200, { data: book });
  });

  router.patch('/api/books/:id', (req, res, params) => {
    const book = Book.patch(parseId(params), req.body);
    sendJSON(res, 200, { data: book });
  });

  router.delete('/api/books/:id', (req, res, params) => {
    const removed = Book.remove(parseId(params));
    sendJSON(res, 200, { data: removed });
  });
}

module.exports = { register };
