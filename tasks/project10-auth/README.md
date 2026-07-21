# Project 10: Authentication, Deployment & Best Practices

A full-stack demo covering:
- **User authentication** — register/login with hashed passwords, JWT access tokens, and rotating refresh tokens
- **Secure APIs** — helmet, CORS allow-list, rate limiting, input validation, role-based access control
- **Live deployment** — instructions to deploy the backend (Render/Railway) and frontend (Netlify/Vercel/GitHub Pages)

## Project structure

```
project10-auth/
├── backend/
│   ├── controllers/authController.js   # register, login, refresh, logout, me
│   ├── middleware/auth.js              # JWT verification + role guard
│   ├── middleware/validate.js          # express-validator error handler
│   ├── db/database.js                  # SQLite connection + schema
│   ├── db/userModel.js                 # user + refresh token queries
│   ├── routes/authRoutes.js
│   ├── routes/userRoutes.js
│   ├── utils/tokens.js                 # JWT + refresh token helpers
│   ├── server.js                       # app entrypoint
│   ├── package.json
│   └── .env.example
└── frontend/
    ├── index.html
    ├── css/style.css
    └── js/api.js, app.js
```

## How authentication works

1. **Register/Login** — password hashed with `bcrypt` (12 salt rounds). On success the API returns a short-lived **access token** (JWT, 15 min default) and a long-lived opaque **refresh token** (7 days default, stored server-side in SQLite so it can be revoked).
2. **Protected requests** — the frontend sends `Authorization: Bearer <accessToken>`. The `requireAuth` middleware verifies the JWT signature and expiry.
3. **Silent refresh** — when an access token expires, the frontend calls `/api/auth/refresh` with the refresh token to get a new pair (refresh tokens rotate: the old one is deleted, a new one issued).
4. **Logout** — deletes the refresh token server-side so it can no longer be used, then the frontend clears local storage.

## Security measures included

| Concern | Mitigation |
|---|---|
| Password storage | `bcryptjs` with 12 salt rounds, never store plaintext |
| Brute force / credential stuffing | `express-rate-limit` — strict limiter on `/auth/*`, general limiter on all routes |
| XSS-adjacent header hardening | `helmet()` sets CSP-friendly security headers |
| Cross-origin abuse | `cors` with an explicit allow-list from `CORS_ORIGIN` env var |
| Injection | Parameterized SQL via `better-sqlite3` prepared statements (no string concatenation) |
| Bad input | `express-validator` rules on every write endpoint |
| Token theft impact | Short-lived access tokens; refresh tokens are revocable and rotate on use |
| Info leakage | Generic "invalid email or password" message (doesn't reveal which field was wrong); stack traces hidden in production |
| Oversized payloads | `express.json({ limit: '10kb' })` |
| Secrets | All secrets loaded from `.env`, never committed (see `.gitignore`) |

**Before going to production**, generate strong random secrets:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```
Run it twice — once for `JWT_SECRET`, once for `JWT_REFRESH_SECRET`.

## Running locally

### Backend
```bash
cd backend
npm install
cp .env.example .env      # then edit .env with your own secrets
npm run dev                # nodemon, http://localhost:5000
```

### Frontend
Just open `frontend/index.html` in a browser, or serve it:
```bash
cd frontend
npx serve .                # or use the VS Code "Live Server" extension
```
Make sure `CORS_ORIGIN` in `backend/.env` includes whatever origin/port you serve the frontend from.

## API reference

| Method | Route | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | — | `{ name, email, password }` → creates user, returns tokens |
| POST | `/api/auth/login` | — | `{ email, password }` → returns tokens |
| POST | `/api/auth/refresh` | — | `{ refreshToken }` → returns a new token pair |
| POST | `/api/auth/logout` | — | `{ refreshToken }` → revokes the refresh token |
| GET | `/api/auth/me` | Bearer | returns the current user |
| GET | `/api/users/profile` | Bearer | returns the current user's profile |
| PATCH | `/api/users/profile` | Bearer | `{ name }` → updates profile |
| GET | `/api/users` | Bearer (admin) | lists all users |
| GET | `/api/health` | — | health check |

## Deploying live

### Option A — Backend on Render

1. Push this project to a GitHub repo.
2. Go to [render.com](https://render.com) → **New → Web Service** → connect your repo.
3. Set **Root Directory** to `backend`.
4. Build command: `npm install`  Start command: `npm start`
5. Add environment variables from `.env.example` under **Environment** (use freshly generated secrets, and set `CORS_ORIGIN` to your deployed frontend URL, `NODE_ENV=production`).
6. Deploy. Render gives you a URL like `https://your-api.onrender.com`.

> Note: `better-sqlite3` writes to a local file, which works on Render's persistent disk for small projects, but the free tier's filesystem is ephemeral on redeploys. For a production app with real users, swap in a managed Postgres/MySQL database (e.g. Render Postgres, PlanetScale, Supabase) — the `db/` folder is small and isolated specifically so this swap is easy.

### Option B — Backend on Railway

1. [railway.app](https://railway.app) → **New Project → Deploy from GitHub repo**.
2. Set root directory to `backend`, same env vars as above.
3. Railway auto-detects Node and runs `npm start`.

### Frontend on Netlify / Vercel / GitHub Pages

1. In `frontend/js/api.js`, set `API_BASE` to your live backend URL, e.g.:
   ```js
   const API_BASE = 'https://your-api.onrender.com/api';
   ```
   (Or set `window.API_BASE` in a small inline `<script>` in `index.html` before loading `api.js`, so you don't hardcode it.)
2. **Netlify**: drag-and-drop the `frontend` folder onto [app.netlify.com/drop](https://app.netlify.com/drop), or connect the repo with **Publish directory: frontend**.
3. **Vercel**: `vercel --cwd frontend` or import the repo and set the root directory to `frontend`.
4. **GitHub Pages**: push `frontend` contents to a `gh-pages` branch, or use repo Settings → Pages → set source folder.
5. Update `CORS_ORIGIN` on the backend to include this new live frontend URL, then redeploy the backend.

## Best practices checklist (for the write-up / grading)

- [x] Passwords hashed, never stored or logged in plaintext
- [x] Access + refresh token pattern with revocation
- [x] Environment-based secrets, `.env` excluded from git
- [x] Input validation on every mutating endpoint
- [x] Rate limiting on auth endpoints
- [x] Centralized error handling that hides internals in production
- [x] Role-based authorization example (`admin` route)
- [x] CORS restricted to known origins
- [x] Deployment steps documented for both backend and frontend
