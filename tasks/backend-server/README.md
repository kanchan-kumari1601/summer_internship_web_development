# Fathom & Field Backend

A Node.js backend server built for **Project 7: Backend Server Development**.
Pure Node.js core (`http`, `url`) — **no dependencies to install**, no `npm install` needed.

## Run it

```bash
node server.js
```

You should see:
```
Fathom & Field backend listening on http://localhost:3000
```

Or with the npm script:
```bash
npm start
```

Requires Node 18+ (uses the built-in `URL` class and optional chaining).

## What it demonstrates

**Creating a Node.js server** — `server.js` builds the server directly on `http.createServer`,
no framework, so the request/response lifecycle is fully visible.

**Handling multiple routes** — a small custom `Router` (`lib/router.js`) supports static
segments and `:params` (e.g. `/api/tasks/:id`), with two resources:
- `tasks` — a checklist API (`routes/tasks.js`)
- `products` — a catalog API (`routes/products.js`)

**Processing client requests**
- Query string parsing (`?done=true&priority=high`, `?search=tent&sort=price-desc`)
- JSON body parsing with a size cap and malformed-JSON handling (`middleware/bodyParser.js`)
- Route param extraction (`/api/tasks/:id`)
- Input validation on every write endpoint, with 400 responses that explain what's wrong
- A request logger middleware that timestamps every request and its response status
- A central error handler so a thrown error becomes a clean 500 response instead of
  crashing the process
- Proper status codes throughout: 200, 201, 400, 404, 405 (wrong method on a real path,
  with an `Allow` header), 413 (body too large), 500

## API reference

| Method | Path              | Description                                  |
|--------|-------------------|-----------------------------------------------|
| GET    | `/`               | API info and endpoint list                    |
| GET    | `/api/health`     | Health check                                  |
| GET    | `/api/tasks`      | List tasks — filter with `?done=` `?priority=`|
| GET    | `/api/tasks/:id`  | Get one task                                  |
| POST   | `/api/tasks`      | Create a task — body: `{ text, priority }`    |
| PATCH  | `/api/tasks/:id`  | Update a task (partial)                       |
| DELETE | `/api/tasks/:id`  | Delete a task                                 |
| GET    | `/api/products`   | List products — `?search=` `?category=` `?sort=price-asc\|price-desc` |
| GET    | `/api/products/:id` | Get one product                             |
| POST   | `/api/products`   | Create a product — body: `{ name, category, price }` |

## Try it

```bash
curl http://localhost:3000/api/tasks
curl -X POST http://localhost:3000/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"text":"Pack extra socks","priority":"low"}'
curl "http://localhost:3000/api/products?category=Apparel&sort=price-desc"
```

## Project structure
```
backend-server/
├── server.js              # entry point: HTTP server + middleware chain + dispatch
├── lib/
│   ├── router.js           # dependency-free route matcher (supports :params)
│   └── http-utils.js       # sendJSON helper
├── middleware/
│   ├── logger.js            # request logging
│   ├── bodyParser.js        # JSON body parsing + size limit
│   └── errorHandler.js      # central error -> JSON response
├── routes/
│   ├── tasks.js              # checklist CRUD endpoints
│   └── products.js           # catalog endpoints
├── data/
│   └── store.js               # in-memory data (resets on restart)
└── package.json
```

Data is in-memory only — restarting the server resets it back to the seed data in
`data/store.js`. Swap that module out for a real database when you're ready to persist data.
