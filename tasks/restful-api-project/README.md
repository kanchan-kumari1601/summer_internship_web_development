# Library RESTful API

A RESTful CRUD API built for **Project 8: RESTful API Project**.
Pure Node.js core modules — **no dependencies to install**, no `npm install` needed,
including for the tests (uses Node's built-in test runner).

## Run it

```bash
node server.js
```
or
```bash
npm start
```

You should see:
```
Library RESTful API listening on http://localhost:3000
```

If port 3000 is already taken, run on a different one:
```bash
PORT=4000 node server.js          # macOS/Linux
set PORT=4000 && node server.js   # Windows cmd.exe
```

Requires **Node 18+** (built-in `fetch` and `node:test` are used by the test suite;
Node 20+ recommended since `fetch` became fully stable there).

## Run the tests

```bash
npm test
```
or directly:
```bash
node --test
```

This runs two files in `tests/`:
- `book.model.test.js` — **unit tests** for the validation logic and in-memory data
  operations, with no HTTP involved
- `api.integration.test.js` — **integration tests** that start a real instance of the
  server on an OS-assigned free port (so it never collides with anything else running
  locally), hit every endpoint over real HTTP with `fetch`, and shut the server down
  afterward

All 28 tests should pass. Add `--test-reporter=spec` for more readable output:
```bash
node --test --test-reporter=spec
```

## What it demonstrates

**CRUD APIs** — full Create / Read / Update / Delete on a `books` resource:
- `GET /api/books` — list, with filtering (`author`, `genre`, `inStock`) and pagination
  (`page`, `limit`)
- `GET /api/books/:id` — fetch one
- `POST /api/books` — create
- `PUT /api/books/:id` — full replace (omitted fields reset to defaults)
- `PATCH /api/books/:id` — partial update (only the fields you send are changed)
- `DELETE /api/books/:id` — remove

**Validation & error handling**
- `models/book.js` validates every write: required fields on create, type checks,
  string length limits, year range, and rejection of unrecognized fields (catches typos)
- PATCH uses the same validator in "partial" mode — fields are optional but must still
  be valid if present
- Custom error classes (`lib/errors.js`) — `ValidationError` (400, with per-field
  `details`), `NotFoundError` (404) — thrown directly from route/model code
- A central error handler (`middleware/errorHandler.js`) converts any thrown error into
  a consistent JSON shape: `{ "error": { "message": ..., "details": [...] } }`, and turns
  truly unexpected errors into a 500 instead of crashing the process
- Consistent status codes throughout: 200, 201, 400, 404, 405 (with an `Allow` header),
  413 (body too large), 500

**API testing**
- Unit tests isolate the validation/model logic from HTTP entirely
- Integration tests exercise the real server over the real HTTP stack — including error
  paths: missing fields, bad query params, malformed JSON, wrong method, unknown routes
- `Book._resetForTests()` and `test.beforeEach` keep unit tests independent of each other;
  the integration suite runs in its own process against a fresh in-memory store

## Example requests

```bash
curl http://localhost:3000/api/books
curl http://localhost:3000/api/books?author=tolkien
curl http://localhost:3000/api/books?inStock=true&page=1&limit=10

curl -X POST http://localhost:3000/api/books \
  -H "Content-Type: application/json" \
  -d '{"title":"Foundation","author":"Isaac Asimov","year":1951}'

curl -X PATCH http://localhost:3000/api/books/1 \
  -H "Content-Type: application/json" \
  -d '{"inStock": false}'

curl -X DELETE http://localhost:3000/api/books/1
```

### Error response shape
```json
{
  "error": {
    "message": "Validation failed",
    "details": [
      { "field": "author", "message": "is required" },
      { "field": "year", "message": "is required" }
    ]
  }
}
```

## Project structure
```
restful-api-project/
├── server.js                    # entry point — starts the app listening on PORT
├── app.js                       # builds the server (routes + middleware), doesn't listen
├── lib/
│   ├── router.js                  # dependency-free route matcher (supports :params)
│   ├── http-utils.js              # sendJSON helper
│   └── errors.js                  # ApiError / ValidationError / NotFoundError
├── middleware/
│   ├── logger.js                    # request logging
│   ├── bodyParser.js                # JSON body parsing + size limit
│   └── errorHandler.js              # thrown error -> consistent JSON response
├── models/
│   └── book.js                        # validation rules + in-memory CRUD
├── routes/
│   └── books.js                       # CRUD route handlers
├── tests/
│   ├── book.model.test.js             # unit tests (validation, model logic)
│   └── api.integration.test.js        # integration tests (real HTTP, live server)
└── package.json
```

Data is in-memory only — restarting the server resets it back to the three seed books in
`models/book.js`. Swap that module's storage out for a real database when you're ready to
persist data; the validation and route layers won't need to change.
