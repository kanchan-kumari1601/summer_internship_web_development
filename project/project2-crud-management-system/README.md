# Project 2: CRUD Management System

A full-stack task management system: **Node.js + Express + SQLite** backend with JWT-based **user authentication**, paired with a vanilla **HTML/CSS/JS frontend** ("Task Ledger") that talks to it entirely over REST.

## Features

- **User authentication** — register, login, and session persistence via signed tokens (JWT-compatible, HS256)
- **Password security** — passwords are never stored in plain text; hashed with `scrypt` + a random per-user salt
- **Full CRUD** on tasks — create, read, update, delete, all scoped to the logged-in user
- **Frontend + backend integration** — a real dashboard UI (search, filters, stats, modal editor) driven entirely by the REST API, no server-rendered templates
- **REST API** with consistent JSON responses, validation, and proper HTTP status codes
- **Per-user data isolation** — one user can never see or modify another user's tasks (verified — see Testing notes below)
- **Role support** — an `admin` role can optionally view all users' tasks via `?all=true`

> Uses Node's built-in `node:sqlite` and `node:crypto` — **no external database driver, no bcrypt, no jsonwebtoken package required.** Only `express`, `cors`, and `dotenv` need installing. Requires **Node.js 22.5+**.

## Project Structure

```
project2-crud-management-system/
├── config/
│   ├── database.js       # DB connection + schema (users, tasks)
│   └── seed.js             # Demo user + sample tasks
├── models/
│   ├── userModel.js         # User queries (never exposes password hash/salt)
│   └── taskModel.js         # Task CRUD, scoped per user
├── routes/
│   ├── auth.js               # POST /register, /login, GET /me
│   └── tasks.js               # Full task CRUD (protected)
├── middleware/
│   └── auth.js                 # requireAuth / requireAdmin
├── utils/
│   └── auth.js                  # scrypt password hashing + JWT-style signing/verification
├── public/                        # Frontend (served as static files)
│   ├── index.html                  # Login / register
│   ├── dashboard.html               # Task ledger UI
│   ├── css/style.css
│   └── js/ (api.js, auth.js, dashboard.js)
├── server.js
├── package.json
└── .env.example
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
   Set `JWT_SECRET` to a long random string for anything beyond local testing — the default is fine for trying things out, but don't ship it.

3. **(Optional) Seed a demo account + sample tasks**

   ```bash
   npm run seed
   ```
   Creates a demo login: **demo@example.com / demo1234**, with 5 sample tasks.

4. **Run the server**

   ```bash
   npm start
   ```

5. **Open the app**

   Visit `http://localhost:3000` in your browser. You'll land on the login page — sign in with the demo account above, or register a new one.

## How authentication works

1. `POST /api/auth/register` or `/api/auth/login` returns a signed token plus the user's public profile.
2. The frontend stores the token in `localStorage` and attaches it as `Authorization: Bearer <token>` on every subsequent request.
3. `middleware/auth.js` verifies the token's signature and expiry on every protected route, then loads the corresponding user and attaches it as `req.user`.
4. All task queries are filtered by `req.user.id` at the database layer — there's no way for one user's request to touch another user's rows (short of being an admin using `?all=true`).

Tokens expire after 24 hours by default (`TOKEN_TTL_SECONDS` in `.env`). There's no server-side session store — everything needed to verify a token is in its signature, checked with `crypto.timingSafeEqual` to avoid timing attacks.

## API Reference

### Auth

| Method | Endpoint              | Auth required | Description                          |
|--------|------------------------|:--------------:|----------------------------------------|
| POST   | `/api/auth/register`   | No             | Create an account, returns token + user |
| POST   | `/api/auth/login`      | No             | Log in, returns token + user            |
| GET    | `/api/auth/me`         | Yes            | Get the current authenticated user      |

**Register/Login body:** `{ "name": "...", "email": "...", "password": "..." }` (name only on register)

### Tasks (all require `Authorization: Bearer <token>`)

| Method | Endpoint          | Description                                                      |
|--------|-------------------|----------------------------------------------------------------------|
| GET    | `/api/tasks`      | List your tasks (`?status=&priority=&search=&limit=&offset=`)        |
| GET    | `/api/tasks/:id`  | Get a single task (must be yours)                                     |
| POST   | `/api/tasks`      | Create a task                                                          |
| PUT    | `/api/tasks/:id`  | Update a task (partial updates supported)                             |
| DELETE | `/api/tasks/:id`  | Delete a task                                                          |

**Task fields:** `title` (required), `description`, `status` (`pending` / `in_progress` / `completed`), `priority` (`low` / `medium` / `high`), `due_date`

## Example Requests (curl)

**Register**
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Jane Doe","email":"jane@example.com","password":"secret123"}'
```

**Login** (copy the `token` from the response for the next calls)
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"jane@example.com","password":"secret123"}'
```

**Create a task**
```bash
curl -X POST http://localhost:3000/api/tasks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{"title":"Ship the release notes","priority":"high"}'
```

**List your tasks**
```bash
curl http://localhost:3000/api/tasks -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

**Update / delete** follow the same pattern with `PUT` / `DELETE` on `/api/tasks/:id`.

## Response Format

```json
{ "success": true, "data": { } }
```
Errors:
```json
{ "success": false, "error": "Invalid email or password" }
```
Validation errors:
```json
{ "success": false, "errors": ["title is required and must be a non-empty string"] }
```

## Notes

- The SQLite database file lives at `data/app.db`, created automatically on first run.
- Requires **Node.js 22.5+** for `node:sqlite`. On an older Node, swap `config/database.js` for `better-sqlite3` (`npm install better-sqlite3`) — same query API, so it's a drop-in change.
- The auth layer (`utils/auth.js`) is dependency-free by design (built on `node:crypto`), but is fully JWT-compatible if you'd rather swap in the `jsonwebtoken` package later — the token shape (header.payload.signature, HS256) is standard.
- For production use beyond local testing: set a strong `JWT_SECRET`, serve over HTTPS, and consider moving tokens out of `localStorage` into an httpOnly cookie to reduce XSS exposure.
