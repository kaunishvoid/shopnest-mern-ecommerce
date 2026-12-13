# ShopNest — Full-Stack MERN E-Commerce Platform

ShopNest is an original, full-stack MERN e-commerce storefront and admin console designed for curated everyday objects across Workspace, Audio & Tech, Home & Living, Kitchen & Coffee, and Everyday Carry.

> **Security & Secrets Notice:** All API keys, database URIs, payment secrets, and JWT secrets must be supplied exclusively via environment variables (`.env` locally or Render Environment Variables in production). Never commit real credentials or secrets to source control.

---

## Features

### Customer Storefront
- **Editorial Home Page:** Curated hero showcase, category cards, and featured products grid.
- **Catalog Search & Discovery:** Live keyword search, category pills, in-stock filter, price/rating sorting, and server-side pagination.
- **Product Detail Pages:** Multi-image gallery, specifications table, stock indicator, quantity selector, and quick Add to Cart / Buy Now actions.
- **Persistent Cart (Redux Toolkit):** Quantity updates, item removal, automatic free-shipping threshold calculation (free over ₹1,999), and `localStorage` persistence.
- **Authentication & Account Area:** JWT-based registration, login, logout, profile updates, saved shipping addresses, and paginated order history.
- **Checkout & Server-Verified Payments:** Address selection/entry, server-recomputed order totals, Razorpay Test Mode order creation, HMAC-SHA256 signature verification, atomic stock decrement, and order confirmation/timeline views.
- **Zero-Setup Local Demo Mode:** Runs cleanly out of the box without paid external accounts when `MONGO_URI`, `CLOUDINARY_*`, or `RAZORPAY_*` environment variables are omitted.

### Protected Admin Console
- **Role-Protected Access:** Every `/api/admin/*` endpoint enforces both JWT authentication and `admin` role authorization on the server.
- **Summary Dashboard:** Live metrics for total paid sales, total orders, product counts (including low-stock alerts), registered users, and recent orders.
- **Product Management:** Create, edit, delete, toggle active/featured flags, manage stock, and upload images (Cloudinary when configured, local `/uploads` fallback in demo mode).
- **Order Management:** Filter orders by status or search query and update fulfillment statuses (`pending_payment`, `paid`, `processing`, `shipped`, `delivered`, `cancelled`) with timeline history.
- **User Directory:** Search users, manage roles (`customer` / `admin`), and activate/deactivate accounts (with self-lockout protection).

---

## Architecture & Technology Choices

- **Monorepo Layout:**
  - `client/`: React 18, Vite, React Router v6, Redux Toolkit (`cart` + `auth`), Lucide icons, and modular CSS with design tokens (`src/styles/tokens.css`).
  - `server/`: Node.js, Express, Mongoose models (`User`, `Product`, `Order`, `Address`), unified data store (`src/data/store.js`), JWT auth, Multer upload validation, Cloudinary SDK, Razorpay SDK, and automated `node --test` integration suite.
  - `shared/`: Shared category, order-status, and pricing constants (`shared/constants.js`) imported by both backend and frontend to prevent pricing drift.
  - `postman/`: Ready-to-import Postman collection (`postman/ShopNest.postman_collection.json`).
  - `render.yaml`: Single-service Render Blueprint configuration serving both the API and the built Vite SPA.

### Why a Unified Store Layer?
`server/src/data/store.js` uses genuine **Mongoose** models and aggregations whenever `MONGO_URI` is provided, and seamlessly switches to a JSON-persisted **Local Demo Store** (`server/.demo-data/`) when `MONGO_URI` is blank and `DEMO_MODE=true`. External services are never faked as connected: `/api/health` and the storefront footer accurately report the active `storageMode`, `razorpayMode`, and `cloudinaryConfigured` flags.

---

## Prerequisites

