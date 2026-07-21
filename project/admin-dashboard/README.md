# Admin Dashboard Application

A full admin dashboard with **role-based access control**, **data visualization**,
and a **secure backend API** — built with plain Node.js (zero external
dependencies required) and a vanilla JS + Chart.js frontend.

## Features

- **Authentication**: custom JWT-style tokens (HMAC-SHA256 signed, 1-hour expiry),
  passwords hashed with `scrypt` + per-user salt.
- **Role-Based Access Control (RBAC)**: three roles — `admin`, `manager`, `user` —
  each with a different scope of visible data and permissions, enforced on the
  **backend** via middleware (not just hidden in the UI).
- **Data visualization**: revenue trend line chart and department breakdown bar
  chart (Chart.js), plus summary KPI cards — all scoped to what the logged-in
  role is allowed to see.
- **Secure backend APIs**:
  - Rate limiting on login (5 attempts / 15 min per IP+username)
  - Timing-safe token & password comparisons
  - Input validation on every write endpoint
  - Security headers (`X-Content-Type-Options`, `X-Frame-Options`, etc.)
  - Audit/activity log of admin actions
  - No user can delete their own account; no plaintext passwords stored or returned

## Roles & what they can see

| Role      | Overview | Departments | Team (read-only) | User management | Activity log |
|-----------|:--------:|:-----------:|:-----------------:|:----------------:|:------------:|
| admin     | ✅ org-wide | ✅ all depts | ✅ everyone | ✅ full CRUD | ✅ |
| manager   | ✅ own dept | ✅ own dept | ✅ own dept | ❌ | ❌ |
| user      | ✅ own dept (aggregated) | ❌ | ❌ | ❌ | ❌ |

## Getting Started

Requires Node.js 14+ (no `npm install` needed — the backend uses only built-in
Node modules; the frontend loads Chart.js from a CDN).

```bash
node server.js
```

Then open **http://localhost:3000** in your browser.

### Demo accounts

| Username | Password     | Role    | Department  |
|----------|--------------|---------|-------------|
| admin    | Admin@123    | admin   | Management  |
| jsmith   | Manager@123  | manager | Sales       |
| pgomez   | Manager@123  | manager | Engineering |
| user1    | User@123     | user    | Sales       |
| user2    | User@123     | user    | Engineering |

## Project structure

```
admin-dashboard/
├── server.js              # Backend: auth, RBAC, REST API, static file server
├── public/
│   ├── index.html          # Login page
│   ├── dashboard.html      # Dashboard shell (role-aware nav)
│   ├── css/style.css
│   └── js/
│       ├── api.js          # Fetch wrapper (attaches bearer token)
│       ├── login.js
│       └── dashboard.js    # View switching, charts, user CRUD
└── README.md
```

## API Reference

All endpoints except `/api/auth/login` require `Authorization: Bearer <token>`.

| Method | Endpoint                          | Roles allowed        | Description |
|--------|------------------------------------|-----------------------|--------------|
| POST   | `/api/auth/login`                 | public                | Log in, returns token |
| GET    | `/api/auth/me`                    | any authenticated     | Current user info |
| GET    | `/api/dashboard/summary`          | admin, manager, user  | KPI cards, scoped to role |
| GET    | `/api/dashboard/revenue`          | admin, manager, user  | Chart data, scoped to role |
| GET    | `/api/dashboard/department-breakdown` | admin, manager    | Per-department totals |
| GET    | `/api/team`                       | admin, manager        | Read-only team roster |
| GET    | `/api/users`                      | admin                 | All users |
| POST   | `/api/users`                      | admin                 | Create user |
| PUT    | `/api/users/:id`                  | admin                 | Update user |
| DELETE | `/api/users/:id`                  | admin                 | Delete user |
| GET    | `/api/activity`                   | admin                 | Audit log |

## Production notes

This is a self-contained demo/starter. Before shipping to production:

- Replace the in-memory data store with a real database (Postgres, etc.)
- Set `JWT_SECRET` via a real environment variable / secret manager
- Serve over HTTPS and set `Secure`/`HttpOnly` cookies instead of `localStorage`
  if you want protection against XSS token theft
- Add centralized logging and monitoring for the audit log
- Consider a proper rate-limiting layer (e.g. Redis-backed) for multi-instance deployments
