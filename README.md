# Try Before You Buy 🛍️

**Find nearby physical stores where you can try fashion products before buying.**
Pilot city: **Bengaluru, Karnataka**. Built to scale to more cities.

A full-stack MERN application: discover a product online, see which nearby stores
stock it (with live availability + distance), and reserve a slot to try it in person.

---

## Tech stack

| Layer        | Tech                                                          |
| ------------ | ------------------------------------------------------------ |
| Frontend     | React 18 (Vite), Tailwind CSS, React Router, Axios, lucide-react |
| Backend      | Node.js, Express                                             |
| Database     | MongoDB Atlas (Mongoose ODM)                                |
| Auth         | JWT + bcrypt, role-based access (customer / store_owner / admin) |
| Maps         | Google Maps JavaScript API (`@react-google-maps/api`)       |
| AI features  | Image search (pluggable vision service), recommendations, similar-product finder |

---

## Project structure

```
try-before-you-buy/
├── backend/
│   ├── config/db.js              # Mongo connection
│   ├── models/                   # User, Store, Product, Inventory, Reservation, Wishlist, SearchHistory
│   ├── middleware/               # auth (protect/authorize), error handling, asyncHandler
│   ├── controllers/              # auth, product, store, reservation, wishlist, admin, ai
│   ├── routes/                   # one router per resource
│   ├── utils/                    # geo (haversine), token (JWT)
│   ├── seed/seed.js              # generates 1000 products, 20 stores, inventory, demo users
│   ├── server.js                 # Express app entry
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── api/axios.js           # axios instance + JWT interceptor
    │   ├── context/AuthContext.jsx
    │   ├── components/            # Navbar, Footer, ProductCard, StoreMap, Pagination, Toast, ProtectedRoute…
    │   ├── pages/                 # Home, Login, Signup, Search, ProductDetail, NearbyStores, Reservation,
    │   │                          # Dashboard, Wishlist, StoreDashboard, AdminDashboard, ImageSearch…
    │   └── utils/format.js
    └── .env.example
```

---

## Prerequisites

- **Node.js** 18+ (works on 20/22)
- A free **MongoDB Atlas** cluster (or a local `mongod`)
- *(Optional)* A **Google Maps API key** (Maps JavaScript API enabled) for live maps
- *(Optional)* A vision/embeddings endpoint for real image search

---

## 1) Backend setup

```bash
cd backend
npm install
cp .env.example .env        # then edit .env
```

Fill in `backend/.env`:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGO_URI=mongodb+srv://<user>:<pass>@cluster0.xxxxx.mongodb.net/tbyb
JWT_SECRET=some_long_random_string
JWT_EXPIRE=7d
# Optional vision service for image search:
VISION_API_URL=
VISION_API_KEY=
```

Seed the database (creates demo users, 20 Bengaluru stores, 1000 products, inventory):

```bash
npm run seed
# to wipe everything: npm run seed:destroy
```

Start the API:

```bash
npm run dev      # nodemon, http://localhost:5000
# or: npm start
```

Health check: `GET http://localhost:5000/api/health`

### Demo logins (created by the seed)

| Role        | Email               | Password     |
| ----------- | ------------------- | ------------ |
| Admin       | admin@tbyb.com      | admin123     |
| Store owner | owner1@tbyb.com … owner20@tbyb.com | owner123 |
| Customer    | customer@tbyb.com   | customer123  |

---

## 2) Frontend setup

```bash
cd frontend
npm install
cp .env.example .env
```

`frontend/.env`:

```env
VITE_API_URL=/api                 # uses the Vite dev proxy to localhost:5000
VITE_GOOGLE_MAPS_KEY=             # optional; without it the map shows a fallback
```

Run it:

```bash
npm run dev      # http://localhost:5173
```

The Vite dev server proxies `/api` → `http://localhost:5000`, so run the backend first.

---

## API overview