- **Node.js** `>= 20.0.0` (verified on Node v24.19.0)
- **npm** `>= 10.0.0`
- Optional for live integrations:
  - MongoDB Atlas (or local `mongod`)
  - Cloudinary account (for cloud image hosting)
  - Razorpay account in **Test Mode** (`rzp_test_...`)

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm run install:all
   ```

2. **Create environment file:**
   Copy `.env.example` to `.env` (in the repo root or `server/.env`):
   ```bash
   cp .env.example .env
   ```
   To start immediately in **Local Demo Mode**, you can leave `MONGO_URI`, `CLOUDINARY_*`, and `RAZORPAY_*` blank.

3. **Seed demo products:**
   ```bash
   npm run seed
   ```
   *(In Local Demo Mode, the server also auto-seeds the 12 curated demo products on first boot if the catalog is empty.)*

4. **Run in development mode (Vite frontend + Express API):**
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5000/api`
   - Health check: `http://localhost:5000/api/health`

5. **Run in single-service production preview mode (like Render):**
   ```bash
   npm run build
   npm start
   ```
   Then open `http://localhost:5000`.

---

## Environment Variables

| Variable | Required | Default / Example | Description |
| --- | --- | --- | --- |
| `NODE_ENV` | No | `development` | `development`, `test`, or `production` |
| `PORT` | No | `5000` | HTTP port for the Express server |
| `CLIENT_URL` | No | `http://localhost:5173` | Allowed CORS origin(s), comma-separated |
| `MONGO_URI` | Prod only | *(empty for local demo)* | MongoDB connection string (`mongodb+srv://...`) |
| `JWT_SECRET` | Prod only | *(random dev fallback)* | Secret used to sign/verify JWT tokens |
| `JWT_EXPIRES_IN` | No | `7d` | JWT expiration window |
| `DEMO_MODE` | No | `true` | Enables local JSON persistence if `MONGO_URI` is empty; set `false` in production |
| `SEED_ADMIN_EMAIL` | No | `admin@shopnest.demo` | Optional demo-only admin email for `npm run seed` |
| `SEED_ADMIN_PASSWORD` | No | *(empty)* | Optional demo-only password (>= 8 chars) used only by `npm run seed` locally; never use in production |
| `CLOUDINARY_CLOUD_NAME` | No | *(empty)* | Cloudinary cloud name; falls back to `/uploads` locally when blank |
| `CLOUDINARY_API_KEY` | No | *(empty)* | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | No | *(empty)* | Cloudinary API secret |
| `RAZORPAY_KEY_ID` | No | *(empty)* | Razorpay **Test Mode** Key ID (`rzp_test_...`) |
| `RAZORPAY_KEY_SECRET` | No | *(empty)* | Razorpay **Test Mode** Key Secret |

---

## Creating a Local Demo Admin

ShopNest never hardcodes production passwords in source code. To test the protected `/admin` dashboard locally:

1. Start the app and register a normal customer account in the UI (e.g., `you@example.com`).
2. Promote that user locally from the project root:
   ```bash
   npm run promote-admin -- you@example.com
   ```
3. Sign out and sign back in (or refresh) to access `/admin`.

*(Alternatively, for local-only seeding, set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in your local `.env` before running `npm run seed`.)*

---

## Configuring Razorpay Test Mode & Cloudinary

### Razorpay Test Mode
1. Create a Razorpay account and switch the dashboard toggle to **Test Mode**.
2. Generate Test API Keys (`rzp_test_...`) under **Account & Settings → API Keys**.
3. Set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in `.env`.
4. **How verification works:**
   - `POST /api/payments/create-order` recomputes cart totals on the server from database prices, creates a Razorpay order, and returns the `razorpayOrderId`.
   - After checkout authorization, `POST /api/payments/verify` verifies the HMAC-SHA256 signature (`razorpay_order_id|razorpay_payment_id`) with `crypto.timingSafeEqual` before decrementing stock and marking the order `paid`.
   - When Razorpay keys are omitted locally, ShopNest launches a **Demo Checkout Simulator** modal that exercises the exact same 3-step server order creation + HMAC-SHA256 verification (and allows testing both success and failure states).

### Cloudinary Image Uploads
1. Create a free Cloudinary account and copy your Cloud Name, API Key, and API Secret.
2. Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in `.env`.
3. `POST /api/admin/uploads` validates file MIME type (`image/jpeg`, `image/png`, `image/webp`) and max size (5 MB) via Multer, then streams the buffer to `shopnest/products` on Cloudinary. When credentials are absent, validated images are saved locally to `server/uploads/`.

