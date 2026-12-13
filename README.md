# Seatgrid — Event Ticket Booking System

Seatgrid is a full-stack event ticketing platform built with **Express, TypeScript, PostgreSQL, Prisma 7, React, Vite, Tailwind CSS, and shadcn/ui**. Users can discover upcoming events, book seats with live totals, and manage their bookings. Admins get a dedicated console for publishing events, adjusting availability, and managing the catalog.

- **Live App (Vercel):** https://seatgrid.vercel.app
- **Live API Health (Railway):** https://seatgrid-api-production.up.railway.app/api/health

## Screenshots

| Upcoming Events | Booking Modal |
| :--- | :--- |
| ![Upcoming events](docs/screenshots/events.png) | ![Booking modal](docs/screenshots/booking-dialog.png) |

| My Bookings | Admin Console |
| :--- | :--- |
| ![My bookings](docs/screenshots/bookings.png) | ![Admin console](docs/screenshots/admin.png) |

| Sign In | Create Event |
| :--- | :--- |
| ![Sign in](docs/screenshots/login.png) | ![Create event dialog](docs/screenshots/admin-event-dialog.png) |

## Features

- **Authentication & roles** — JWT bearer auth, bcrypt password hashing, self-service `USER` registration, and an idempotently seeded `ADMIN` account.
- **Event discovery** — Upcoming events with live filters for name, venue, category, date range, and price range.
- **Booking flow** — Quantity stepper with live total, transactional seat decrement, and a snapshotted booking price.
- **My Bookings** — Ticket-stub cards with confirmed/cancelled counts, status pills, price snapshots, cancellation, and automatic seat restoration.
- **Admin console** — Stat bar, compact event table, create/edit dialogs, add-seats flow, and delete conflict handling.
- **Consistent UX** — Loading skeletons, explicit empty states, inline errors with retry actions, and `sonner` toasts.

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| Backend | Node.js, TypeScript, Express 5, Zod |
| Database | PostgreSQL, Prisma ORM 7 (`@prisma/adapter-pg` + `pg`) |
| Auth | `jsonwebtoken`, `bcryptjs` |
| Testing | Vitest, Supertest, `@vitest/coverage-v8` |
| Frontend | React 19, Vite, TypeScript, Tailwind CSS v4, shadcn/ui |
| Frontend tooling | Oxlint, Geist Sans + Geist Mono |

## Repository Layout

```text
.
├── backend/
│   ├── prisma/               # schema, migrations, seed
│   ├── scripts/              # test-database helper
│   ├── src/
│   │   ├── config/           # env + Prisma client
│   │   ├── middleware/       # auth, centralized errors
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── events/
│   │   │   └── bookings/
│   │   ├── app.ts
│   │   └── server.ts
│   └── tests/                # unit + integration suites
├── docs/
│   ├── PROGRESS.md
│   ├── REVIEW.md
│   ├── SPEC.md
│   └── screenshots/
├── frontend/
│   └── src/
│       ├── api/              # typed HTTP client
│       ├── components/       # UI, events, bookings, admin
│       ├── context/          # auth session
│       ├── lib/              # formatting + filter helpers
│       ├── pages/
│       └── types/
├── AGENTS.md
├── DESIGN.md
└── README.md
```

## Getting Started

### Prerequisites

- Node.js **22+** and npm
- PostgreSQL **14+** running locally
- PowerShell, Bash, or another shell with `psql` available

### 1. Install dependencies

```powershell
cd backend
npm install

cd ..\frontend
npm install
```

### 2. Create the databases

```powershell
psql -U postgres -c "CREATE DATABASE events_dev;"
psql -U postgres -c "CREATE DATABASE events_test;"
```

### 3. Configure the backend

```powershell
cd backend
Copy-Item .env.example .env
```

Edit `backend/.env` and set `DATABASE_URL`, `TEST_DATABASE_URL`, `JWT_SECRET`, and the admin seed values. Then run:

```powershell
npx prisma generate
npx prisma migrate dev
npm run db:test:push
npm run prisma:seed
```

`npm run prisma:seed` is idempotent: it creates or updates the admin account from `ADMIN_NAME`, `ADMIN_EMAIL` (default `admin@seatgrid.local`), and `ADMIN_PASSWORD` in `backend/.env`, then upserts six 2027 demo events (including one low-seat event and one sold-out event) without resetting existing inventory.

### 4. Run both services

Both the API (`4000`) and Vite SPA (`5173`) must be running at the same time.

**Option A — One-command launcher (Windows PowerShell):**

```powershell
.\start-dev.ps1
```

This opens persistent backend and frontend PowerShell windows and waits for `http://localhost:4000/api/health` to respond.

**Option B — Two separate terminals:**

```powershell
# Terminal 1 - backend API
npm --prefix backend run dev
```

```powershell
# Terminal 2 - frontend SPA
npm --prefix frontend run dev
```

The API starts at **http://localhost:4000** and the app at **http://localhost:5173**. `VITE_API_URL` should point at the API base URL (`http://localhost:4000/api`).

