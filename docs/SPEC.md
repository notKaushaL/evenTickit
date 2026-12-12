# Seatgrid — Technical Specification

Seatgrid is a full-stack Event Ticket Booking System built with Express, TypeScript, PostgreSQL, Prisma ORM v7, React, Vite, Tailwind CSS, and shadcn/ui.

## 1. Roles & Authentication
- **Roles:**
  - `USER`: Self-registers via `POST /api/auth/register`. Public signup must never assign `ADMIN`.
  - `ADMIN`: Provisioned via idempotent seed script (`prisma/seed.ts`) using `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` environment variables.
- **Passwords & Tokens:**
  - Passwords hashed with `bcryptjs` (minimum 8 characters on registration).
  - Stateless Bearer JWT (`Authorization: Bearer <token>`).
- **Access Control:**
  - `GET /api/health`, `POST /api/auth/register`, and `POST /api/auth/login` are public.
  - All `/api/events/*` and `/api/bookings/*` routes require a valid JWT (`401` if missing or invalid).
  - Admin-only routes return `403` when called by a `USER`.

## 2. Data Model (PostgreSQL / Prisma v7)

### Enums
- `Role`: `USER`, `ADMIN`
- `EventCategory`: `CONCERT`, `CONFERENCE`, `SPORTS`, `THEATRE`, `WORKSHOP`, `OTHER`
- `BookingStatus`: `CONFIRMED`, `CANCELLED`

### Models
- **User**
  - `id`: `UUID` (Primary Key, `@default(uuid())`)
  - `name`: `String`
  - `email`: `String` (`@unique`)
  - `passwordHash`: `String`
  - `role`: `Role` (`@default(USER)`)
  - `createdAt`: `DateTime` (`@default(now())`)
- **Event**
  - `id`: `UUID` (Primary Key, `@default(uuid())`)
  - `eventCode`: `String` (`@unique`)
  - `name`: `String`
  - `venue`: `String`
  - `category`: `EventCategory`
  - `dateTime`: `DateTime`
  - `ticketPrice`: `Decimal(10, 2)`
  - `seatsAvailable`: `Int`
  - `createdAt`: `DateTime` (`@default(now())`)
  - `updatedAt`: `DateTime` (`@updatedAt`)
  - Indexes on `dateTime` and `category`
- **Booking**
  - `id`: `UUID` (Primary Key, `@default(uuid())`)
  - `userId`: `UUID` (FK -> `User.id`, `onDelete: Restrict`)
  - `eventId`: `UUID` (FK -> `Event.id`, `onDelete: Restrict`)
  - `tickets`: `Int`
  - `totalPrice`: `Decimal(10, 2)`
  - `bookedAt`: `DateTime` (`@default(now())`)
  - `status`: `BookingStatus` (`@default(CONFIRMED)`)
  - Indexes on `userId` and `eventId`

### Serialization Rules
- `Decimal` fields (`ticketPrice`, `totalPrice`) are calculated server-side using Prisma `Decimal` and serialized as JSON numbers.
- All timestamps (`createdAt`, `updatedAt`, `dateTime`, `bookedAt`) are serialized as ISO-8601 UTC strings.
- User objects in API responses always omit `passwordHash`.

## 3. REST API Contract

> **Route Order:** Mount `GET /api/events/search` **before** any `/api/events/:id` route so `"search"` is never parsed as `:id`.

| Method & Path | Access | Request Body / Query | Success Response | Error Codes |
| :--- | :--- | :--- | :--- | :--- |
| `GET /api/health` | Public | — | `200 { status: "ok" }` | — |
| `POST /api/auth/register` | Public | `{ name, email, password (min 8) }` | `201 { token, user }` | `400`, `409` |
| `POST /api/auth/login` | Public | `{ email, password }` | `200 { token, user }` | `400`, `401` |
| `POST /api/events` | Admin | `{ eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable }` | `201 { event }` | `400`, `401`, `403`, `409` |
| `GET /api/events` | Auth | Upcoming (`dateTime > now`), sorted `dateTime ASC` | `200 { events }` | `401` |
| `GET /api/events/search` | Auth | `?name=&venue=&category=&from=&to=&minPrice=&maxPrice=` | `200 { events }` | `400`, `401` |
| `PUT /api/events/:id` | Admin | Updatable event fields | `200 { event }` | `400`, `401`, `403`, `404`, `409` |
| `DELETE /api/events/:id` | Admin | — | `204` (empty body) | `401`, `403`, `404`, `409` |
| `POST /api/events/:id/book` | Auth | `{ tickets }` | `201 { booking }` | `400`, `401`, `404`, `409` |
| `POST /api/events/:id/add-seats` | Admin | `{ seats }` | `200 { event }` | `400`, `401`, `403`, `404` |
| `GET /api/bookings/me` | Auth | Includes `event` summary, sorted `bookedAt DESC` | `200 { bookings }` | `401` |
| `POST /api/bookings/:id/cancel` | Auth | — | `200 { booking }` | `401`, `403`, `404`, `409` |

