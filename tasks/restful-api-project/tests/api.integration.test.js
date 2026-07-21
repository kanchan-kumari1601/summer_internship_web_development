const test = require('node:test');
const assert = require('node:assert/strict');

const { createApp } = require('../app');

process.env.SILENT_LOGS = '1'; // keep test output clean

let server;
let baseUrl;

test.before(async () => {
  server = createApp();
  await new Promise((resolve) => server.listen(0, resolve)); // port 0 = OS picks a free port
  baseUrl = `http://localhost:${server.address().port}`;
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

async function api(path, options = {}) {
  const res = await fetch(baseUrl + path, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
  });
  let body = null;
  const text = await res.text();
  if (text) body = JSON.parse(text);
  return { status: res.status, body, headers: res.headers };
}

test('GET / returns API info', async () => {
  const { status, body } = await api('/');
  assert.equal(status, 200);
  assert.equal(body.name, 'Library RESTful API');
});

test('GET /api/health reports ok', async () => {
  const { status, body } = await api('/api/health');
  assert.equal(status, 200);
  assert.equal(body.status, 'ok');
});

test('GET /api/books returns the seeded list', async () => {
  const { status, body } = await api('/api/books');
  assert.equal(status, 200);
  assert.equal(body.meta.total, 3);
  assert.equal(body.data.length, 3);
});

test('GET /api/books?author=tolkien filters case-insensitively', async () => {
  const { status, body } = await api('/api/books?author=tolkien');
  assert.equal(status, 200);
  assert.equal(body.data.length, 1);
  assert.equal(body.data[0].author, 'J.R.R. Tolkien');
});

test('GET /api/books?inStock=notaboolean returns 400', async () => {
  const { status, body } = await api('/api/books?inStock=maybe');
  assert.equal(status, 400);
  assert.equal(body.error.details[0].field, 'inStock');
});

test('GET /api/books/:id returns a single book', async () => {
  const { status, body } = await api('/api/books/1');
  assert.equal(status, 200);
  assert.equal(body.data.title, 'Dune');
});

test('GET /api/books/:id returns 404 for a missing book', async () => {
  const { status, body } = await api('/api/books/9999');
  assert.equal(status, 404);
  assert.match(body.error.message, /not found/);
});

test('GET /api/books/abc (non-numeric id) returns 400', async () => {
  const { status } = await api('/api/books/abc');
  assert.equal(status, 400);
});

test('POST /api/books creates a book and returns 201', async () => {
  const { status, body } = await api('/api/books', {
    method: 'POST',
    body: JSON.stringify({ title: 'Foundation', author: 'Isaac Asimov', year: 1951 }),
  });
  assert.equal(status, 201);
  assert.equal(body.data.title, 'Foundation');
  assert.equal(body.data.inStock, true); // default applied

  // confirm it's really persisted
  const follow = await api(`/api/books/${body.data.id}`);
  assert.equal(follow.status, 200);
});

test('POST /api/books with missing fields returns 400 with field-level details', async () => {
  const { status, body } = await api('/api/books', {
    method: 'POST',
    body: JSON.stringify({ title: 'Incomplete' }),
  });
  assert.equal(status, 400);
  const fields = body.error.details.map(d => d.field);
  assert.ok(fields.includes('author'));
  assert.ok(fields.includes('year'));
});

test('POST /api/books with malformed JSON returns 400', async () => {
  const res = await fetch(baseUrl + '/api/books', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{not valid json',
  });
  assert.equal(res.status, 400);
});

test('PUT /api/books/:id fully replaces a book', async () => {
  const { status, body } = await api('/api/books/2', {
    method: 'PUT',
    body: JSON.stringify({ title: 'The Hobbit (Illustrated)', author: 'J.R.R. Tolkien', year: 1937 }),
  });
  assert.equal(status, 200);
  assert.equal(body.data.title, 'The Hobbit (Illustrated)');
  assert.equal(body.data.genre, null); // omitted field resets to default on PUT
});

test('PATCH /api/books/:id partially updates a book', async () => {
  const { status, body } = await api('/api/books/1', {
    method: 'PATCH',
    body: JSON.stringify({ inStock: false }),
  });
  assert.equal(status, 200);
  assert.equal(body.data.inStock, false);
  assert.equal(body.data.title, 'Dune'); // untouched fields remain
});

test('DELETE /api/books/:id removes the book', async () => {
  const del = await api('/api/books/3', { method: 'DELETE' });
  assert.equal(del.status, 200);
  assert.equal(del.body.data.id, 3);

  const after = await api('/api/books/3');
  assert.equal(after.status, 404);
});

test('DELETE on a GET-only route returns 405 with an Allow header', async () => {
  const { status, body, headers } = await api('/api/health', { method: 'DELETE' });
  assert.equal(status, 405);
  assert.ok(headers.get('allow').includes('GET'));
  assert.ok(Array.isArray(body.error.allowed));
});

test('unknown path returns 404', async () => {
  const { status } = await api('/api/not-a-real-endpoint');
  assert.equal(status, 404);
});
