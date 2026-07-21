# Project 9: Database-Driven Backend

A REST API backend built with **Node.js**, **Express**, and **SQLite** demonstrating full CRUD (Create, Read, Update, Delete) operations for storing and retrieving data.

> Uses Node's built-in `node:sqlite` module — no native database driver to compile or install. Requires **Node.js 22.5+**. It's still marked experimental by Node, so you'll see a one-line `ExperimentalWarning` in the console; it's harmless.

## Features

- Full CRUD REST API for two resources: `items` and `users`
- Persistent storage using SQLite (file-based, zero-config database)
- Input validation with clear error messages
- Filtering, search, and pagination on list endpoints
- Clean layered architecture: routes → models → database
- Sample data seed script
- CORS enabled, JSON request/response bodies

## Project Structure

```
project9-database-backend/
├── config/
│   ├── database.js      # DB connection + schema setup
│   └── seed.js           # Sample data seeder
├── models/
│   ├── itemModel.js       # Item data-access layer (CRUD)
│   └── userModel.js       # User data-access layer (CRUD)
├── routes/
│   ├── items.js           # Item REST endpoints
│   └── users.js           # User REST endpoints
├── server.js               # Express app entry point
├── package.json
├── .env.example
└── README.md
```

## Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **(Optional) Configure environment**

   ```bash
   cp .env.example .env
   ```

3. **(Optional) Seed sample data**

   ```bash
   npm run seed
   ```

4. **Run the server**

   ```bash
   npm start
   ```

   Or with auto-restart during development:

   ```bash
   npm run dev
   ```

The server starts at `http://localhost:3000`. The database file is created automatically at `data/app.db` on first run — no external database installation required.

## API Reference

### Items

| Method | Endpoint          | Description                                         |
|--------|-------------------|------------------------------------------------------|
| GET    | `/api/items`      | List items (`?category=&search=&limit=&offset=`)    |
| GET    | `/api/items/:id`  | Get a single item                                    |
| POST   | `/api/items`      | Create a new item                                    |
| PUT    | `/api/items/:id`  | Update an item (partial updates supported)           |
| DELETE | `/api/items/:id`  | Delete an item                                       |

**Item fields:** `name` (required), `description`, `category`, `price`, `quantity`

### Users

| Method | Endpoint          | Description                                |
|--------|-------------------|----------------------------------------------|
| GET    | `/api/users`      | List users (`?limit=&offset=`)               |
| GET    | `/api/users/:id`  | Get a single user                            |
| POST   | `/api/users`      | Create a new user                            |
| PUT    | `/api/users/:id`  | Update a user                                |
| DELETE | `/api/users/:id`  | Delete a user                                |

**User fields:** `name` (required), `email` (required, unique)

### Health Check

`GET /api/health` → `{ "success": true, "status": "ok", "timestamp": "..." }`

## Example Requests (curl)

**Create an item**
```bash
curl -X POST http://localhost:3000/api/items \
  -H "Content-Type: application/json" \
  -d '{"name":"Laptop Stand","description":"Aluminum adjustable stand","category":"Electronics","price":29.99,"quantity":50}'
```

**List items (with search & pagination)**
```bash
curl "http://localhost:3000/api/items?search=stand&limit=10&offset=0"
```

**Get a single item**
```bash
curl http://localhost:3000/api/items/1
```

**Update an item**
```bash
curl -X PUT http://localhost:3000/api/items/1 \
  -H "Content-Type: application/json" \
  -d '{"quantity":45}'
```

**Delete an item**
```bash
curl -X DELETE http://localhost:3000/api/items/1
```

**Create a user**
```bash
curl -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -d '{"name":"Jane Doe","email":"jane@example.com"}'
```

## Response Format

All responses follow a consistent shape:

```json
{ "success": true, "data": { } }
```

Errors:

```json
{ "success": false, "error": "Item not found" }
```

Validation errors:

```json
{ "success": false, "errors": ["name is required and must be a non-empty string"] }
```

## Tech Stack

- **Express** — HTTP server and routing
- **node:sqlite** (`DatabaseSync`) — Node's built-in, synchronous SQLite driver; ships with Node itself, so there's nothing native to compile or install
- **cors** — cross-origin request support
- **dotenv** — environment variable management

## Notes

- The SQLite database file lives at `data/app.db` and is created automatically — nothing to install or configure.
- Requires **Node.js 22.5 or newer** (that's when `node:sqlite` landed). Check your version with `node -v`; if you're on an older Node, either upgrade or swap `config/database.js` to use `better-sqlite3` instead (`npm install better-sqlite3`, same query API).
- Swap in PostgreSQL/MySQL later by replacing `config/database.js` and adjusting the SQL in the models — the routes layer stays unchanged since it only talks to the model functions.