| Method | Endpoint                              | Access        | Purpose                         |
| ------ | ------------------------------------- | ------------- | ------------------------------- |
| POST   | `/api/auth/register`                  | public        | Sign up (customer/store_owner)  |
| POST   | `/api/auth/login`                     | public        | Log in, returns JWT             |
| POST   | `/api/auth/forgot-password`           | public        | Generate reset token            |
| POST   | `/api/auth/reset-password`            | public        | Set new password                |
| GET    | `/api/auth/me` · PUT `/api/auth/me`   | auth          | Get / update profile            |
| GET    | `/api/products`                       | public        | Search/filter (q, brand, category, color, size, sort, page) |
| GET    | `/api/products/featured`              | public        | Home page data                  |
| GET    | `/api/products/:id`                   | public        | Product detail                  |
| GET    | `/api/products/:id/stores`            | public        | Nearby stores w/ availability + distance |
| POST/PUT/DELETE | `/api/products[...]`         | owner/admin   | Manage products                 |
| GET    | `/api/stores` · `/api/stores/:id`     | public        | List / view stores              |
| GET/POST/PUT | `/api/stores/owner[...]`        | owner/admin   | Manage my store + inventory     |
| POST   | `/api/reservations`                   | customer      | Reserve a trial                 |
| GET    | `/api/reservations/me`                | auth          | My reservations                 |
| GET    | `/api/reservations/store`             | owner/admin   | Reservations at my store        |
| PATCH  | `/api/reservations/:id/status`        | owner/admin   | Update status                   |
| GET/POST/DELETE | `/api/wishlist[...]`         | auth          | Wishlist + search history       |
| GET    | `/api/admin/analytics` + users/stores/reservations | admin | Admin dashboard data    |
| POST   | `/api/ai/image-search`                | public        | Image → matching products       |
| GET    | `/api/ai/recommendations`             | auth          | Personalised recommendations    |
| GET    | `/api/ai/similar/:productId`          | public        | Similar products + alternatives |

---

## Notes on the AI features (read this)

These are wired end-to-end against the database and work out of the box, with one honest caveat:

1. **Image search** — `POST /api/ai/image-search` accepts an uploaded image and
   calls `callVisionService()` in `controllers/aiController.js`. **There is no
   trained computer-vision model bundled** — that's a heavy artifact you provision
   separately. Set `VISION_API_URL`/`VISION_API_KEY` to point at any vision or
   embeddings provider (Google Vision, a CLIP service, Replicate, self-hosted, …)
   and adapt the request/response shape in that one function. If it's unset, the
   endpoint gracefully falls back to category/colour hints sent from the UI, so the
   feature is fully demonstrable without a model.
2. **Smart recommendations** — real logic: weights the user's search history,
   wishlist categories and brands, then returns unseen products. Cold-start →
   trending.
3. **Similar-product finder** — real logic: same category, scored by shared colours
   and price proximity, favouring alternative brands, plus nearby stores stocking them.

---

## Scaling to more cities

The schema is city-agnostic — `Store` carries `city`, `area`, `latitude`,
`longitude`. To add a city: seed stores/inventory for it and pass the user's
coordinates to `/api/products/:id/stores`. Distance ranking (haversine) already
works anywhere. For very large catalogues, switch the nearby-store query to a
MongoDB `2dsphere` geospatial index.

---

## Production deployment

- **Backend** (Render / Railway / Fly / a VM): set all `.env` vars, `npm start`.
- **Frontend** (Vercel / Netlify): `npm run build` → deploy `dist/`. Set
  `VITE_API_URL` to your deployed API origin (e.g. `https://api.yoursite.com/api`)
  and add `VITE_GOOGLE_MAPS_KEY`.
- Lock `CLIENT_URL` (CORS) to your real frontend origin.

---

## Honest status

This is a **complete, runnable scaffold**, not a turnkey commercial product. Both
apps build and all modules import cleanly; the customer journey
(search → product → nearby stores → reserve), the store-owner journey
(store → inventory → reservations) and the admin journey (analytics + management)
are all wired front-to-back. What you'd still add for real launch: email delivery
for password reset, real product imagery/CDN, payment if you monetise reservations,
the actual vision model, automated tests, and hardening (helmet, stricter rate
limits, input schema validation library, logging/monitoring).
