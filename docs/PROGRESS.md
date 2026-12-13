# Seatgrid — Project Progress

## Setup

| # | Task | Status | Tests | Notes |
| :--- | :--- | :--- | :--- | :--- |
| S1 | Repo, docs, AGENTS.md, skills & `.gitignore` | Done | — | Initialized docs & agent workflow |
| S2 | Local PostgreSQL `events_dev` & `events_test` DBs | Done | — | Local PostgreSQL `events_dev` & `events_test` created |
| S3 | Backend scaffold (`Express`, `TS`, `Prisma 7`, `Vitest`) & init migration | Done | — | Scaffolded `backend/`, Prisma 7 validated & generated, init migration applied |
| S4 | `DESIGN.md` & frontend scaffold (`React`, `Vite`, `Tailwind`, `shadcn/ui`) | Done | — | `DESIGN.md`, Tailwind v4 tokens, Geist fonts, shadcn/ui, API client & `AuthContext` |

## Backend TDD Milestones

| # | Task | Status | Tests | Notes |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Health route + `AppError` classes + `errorHandler` | Done | 5 unit | `GET /api/health`, `AppError` hierarchy & centralized `errorHandler` |
| 2 | `POST /api/auth/register` | Done | 4 integration | `POST /api/auth/register`, `bcryptjs`, JWT, no `ADMIN` escalation |
| 3 | `POST /api/auth/login` + `authenticate` & `requireAdmin` + `prisma/seed.ts` | Done | 9 integration | `POST /api/auth/login`, `authenticate` & `requireAdmin`, idempotent `prisma/seed.ts` |
| 4 | `POST /api/events` | Done | 8 integration | Admin event creation, `eventCode` normalization & validation |
| 5 | `GET /api/events` + `GET /api/events/search` | Done | 12 integration | Upcoming events & multi-filter search |
| 6 | `PUT /api/events/:id` + `DELETE /api/events/:id` | Done | 6 integration | Update rules & delete conflict guard |
| 7 | `POST /api/events/:id/book` | Done | 5 integration | Transactional conditional seat decrement & price snapshot |
| 8 | `POST /api/events/:id/add-seats` | Done | 4 integration | Admin atomic seat increment |
| 9 | `GET /api/bookings/me` + `POST /api/bookings/:id/cancel` | Done | 6 integration | User bookings list & transactional cancellation with seat restore |
| 10 | Concurrency integration tests (`Promise.all` double-book & double-cancel) | Done | 2 integration | Parallel race-condition verification on `events_test` |

## Frontend Views

| # | Task | Status | Tests | Notes |
| :--- | :--- | :--- | :--- | :--- |
| F1 | Auth (`/login`, `/register`) + `ProtectedRoute` | Done | — | `/login`, `/register`, `Navbar`, `ProtectedRoute`, loading & inline error states |
| F2 | Events dashboard + search/filter bar (`/`) | Done | — | Upcoming events grid, live search filters, loading/empty/error states |
| F3 | Booking modal with live total & disabled states | Done | — | Venue/date summary, quantity stepper, live total, toast & list refresh |
| F4 | My Bookings ticket-stub cards + cancel confirmation (`/bookings`) | Done | — | Ticket-stub cards, dashed divider, cancel confirmation, loading/empty/error states |
| F5 | Admin CRUD table + add/edit/delete/add-seats modals (`/admin`) | Done | — | Admin guard, stat bar, event table, create/edit/add-seats/delete dialogs |

## Release

| # | Task | Status | Tests | Notes |
| :--- | :--- | :--- | :--- | :--- |
| R1 | Final-review audit | Done | — | All six audit categories PASS; report in `docs/REVIEW.md` |
| R2 | Deployment | Done | — | Live frontend (`https://seatgrid.vercel.app`) on Vercel + API (`https://seatgrid-api-production.up.railway.app`) & PostgreSQL on Railway |
| R3 | `README.md` with setup, screenshots & coverage report | Done | — | Root `README.md`, 7 screenshots in `docs/screenshots/`, 88.94% statement coverage |