> **Troubleshooting:** If the UI shows `Unable to reach the server. Please check your connection.`, verify that the backend server is running on port `4000` (`http://localhost:4000/api/health` returns `{"status":"ok"}`), `frontend/.env` sets `VITE_API_URL=http://localhost:4000/api`, and `CORS_ORIGIN` includes your frontend origin (`http://localhost:5173`).

## Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Purpose |
| :--- | :---: | :--- |
| `PORT` | No | API port (default `4000`) |
| `NODE_ENV` | No | `development`, `test`, or `production` (default `development`) |
| `DATABASE_URL` | Yes | PostgreSQL connection for local development |
| `DIRECT_URL` | No | Direct connection used by Prisma CLI |
| `TEST_DATABASE_URL` | Tests only | Separate test database; the suite refuses to run against `events_dev` |
| `JWT_SECRET` | Yes | HMAC secret used to sign bearer tokens |
| `JWT_EXPIRES_IN` | No | Token lifetime (default `7d`) |
| `ADMIN_NAME` | Seeding only | Seeded admin display name |
| `ADMIN_EMAIL` | Seeding only | Seeded admin email |
| `ADMIN_PASSWORD` | Seeding only | Seeded admin password (minimum 8 characters) |
| `CORS_ORIGIN` | No | Comma-separated allowed frontend origins (default `http://localhost:5173`; loopback dev/preview ports are always allowed outside production) |

> Admin seed variables are validated by `prisma/seed.ts`, not at API startup, so production hosts can boot without seed-only configuration.

### Frontend (`frontend/.env`)

| Variable | Required | Purpose |
| :--- | :---: | :--- |
| `VITE_API_URL` | No | API base URL (default `http://localhost:4000/api`) |

> Never commit `.env` files. Only `.env.example` belongs in version control.

## API Contract

All event and booking routes require `Authorization: Bearer <token>`. Errors use a single envelope: `{ "error": { "code", "message", "details" } }`.

| Method & Path | Access | Success |
| :--- | :--- | :--- |
| `GET /api/health` | Public | `200 { status: "ok" }` |
| `POST /api/auth/register` | Public | `201 { token, user }` |
| `POST /api/auth/login` | Public | `200 { token, user }` |
| `POST /api/events` | Admin | `201 { event }` |
| `GET /api/events` | Auth | `200 { events }` — upcoming, `dateTime ASC` |
| `GET /api/events/search` | Auth | `200 { events }` |
| `PUT /api/events/:id` | Admin | `200 { event }` |
| `DELETE /api/events/:id` | Admin | `204` |
| `POST /api/events/:id/book` | Auth | `201 { booking }` |
| `POST /api/events/:id/add-seats` | Admin | `200 { event }` |
| `GET /api/bookings/me` | Auth | `200 { bookings }` — `bookedAt DESC` with event summary |
| `POST /api/bookings/:id/cancel` | Auth | `200 { booking }` |

### Booking & Concurrency Rules

- `tickets` must be a safe integer `>= 1`; booking is rejected with `409` for started events or insufficient seats.
- Booking runs inside a Prisma transaction with a conditional `event.updateMany` (`dateTime > now`, `seatsAvailable >= tickets`) so concurrent requests cannot oversell.
- `totalPrice` is calculated server-side with `Prisma.Decimal` and snapshotted on the booking.
- Cancellation conditionally updates the booking only while it belongs to the caller and is still `CONFIRMED`; seats are restored exactly once.
- Event deletion returns `409` when bookings reference the event.
- Decimal fields serialize as JSON numbers and timestamps serialize as ISO-8601 UTC strings.

## Testing

```powershell
cd backend

npm run test:unit
npm run test:integration
npm run test:coverage
```

The integration suite runs sequentially against `events_test`, clears tables in FK order (`booking` → `event` → `user`), and disconnects Prisma in `afterAll`.

### Current Coverage

`npm run test:coverage` — **62 tests across 5 files, all passing**.

| Statements | Branches | Functions | Lines |
| :---: | :---: | :---: | :---: |
| 88.94% | 71.98% | 98.93% | 88.75% |

The full HTML report is generated at `backend/coverage/index.html` (ignored by Git).

### Frontend Checks

```powershell
cd frontend
npm run build
npm run lint
```

## Architecture

The backend follows a strict layered flow:

```text
routes → thin controller → Zod validator → service → repository
```

- Services contain **no Express imports** and receive repository interfaces through their constructors.
- Controllers only parse HTTP input and choose status codes.
- Repositories own Prisma access and map database records to public DTOs.
- `AppError` subclasses and the centralized `errorHandler` produce the standard error envelope; raw Prisma errors and `passwordHash` never reach clients.

## Deployment

Live production deployment verified end-to-end:

| Service | URL / Details |
| :--- | :--- |
| Frontend (Vercel) | https://seatgrid.vercel.app |
| API (Railway) | https://seatgrid-api-production.up.railway.app/api ([/api/health](https://seatgrid-api-production.up.railway.app/api/health)) |
| Database (Railway PostgreSQL) | Managed PostgreSQL (`postgres-ssl:18`, connected via `${{Postgres.DATABASE_URL}}`) |