### Standard Error Response
All errors are handled centrally and returned in this shape:
```json
{
  "error": {
    "code": "STRING_ERROR_CODE",
    "message": "Human-readable explanation",
    "details": null
  }
}
```
Raw Prisma errors must never be leaked to clients.

## 4. Business & Validation Rules
- **Event Code:** Trim and uppercase `eventCode` on create and update (e.g., `conf-01` -> `CONF-01`). Reject duplicates with `409`; allow updating an event while keeping its own `eventCode`.
- **Event Fields:** `ticketPrice >= 0`, `seatsAvailable` is an integer `>= 0`, `category` is matched case-insensitively against `EventCategory`. `POST /api/events` rejects `dateTime <= now` with `400`.
- **Search (`GET /api/events/search`):**
  - `name` and `venue` perform case-insensitive `contains` matching.
  - `category` matches exact `EventCategory` enum (validated case-insensitively; `400` if invalid).
  - Return `400` if `from > to` or `minPrice > maxPrice`.
  - Default to upcoming events only (`dateTime > now`) when neither `from` nor `to` is provided.
- **Delete Event (`DELETE /api/events/:id`):** Return `409` if any booking references the event.
- **Book Tickets (`POST /api/events/:id/book`):**
  - `tickets` must be a safe integer `>= 1` (`400` otherwise).
  - Reject missing event (`404`), past/started event (`409`), or `tickets > seatsAvailable` (`409`).
  - Inside `prisma.$transaction`, execute a conditional `event.updateMany` matching `id`, `dateTime > now`, and `seatsAvailable >= tickets` to decrement `seatsAvailable`.
  - If `count === 0`, inspect event state and return the exact `404` or `409` reason.
  - Snapshot `totalPrice = ticketPrice * tickets` (using Prisma `Decimal`) and create booking with `status = CONFIRMED`.
- **Add Seats (`POST /api/events/:id/add-seats`):**
  - `seats` must be a safe integer `>= 1` (`400` otherwise).
  - Atomically increment `seatsAvailable` (`404` if event does not exist).
- **Cancel Booking (`POST /api/bookings/:id/cancel`):**
  - Return `404` if booking is missing, `403` if caller is not the booking owner, and `409` if already `CANCELLED` or `event.dateTime <= now`.
  - Inside `prisma.$transaction`, conditionally update booking where `id`, `userId`, and `status = CONFIRMED` to `CANCELLED`.
  - Only increment `event.seatsAvailable` when `count === 1` (otherwise return `409`).

## 5. Frontend Routes & Views
- `/login`: Email/password sign-in form; redirects to `/` on success.
- `/register`: Self-registration form (`name`, `email`, `password` min 8); signs in and redirects to `/`.
- `/`: Upcoming events list with search/filter bar and a Book modal displaying live calculated total; Book button is disabled when sold out (`seatsAvailable === 0`) or started (`dateTime <= now`).
- `/bookings`: Current user's bookings displayed as ticket-stub cards with a dashed vertical divider; Cancel confirmation button shown/enabled only when `status === "CONFIRMED"` and before event start.
- `/admin`: Admin-only route displaying events table and modals to add, edit, delete events, and add seats.

## 6. Repository Structure

```text
.
├── .agents/
│   ├── mcp_config.json
│   └── skills/
│       ├── final-review/SKILL.md
│       └── tdd-slice/SKILL.md
├── AGENTS.md
├── DESIGN.md
├── docs/
│   ├── PROGRESS.md
│   └── SPEC.md
├── backend/
│   ├── prisma/
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── events/
│   │   │   └── bookings/
│   │   ├── errors.ts
│   │   ├── app.ts
│   │   └── server.ts
│   └── tests/
│       ├── unit/
│       └── integration/
└── frontend/
    └── src/
        ├── api/
        ├── components/ui/
        ├── context/
        └── pages/
```
