---
name: final-review
description: >-
  Run a read-only Pass/Fail release audit against docs/SPEC.md covering API
  contracts, concurrency safety, SOLID layering, security, frontend states, and
  repo hygiene.
---

# Final Review Audit

Perform a **read-only** audit of the Seatgrid codebase before release. Do not edit source files unless the user explicitly asks you to fix findings after the report.

## Audit Checklist

Evaluate every category as **PASS** or **FAIL** with concrete file paths and line references:

1. **Specification Compliance (`docs/SPEC.md`)**
   - All 12 REST endpoints exist with exact paths, HTTP methods, auth guards (`401`/`403`), status codes, and response shapes.
   - `GET /api/events/search` is mounted before any `/api/events/:id` route.
   - `Decimal` fields serialize as JSON numbers (server-side Prisma `Decimal` arithmetic) and timestamps serialize as ISO-8601 UTC strings.
   - Standard error envelope `{ error: { code, message, details } }` is used consistently.
   - Business rules match spec: `eventCode` trim/uppercase + `409` duplicate check (allowing self-update), `POST /api/events` rejects `dateTime <= now`, search validates `from <= to` and `minPrice <= maxPrice` and defaults to upcoming when neither `from` nor `to` is passed, `DELETE /api/events/:id` returns `409` when bookings exist.

2. **Atomic Concurrency Guards**
   - `POST /api/events/:id/book` executes inside `prisma.$transaction` using conditional `event.updateMany` (`id`, `dateTime > now`, `seatsAvailable >= tickets`) and returns exact `404`/`409` reasons when `count === 0`.
   - `POST /api/bookings/:id/cancel` executes inside `prisma.$transaction` using conditional booking update (`id`, `userId`, `status = CONFIRMED`) and increments `event.seatsAvailable` only when `count === 1`.
   - `Promise.all` parallel double-book and double-cancel integration tests exist and pass against `events_test`.

3. **SOLID & Layering**
   - Strict `routes -> controller -> validator (Zod) -> service -> repository` boundaries.
   - Controllers are thin; services contain zero Express imports and depend on injected repository interfaces.

4. **Security Hygiene**
   - Public `POST /api/auth/register` always creates `USER` and cannot assign `ADMIN`.
   - `passwordHash` is never returned in any response.
   - Raw Prisma errors are never leaked; Helmet, CORS, and Zod env validation are active.
   - No `.env`, secrets, or `backend/src/generated/` files are tracked in Git.

5. **Frontend Correctness (`DESIGN.md` & `docs/SPEC.md`)**
   - All routes implemented (`/login`, `/register`, `/`, `/bookings`, `/admin`).
   - Monochrome theme (`#F5F4F0`, `#FFFFFF`, `#EAE8E1`, `#DFDDD4`, `#171717`, Geist Sans + Geist Mono), `src/components/ui/` primitives reused, typed client in `src/api/`.
   - Explicit loading, empty, and error states.
   - Book disabled when sold out or started; Cancel enabled only when `CONFIRMED` and before event start; `/admin` enforces `ADMIN` role.

6. **Release, Migrations & Repo Hygiene**
   - Prisma migrations are clean, committed, and up to date; `.env.example` documents all required env vars.
   - Full unit, integration, and coverage suites pass cleanly; `README.md` includes setup steps, screenshots, and coverage report.

## Output Format
Present a concise **Pass/Fail Summary Table** followed by specific findings (file + line range) and clear remediation steps for any `FAIL` item.