### 1. Database & Backend — Railway

1. Provision a PostgreSQL service (`Postgres`) inside the Railway project.
2. Create the backend service (`seatgrid-api`) with:
   - **Root Directory:** `/backend`
   - **Build Command:** `npm install --include=dev && npm run build` (runs `prisma generate && tsc` while keeping `tsx` and `prisma` installed for pre-deploy)
   - **Pre-deploy Command:** `npx prisma migrate deploy && npm run prisma:seed`
   - **Start Command:** `npm start` (`node dist/server.js`)
   - **Healthcheck Path:** `/api/health`
3. Configure service environment variables on Railway:

```text
NODE_ENV=production
DATABASE_URL=${{Postgres.DATABASE_URL}}
DIRECT_URL=${{Postgres.DATABASE_URL}}
JWT_SECRET=<64-char random hex>
JWT_EXPIRES_IN=7d
CORS_ORIGIN=https://seatgrid.vercel.app
ADMIN_NAME=Seatgrid Admin
ADMIN_EMAIL=admin@seatgrid.local
ADMIN_PASSWORD=<strong demo password>
```

The pre-deploy hook runs `prisma migrate deploy` and idempotently executes `prisma/seed.ts` to ensure `admin@seatgrid.local` and the initial sample events exist without overwriting existing seat counts.

### 2. Frontend — Vercel

1. Create a Vercel project with Vite framework settings (`npm run build`, output directory `dist`).
2. Add `VITE_API_URL=https://seatgrid-api-production.up.railway.app/api` as a project environment variable before building.
3. Keep `frontend/.vercelignore` in place (`.env`, `.env.*`, `!.env.example`, `dist`, `node_modules`) so local development `.env` files are never uploaded during CLI deploys.
4. `frontend/vercel.json` rewrites all paths to `/index.html`, so `/bookings` and `/admin` work cleanly on direct loads and hard refreshes.

After changing `VITE_API_URL`, trigger a fresh production build because Vite bakes env vars in at build time.

### Local production build

```powershell
npm --prefix backend run build
npm --prefix frontend run build
```

## My AI Usage

### Tools Used
- **Gemini (Web):** Brainstormed the tech stack choice (Node.js/TypeScript over Ruby on Rails), edge cases (atomic inventory updates, booking price snapshots, delete protection, error envelope), monochrome off-white design tokens, and step-by-step execution plan.
- **Google Stitch:** Generated the initial monochrome web screens for Seatgrid and derived the `DESIGN.md` design tokens.
- **Google Antigravity (Gemini 4 Hydrogen):** Initialized the repository spec/workflow files (`AGENTS.md`, `docs/SPEC.md`, `docs/PROGRESS.md`, `.agents/skills/`), scaffolded the Express/TypeScript/Prisma 7 backend and Vite/React/Tailwind v4 frontend, built Milestone 1 (health + error handler), Milestones 2–3 (auth endpoints, JWT/admin middleware, idempotent admin seed), frontend view F1 (auth pages, navbar, protected routes), and performed final verification (dual-stack Windows localhost binding fix, `start-dev.ps1` launcher, live HTTP smoke tests, Railway + Vercel production deployment, and documentation/log packaging).
- **OpenCode CLI (`DeepSeek V4.1 Flash Free`):** Completed the remaining backend features under Red-Green-Refactor TDD (Events CRUD/search, Bookings, add-seats, cancellation, and `Promise.all` concurrency tests), built frontend views F2–F5 (events dashboard, booking modal, ticket-stub booking cards, admin console), ran the release audit (`docs/REVIEW.md`), captured UI screenshots, drafted initial documentation, and handled connectivity/deployment troubleshooting (CORS allowlists, production env validation, seed data, and SPA rewrites).

### How I Managed the Workflow
- Kept a single written contract (`docs/SPEC.md` and `DESIGN.md`) plus explicit agent instructions (`AGENTS.md`) so both Antigravity and OpenCode followed the same layered architecture (`routes -> controller -> validator -> service -> repository`), Prisma 7 ESM conventions, and UI tokens without drifting.
- Enforced Red-Green-Refactor pacing with separate commits and `Co-authored-by:` trailers rather than generating the entire app in one unverified prompt.
- Validated migrations, idempotent database seeding, full Vitest coverage, production builds, and end-to-end localhost flows manually.

### Reflection
AI tools significantly accelerated boilerplate setup (Prisma 7 adapter wiring, Zod schemas, shadcn/ui forms) and helped catch subtle race conditions like concurrent double-bookings and double-cancellations early in the integration suite. Switching mid-project from Antigravity to OpenCode also showed the practical value of documenting architecture specs up front inside the repo—handoff took one prompt instead of restarting. At the same time, agent outputs still required active oversight: watching for contract drift between frontend and backend types, splitting commits cleanly between failing tests and implementations, verifying admin table actions stayed visible at desktop width, and confirming every requirement in `README.md` and `prompts/` was genuinely met.