---

## API Overview

See [ShopNest.postman_collection.json](./postman/ShopNest.postman_collection.json) for importable request examples.

| Group | Method & Path | Access | Description |
| --- | --- | --- | --- |
| Health | `GET /api/health` | Public | Server status and integration capability flags |
| Auth | `POST /api/auth/register` | Public (rate-limited) | Register customer account |
| Auth | `POST /api/auth/login` | Public (rate-limited) | Sign in & issue JWT + httpOnly cookie |
| Auth | `POST /api/auth/logout` | Public | Clear session cookie |
| Auth | `GET /api/auth/me` | Authenticated | Get current user profile |
| Auth | `PATCH /api/auth/profile` | Authenticated | Update name, phone, or password |
| Addresses | `GET/POST /api/addresses`, `DELETE /api/addresses/:id` | Authenticated | Manage saved shipping addresses |
| Products | `GET /api/products`, `GET /api/products/:idOrSlug` | Public | Browse, search, filter, sort, paginate |
| Payments | `POST /api/payments/create-order` | Authenticated | Server-priced order + Razorpay/Demo order |
| Payments | `POST /api/payments/demo-authorize` | Authenticated (Demo only) | Simulate success/failure when keys absent |
| Payments | `POST /api/payments/verify` | Authenticated | Verify HMAC-SHA256 signature & commit stock |
| Orders | `GET /api/orders/mine`, `GET /api/orders/:id` | Authenticated | View order history and details |
| Admin | `GET /api/admin/summary` | Admin | Revenue, order, product, user metrics |
| Admin | `GET/POST/PUT/DELETE /api/admin/products` | Admin | Full product & stock CRUD |
| Admin | `POST /api/admin/uploads` | Admin | Upload product image |
| Admin | `GET /api/admin/orders`, `PATCH /api/admin/orders/:id/status` | Admin | Manage and update order statuses |
| Admin | `GET /api/admin/users`, `PATCH /api/admin/users/:id` | Admin | Manage user roles and active status |

---

## Deploying to Render (Single Node Service)

The repository includes [`render.yaml`](./render.yaml) configured for a single Node web service that builds the React frontend (`client/dist`) and serves both the API and static SPA from Express:

1. Push this repository to GitHub.
2. In Render, choose **New + → Blueprint** (or **Web Service**) and connect your GitHub repository.
3. Confirm the commands:
   - **Build Command:** `npm install --prefix server && npm install --prefix client && npm run build --prefix client`
   - **Start Command:** `npm start --prefix server`
   - **Health Check Path:** `/api/health`
4. Configure Environment Variables in the Render dashboard:
   - `NODE_ENV=production`
   - `DEMO_MODE=false`
   - `MONGO_URI=<your MongoDB Atlas URI>`
   - `JWT_SECRET=<strong random secret>`
   - `CLIENT_URL=https://<your-render-app>.onrender.com`
   - Optional: `CLOUDINARY_*` and `RAZORPAY_KEY_*` (`rzp_test_...`)
5. Seed initial products against your production MongoDB URI once deployed (`MONGO_URI=... npm run seed`).

---

## Screenshots

Add screenshots to `docs/screenshots/` after capturing them from your local or deployed build:
- `storefront-home.png` — Home hero, category strip, and featured grid
- `catalog-filters.png` — Product catalog search, category pills, and sorting
- `checkout-razorpay.png` — Checkout review and Razorpay / Demo payment modal
- `admin-dashboard.png` — Protected Admin summary, product CRUD, and order status updates

---

## Known Limitations & Future Improvements

- **Local Demo Store:** Intended for single-instance local development and testing when `MONGO_URI` is unset; use MongoDB Atlas in production (`DEMO_MODE=false`).
- **Ephemeral Local Uploads:** Without Cloudinary configured, images uploaded to `server/uploads/` are stored on local disk, which resets on ephemeral container restarts (such as Render free tier). Configure Cloudinary for persistent production media.
- **Future Enhancements:** Customer product reviews/ratings submission, Razorpay webhook handler for asynchronous payment reconciliation, email order receipts (Resend/Nodemailer), and coupon/promo code support.
