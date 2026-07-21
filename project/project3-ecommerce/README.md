# Project 3: E-Commerce / Booking Application

A full-stack shop/booking app covering:
- **Product or service listing** — searchable, filterable catalog (works for physical products or bookable service slots)
- **Cart or booking logic** — add/update/remove items, live stock checks, checkout that converts a cart into an order
- **User authentication & orders** — JWT auth (same pattern as Project 10), order history per user
- **Admin panel** — manage the product catalog and view/update all orders

## Project structure

```
project3-ecommerce/
├── backend/
│   ├── controllers/         # authController, productController, cartController, orderController
│   ├── middleware/          # auth.js (JWT + role guard), validate.js
│   ├── db/
│   │   ├── database.js      # SQLite connection + schema (users, products, cart_items, orders, order_items)
│   │   ├── userModel.js / productModel.js / cartModel.js / orderModel.js
│   │   └── seed.js          # creates an admin account + sample products
│   ├── routes/               # authRoutes, productRoutes, cartRoutes, orderRoutes
│   ├── utils/tokens.js
│   ├── server.js
│   ├── package.json
│   └── .env.example
└── frontend/
    ├── index.html            # Products / Cart / Orders / Admin / Account tabs
    ├── css/style.css
    └── js/api.js, app.js
```

## Data model

- **products** — name, description, price, image, category, stock (also doubles as "available slots" for bookable services), is_active
- **cart_items** — one row per (user, product), quantity
- **orders** + **order_items** — checkout snapshots product name/price at purchase time, so later catalog edits don't rewrite order history
- **users** — role is `user` or `admin`
- **refresh_tokens** — server-side revocable refresh tokens (same pattern as Project 10)

## How it works

1. **Browse** — `/api/products` is public; supports `?search=` and `?category=` filters.
2. **Cart** — requires login. Adding/updating an item re-checks current stock server-side, not just on the frontend.
3. **Checkout** (`POST /api/orders/checkout`) — re-validates stock at the moment of purchase (protects against overselling if stock changed since items were added to cart), creates the order + order_items in a single DB transaction, decrements stock, and clears the cart.
4. **Orders** — users see their own order history; admins see every order with customer info attached and can change status (`pending → confirmed → completed`, or `cancelled`).
5. **Admin panel** — create/edit/delist/delete products, and update order statuses. Gated by `requireRole('admin')` on the backend, and the Admin nav tab only appears in the UI for admin accounts (but the real enforcement is server-side).

## Security measures (carried over from Project 10)

- Passwords hashed with `bcryptjs` (12 salt rounds)
- Short-lived JWT access tokens + revocable, rotating refresh tokens
- `helmet`, CORS allow-list, rate limiting (stricter on `/auth/*`)
- `express-validator` on all write endpoints
- Parameterized SQL via `better-sqlite3` (no string concatenation)
- Role-based access control (`requireRole('admin')`) on all admin routes
- Generic "invalid email or password" errors (no account enumeration)
- Stack traces hidden in production; payload size capped at 10kb

## Running locally

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env       # then edit .env with your own secrets
npm run seed                # creates an admin account + 6 sample products
npm run dev                  # http://localhost:5000
```

Generate strong secrets for `.env`:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```
(run twice — once for `JWT_SECRET`, once for `JWT_REFRESH_SECRET`)

The seed script prints the admin login it creates, based on `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` in your `.env` (defaults: `admin@example.com` / `ChangeMe123` — **change these** before seeding a real deployment).

### 2. Frontend
```bash
cd frontend
npx serve .                  # or just open index.html directly in a browser
```
Make sure the port you serve on is listed in `CORS_ORIGIN` in `backend/.env`.

### 3. Try it out
- Register a normal account → browse Products → add items to Cart → Checkout → see it in Orders.
- Log in with the seeded admin account → the **Admin** tab appears → add/edit products, delist/delete, and update order statuses.

## API reference

| Method | Route | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | — | create account |
| POST | `/api/auth/login` | — | returns tokens |
| POST | `/api/auth/refresh` | — | rotate tokens |
| POST | `/api/auth/logout` | — | revoke refresh token |
| GET | `/api/auth/me` | Bearer | current user |
| GET | `/api/products` | — | `?search=&category=` catalog listing |
| GET | `/api/products/:id` | — | single product |
| GET | `/api/products/admin/all` | admin | includes delisted products |
| POST | `/api/products` | admin | create product |
| PATCH | `/api/products/:id` | admin | update/delist/relist |
| DELETE | `/api/products/:id` | admin | delete product |
| GET | `/api/cart` | Bearer | current user's cart + total |
| POST | `/api/cart/items` | Bearer | `{ productId, quantity }` add/set item |
| PATCH | `/api/cart/items/:productId` | Bearer | `{ quantity }` update (0 removes it) |
| DELETE | `/api/cart/items/:productId` | Bearer | remove one item |
| DELETE | `/api/cart` | Bearer | clear cart |
| POST | `/api/orders/checkout` | Bearer | convert cart → order |
| GET | `/api/orders` | Bearer | current user's orders |
| GET | `/api/orders/:id` | Bearer | single order (owner or admin) |
| GET | `/api/orders/admin/all` | admin | every order, with customer info |
| PATCH | `/api/orders/:id/status` | admin | update order status |
| GET | `/api/health` | — | health check |

## Deploying live

### Backend — Render or Railway
1. Push to GitHub, connect the repo, set **Root Directory** to `backend`.
2. Build command: `npm install`  Start command: `npm start`
3. Add every variable from `.env.example` (fresh secrets, `NODE_ENV=production`, `CORS_ORIGIN` set to your live frontend URL).
4. After first deploy, run the seed script once (Render/Railway shell, or a one-off job) so you have an admin account and sample products: `npm run seed`.

> `better-sqlite3` writes to a local file. That's fine for a course project, but Render's free-tier disk is ephemeral across redeploys — for a real production deployment, add a persistent disk (Render) or swap in managed Postgres/MySQL. The `db/` folder is isolated specifically to make that swap contained.

### Frontend — Netlify / Vercel / GitHub Pages
1. In `frontend/js/api.js`, point `API_BASE` at your live backend, e.g. `https://your-api.onrender.com/api`.
2. Netlify: drag the `frontend` folder onto [app.netlify.com/drop](https://app.netlify.com/drop), or connect the repo with **Publish directory: frontend**.
3. Vercel: import the repo, set root directory to `frontend`.
4. Update `CORS_ORIGIN` on the backend to include the new live frontend URL, then redeploy the backend.

## Best practices checklist

- [x] Public read routes vs. authenticated write routes clearly separated
- [x] Server re-validates stock at both cart-add time and checkout time
- [x] Order line items snapshot price/name (immutable purchase record)
- [x] Checkout wrapped in a DB transaction (no partial orders)
- [x] Role-based authorization enforced server-side, not just hidden in the UI
- [x] Input validation on every mutating endpoint
- [x] Secrets via `.env`, excluded from git
- [x] Deployment steps documented for backend + frontend
