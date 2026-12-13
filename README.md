# Seatgrid — Event Ticket Booking System

Seatgrid is a full-stack event ticketing platform built with **Express, TypeScript, PostgreSQL, Prisma 7, React, Vite, Tailwind CSS, and shadcn/ui**. Users can discover upcoming events, book seats with live totals, and manage their bookings. Admins get a dedicated console for publishing events, adjusting availability, and managing the catalog.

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
npm run dev
```

The API starts at **http://localhost:4000**. `npm run prisma:seed` is idempotent and creates or updates the admin account from `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`.

### 4. Configure and start the frontend

```powershell
cd ..\frontend
Copy-Item .env.example .env
npm run dev
```

The app starts at **http://localhost:5173**. `VITE_API_URL` should point at the API base URL (`http://localhost:4000/api`).

## Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Purpose |
| :--- | :---: | :--- |
| `PORT` | No | API port (default `4000`) |
| `DATABASE_URL` | Yes | PostgreSQL connection for local development |
| `DIRECT_URL` | No | Direct connection used by Prisma CLI |
| `TEST_DATABASE_URL` | Yes for tests | Separate test database; the suite refuses to run against `events_dev` |
| `JWT_SECRET` | Yes | HMAC secret used to sign bearer tokens |
| `JWT_EXPIRES_IN` | No | Token lifetime (default `7d`) |
| `ADMIN_NAME` | Yes | Seeded admin display name |
| `ADMIN_EMAIL` | Yes | Seeded admin email |
| `ADMIN_PASSWORD` | Yes | Seeded admin password (minimum 8 characters) |
| `CORS_ORIGIN` | No | Allowed frontend origin (default `http://localhost:5173`) |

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
| 88.97% | 72.82% | 98.88% | 88.77% |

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

Production builds are verified locally:

```powershell
cd backend
npm run build

cd ..\frontend
npm run build
```

Deploy the backend with `NODE_ENV=production`, a managed PostgreSQL URL, a strong `JWT_SECRET`, and the admin seed variables. Set `VITE_API_URL` at frontend build time so the client points at the deployed API.

### Vercel frontend (SPA rewrite)

`frontend/vercel.json` rewrites all paths to `/index.html`, so client-side routes such as `/bookings` and `/admin` resolve correctly on a hard refresh. To deploy:

1. Import the repository into Vercel and set the project root to `frontend`.
2. Add `VITE_API_URL` as a build environment variable.
3. Deploy; the SPA rewrite is applied automatically.

A hosted backend deployment is not included in this repository because no deployment target or credentials were provided.

## My AI Usage

### Tools Used
- **Gemini (Web):** Brainstormed the tech stack choice (Node.js/TypeScript over Ruby on Rails), edge cases (atomic inventory updates, booking price snapshots, delete protection, error envelope), monochrome off-white design tokens, and step-by-step execution plan.
- **Google Stitch:** Generated the initial monochrome web screens for Seatgrid and derived the `DESIGN.md` design tokens.
- **Google Antigravity (Gemini 4 Hydrogen):** Initialized the repository spec/workflow files (`AGENTS.md`, `docs/SPEC.md`, `docs/PROGRESS.md`, `.agents/skills/`), scaffolded the Express/TypeScript/Prisma 7 backend and Vite/React/Tailwind v4 frontend, built Milestone 1 (health + error handler), Milestones 2–3 (auth endpoints, JWT/admin middleware, idempotent admin seed), and frontend view F1 (auth pages, navbar, protected routes).
- **OpenCode CLI (`DeepSeek V4.1 Flash Free`):** Completed the remaining backend features under Red-Green-Refactor TDD (Events CRUD/search, Bookings, add-seats, cancellation, and `Promise.all` concurrency tests), built frontend views F2–F5 (events dashboard, booking modal, ticket-stub booking cards, admin console), ran the release audit (`docs/REVIEW.md`), captured UI screenshots, and drafted initial documentation.

### How I Managed the Workflow
- Kept a single written contract (`docs/SPEC.md` and `DESIGN.md`) plus explicit agent instructions (`AGENTS.md`) so both Antigravity and OpenCode followed the same layered architecture (`routes -> controller -> validator -> service -> repository`), Prisma 7 ESM conventions, and UI tokens without drifting.
- Enforced Red-Green-Refactor pacing with separate commits and `Co-authored-by:` trailers rather than generating the entire app in one unverified prompt.
- Validated migrations, idempotent database seeding, full Vitest coverage, production builds, and end-to-end localhost flows manually.

### Reflection
AI tools significantly accelerated boilerplate setup (Prisma 7 adapter wiring, Zod schemas, shadcn/ui forms) and helped catch subtle race conditions like concurrent double-bookings and double-cancellations early in the integration suite. Switching mid-project from Antigravity to OpenCode also showed the practical value of documenting architecture specs up front inside the repo—handoff took one prompt instead of restarting. At the same time, agent outputs still required active oversight: watching for contract drift between frontend and backend types, splitting commits cleanly between failing tests and implementations, verifying admin table actions stayed visible at desktop width, and confirming every requirement in `README.md` and `prompts/` was genuinely met.
