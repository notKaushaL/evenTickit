# Seatgrid — Design System & UI Specification

Source: Stitch project **Seatgrid Event Ticketing System** (`projects/7295798035080823298`) and **Seatgrid — Architectural Monochrome Design System**.

## 1. Aesthetic Principles & Elevation
- **Theme:** Light architectural monochrome inspired by Vercel Geist and Swiss print design.
- **Zero Heavy Shadows:** Hierarchy relies on tonal contrast (`#F5F4F0` paper canvas vs. `#FFFFFF` cards) and crisp `1px solid #DFDDD4` hairline borders (`#BDBAA9` on hover).
- **Restricted Color:** Saturated colors appear **only** inside compact status pills, inline status dots, inline error banners, and destructive confirmation actions.
- **Transitions:** `120ms ease-out` (`state-change`) for border/background/text states; `180ms cubic-bezier(0.2, 0, 0, 1)` (`surface-enter`) for modal entry.

## 2. Color Tokens

| Token | Hex / Value | Usage |
| :--- | :--- | :--- |
| `primary` | `#171717` | Primary ink, primary CTA fill, active nav underline |
| `on-primary` | `#FFFFFF` | Text/icons on primary CTA |
| `primary-hover` | `#2E2E2C` | Primary CTA hover fill |
| `surface` | `#F5F4F0` | Page canvas background, modal summary strip fill |
| `on-surface` | `#171717` | Headings, primary labels, table names |
| `surface-card` | `#FFFFFF` | Cards, modals, inputs, sticky navbar (`90%` opacity + backdrop blur) |
| `surface-muted` | `#EAE8E1` | Code/category/role pills, disabled button fill, table header (`60%` opacity) |
| `surface-tint` | `#FAF9F7` | Ticket-stub right panel, table row hover, secondary button hover |
| `on-surface-variant` | `#52524E` | Secondary body copy, metadata, table headers, inactive nav links |
| `muted-text` | `#6E6C64` | Placeholders, disabled text, count summaries, timestamps, strikethrough cancelled figures |
| `outline` | `#DFDDD4` | Default `1px` borders and horizontal dividers |
| `outline-hover` | `#BDBAA9` | Interactive card and secondary button hover borders |
| `outline-focus` | `#171717` | Input focus border and `focus-visible` ring |
| `dot-grid` | `#D6D4CC` | Radial `1px` dot pattern (`24px × 24px`) on auth screen and events hero band |
| `perforation` | `#D0CEC4` | `1px dashed` ticket-stub divider |
| `success` / `on-success` / `success-border` | `#ECFDF3` / `#166534` / `#BBF7D0` | `Confirmed` status pill |
| `warning` / `on-warning` / `warning-border` | `#FFFBEB` / `#92400E` / `#FDE68A` | Low-seat pill (`<= 10` left) and `#92400E` admin seat dot |
| `error` / `on-error` / `error-border` | `#FEF2F2` / `#991B1B` / `#FECACA` | `Sold Out` / `Cancelled` pills, inline error alert, `#991B1B` admin dot, delete/cancel hover tint |
| `destructive` / `on-destructive` | `#991B1B` / `#FFFFFF` | Destructive confirmation CTA (`Yes, Cancel`, `Delete`) |
| Modal backdrop | `rgba(23, 23, 23, 0.4)` | Dimmed overlay behind dialogs (`bg-[#171717]/40`) |

## 3. Typography (`Geist` + `Geist Mono`)
- **UI & Headings:** `"Geist", sans-serif` (weights `400`, `500`, `600`).
- **Tabular Data:** `"Geist Mono", monospace` with `tabular-nums` on **all** event codes, prices, dates/times, seat counts, booking IDs, and summary counters.

| Token | Font | Size / Line Height | Weight | Tracking | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `headline-lg` | Geist | `28px / 34px` | `600` | `-0.03em` | Page titles (`Upcoming Events`, `My Bookings`, `Manage Events`) |
| `headline-md` | Geist | `20px / 26px` | `600` | `-0.02em` | Auth card headings, booking/cancel modal titles, stub event title |
| `headline-sm` | Geist | `16px / 22px` | `600` | `-0.015em` | Navbar wordmark, event card titles, admin modal titles |
| `body-md` | Geist | `14px / 20px` | `400` | `0em` | Standard copy, form inputs, confirmation dialog copy |
| `body-sm` | Geist | `13px / 18px` | `400` | `0em` | Venues, helper hints, navbar user name, error banner text |
| `label-lg` | Geist | `14px / 20px` | `500` | `-0.01em` | Standard `h-9` button text, nav links, table event names |
| `label-md` | Geist | `12px / 16px` | `500` | `0em` | Form labels, table column headers, `h-8`/`h-7` compact button text |
| `label-sm` | Geist | `11px / 14px` | `500` | `0.02em` | Status pill labels (`Confirmed`, `Sold Out`, `Started`), micro uppercase field titles |
| `mono-lg` | Geist Mono | `18px / 24px` | `600` | `-0.02em` | Card/modal ticket price, booking total, admin stat bar numbers |
| `mono-md` | Geist Mono | `14px / 20px` | `500` | `0em` | Booking ID (`#BK-...`), quantity stepper input, table prices/seats |
| `mono-sm` | Geist Mono | `12px / 16px` | `500` | `0.02em` | Event date/time, seat count text, header item counters, price inputs |
| `mono-xs` | Geist Mono | `11px / 14px` | `500` | `0.04em` | Event codes, category tags, role pills, `N left` pill, `Booked on ...`, `+ Seats` |

## 4. Border Radii & Spacing Rules
- **Border Radii:**
  - `sm` (`4px`): Brand square icon mark (`20px × 20px` in navbar, `24px × 24px` on auth screen).
  - `DEFAULT` / `md` (`6px`): Buttons, inputs, selects, status pills, code/role badges, modal summary strips.
  - `lg` (`8px`): Auth cards, filter panel, event cards, stat cards, modals/dialogs, ticket-stub cards, table containers.
  - `full` (`9999px`): `6px × 6px` (`w-1.5 h-1.5`) status dots in the admin table.
- **Spacing Scale (`4px` grid):** `xs: 4px`, `sm: 8px`, `md: 12px`, `lg: 16px`, `xl: 24px`, `2xl: 32px`, `section: 40px`, `nav: 56px` (note: Stitch HTML uses these semantic spacing keys, equivalent to Tailwind `1`, `2`, `3`, `4`, `6`, `8`, `10`, `14`).
- **Page Container:** Centered `max-w-[1200px]`, horizontal padding `24px` (`px-6`), vertical section padding `32px` (`py-8`), `16px` grid gaps (`gap-4`), `24px` card/modal padding (`p-6`).

## 5. Status Pills & Badges
Base pill geometry: `inline-flex items-center px-2 py-1 rounded border` (`6px` radius).
- **Confirmed:** `bg-[#ECFDF3] border-[#BBF7D0] text-[#166534]` (`label-sm`).
- **Low Seats (`1–10` left):** `bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]` (`mono-xs tabular-nums`, e.g., `4 left`).
- **Sold Out / Cancelled:** `bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]` (`label-sm`).
- **Started:** `bg-[#EAE8E1] border-[#DFDDD4] text-[#52524E]` (`label-sm`).
- **Event Code Tag:** `bg-[#EAE8E1] text-[#52524E] px-2 py-1 rounded font-mono text-[11px] tabular-nums` (no border).
- **Role Badge:** `bg-[#EAE8E1] border border-[#DFDDD4] px-2 py-1 rounded font-mono text-[11px] uppercase` (`text-[#52524E]` for `USER`, `text-[#171717]` for `ADMIN`).
- **Admin Seat Dot:** `6px × 6px` circle inline before seat count (`#92400E` when `1–10`, `#991B1B` when `0`).

## 6. Layout & Component Specifications

### Sticky Top Navbar (`56px`)
- Full-width `sticky top-0 z-30 h-[56px] bg-[#FFFFFF]/90 backdrop-blur-md border-b border-[#DFDDD4]`.
- Inner `max-w-[1200px] h-full mx-auto px-6 flex items-center justify-between gap-4`:
  - **Left:** `20px × 20px` `#171717` square mark (`rounded-sm`) with `2×2` grid of `4px` `#FFFFFF` / `#FFFFFF/50` squares + `Seatgrid` (`headline-sm`).
  - **Center:** `h-full flex items-center gap-8` links (`Events`, `My Bookings`, plus `Admin` shown only for `ADMIN`). Active tab uses `text-[#171717] border-b-2 border-[#171717]`; inactive uses `text-[#52524E] hover:text-[#171717]`.
  - **Right:** User name (`body-sm`), role badge (`USER` / `ADMIN`), and `h-8` outlined `Logout` button (`bg-[#FFFFFF] border-[#DFDDD4] hover:border-[#BDBAA9]`).

### Auth Screens (`/login`, `/register`)
- Full-viewport centered `#F5F4F0` canvas with radial `#D6D4CC` `1px` dot-grid (`24px × 24px`).
- Brand lockup above card (`24px` geometric mark + `Seatgrid` `headline-md` + `EVENT TICKET BOOKING SYSTEM` `mono-xs`).
- Single centered `max-w-[400px]` `#FFFFFF` card per route (`border-[#DFDDD4] rounded-lg p-6`; shown side-by-side in Stitch only for preview), `h-9` inputs (`focus:border-[#171717]`), password visibility toggle inside right padding (`Minimum 8 characters` `body-sm` hint on `/register`), inline error alert (`bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]`), full-width `h-9` `#171717` submit CTA, and bottom route toggle link.

### Upcoming Events Dashboard & Event Cards (`/`)
- **Hero Search/Filter Band:** `bg-[#F5F4F0]` + dot-grid + `border-b border-[#DFDDD4]`. Title row (`Upcoming Events` `headline-lg` + `N EVENTS` `mono-sm`). Inside is a `#FFFFFF` filter card (`border-[#DFDDD4] rounded-lg p-4`):
  - Row 1 (12-col desktop grid): Event Name search (`col-span-4`, leading search icon), Venue (`col-span-3`), Category select (`All`, `Concert`, `Conference`, `Sports`, `Theatre`, `Workshop`, `Other` — `col-span-2`), Date `From` / `To` pair (`col-span-3`, 2-col split).
  - Row 2 (`pt-3 border-t border-[#DFDDD4]`): Price Range (`Min $` – `Max $`, `w-24 h-8`) on left; `Reset` ghost/muted button + `Search` (`h-8`) primary button on right.
- **Event Grid:** `grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch` inside `max-w-[1200px] px-6 py-8`.
- **Event Card (`rounded-lg p-6 border-[#DFDDD4] flex-col justify-between gap-4`):**
  - Header: `eventCode` badge (left) + uppercase `CATEGORY` (`mono-xs text-[#6E6C64]`, right) + title (`headline-sm`).
  - Metadata: `16px` muted icon + Venue (`body-sm`), Date/Time (`mono-sm`), and seat/status indicator.
  - Footer (`pt-3 border-t border-[#DFDDD4]`): Price (`mono-lg`, plus uppercase `FREE` tag when `$0.00`) and `h-9` CTA button.
  - **4 States:**
    1. **Available (`> 10` seats, upcoming):** Hover border `#BDBAA9`; `N seats left`; active `#171717` `Book` button.
    2. **Low Seats (`1–10` seats, upcoming):** Hover border `#BDBAA9`; amber `N left` pill; active `#171717` `Book` button.
    3. **Sold Out (`0` seats, upcoming):** Static border `#DFDDD4`; crimson `Sold Out` pill + muted `0 seats left`; muted price (`#6E6C64`); disabled `Sold Out` button (`bg-[#EAE8E1] text-[#6E6C64] border-[#DFDDD4] cursor-not-allowed`).
    4. **Started (`dateTime <= now`):** Static border `#DFDDD4`; neutral `Started` pill; muted price (`#6E6C64`); disabled `Unavailable` button (`bg-[#EAE8E1] text-[#6E6C64] border-[#DFDDD4] cursor-not-allowed`).

### Book Tickets Modal
- Centered dialog (`max-w-[440px] bg-[#FFFFFF] border-[#DFDDD4] rounded-lg p-6 gap-4`) over `rgba(23, 23, 23, 0.4)` backdrop.
- **Header:** `eventCode` badge above `event.name` (`headline-md`), `32px × 32px` outlined close button (`border-[#DFDDD4] rounded`).
- **Summary Strip:** Compact 2×2 grid (`bg-[#F5F4F0] border-[#DFDDD4] rounded p-3 gap-2`): Venue, Date & Time (top row); Unit Price, Availability (`N seats available`) separated by `border-t border-[#DFDDD4]`.
- **Quantity Stepper:** `Tickets` label (`label-lg`) + unified bordered stepper (`h-9 rounded border-[#DFDDD4]`): `36px` `-` button, `48px` centered numeric input (`mono-md`), `36px` `+` button clamped `[1, seatsAvailable]`.
- **Live Total (`pt-3 border-t border-[#DFDDD4]`):** `{qty} × ${price}` subtotal line (`mono-sm text-[#52524E]`), `Total` line (`pt-2 border-t border-[#DFDDD4]`, `label-lg` + `mono-lg`), and note `"Price is locked at the time of booking."` (`body-sm text-[#6E6C64]`).
- **Footer (`pt-3 border-t border-[#DFDDD4] flex justify-end gap-2`):** Secondary `Cancel` + Primary `Confirm Booking` (`h-9`).

### Ticket-Stub Booking Card & Cancel Dialog (`/bookings`)
- Header (`pb-4 border-b border-[#DFDDD4]`): `My Bookings` (`headline-lg`), subtitle, and right-aligned status counts (`N CONFIRMED · N CANCELLED` in `mono-sm uppercase`).
- Vertical stack (`gap-4`) of 2-column ticket-stub cards (`bg-[#FFFFFF] border-[#DFDDD4] rounded-lg overflow-hidden grid grid-cols-1 md:grid-cols-[1fr_280px]`):
  - **Left Panel (`p-6 flex-col justify-between gap-3`):** `Confirmed` / `Cancelled` pill + `eventCode` badge, event title (`headline-md`), venue + event `dateTime`, and bottom footer (`pt-2 border-t border-[#DFDDD4]`) showing `Booked on <timestamp>` (`mono-xs text-[#6E6C64]`).
  - **Right Stub Panel (`bg-[#FAF9F7] border-t md:border-t-0 md:border-l border-dashed border-[#D0CEC4] p-6 flex-col justify-between gap-3`):**
    - `BOOKING ID` (`label-sm uppercase`) + formatted ID (`mono-md`; `text-[#171717]` when `CONFIRMED`, `text-[#6E6C64]` when `CANCELLED`).
    - Ticket count (`body-sm`) + total (`mono-lg`). For `CANCELLED`, both apply `text-[#6E6C64] line-through`.
    - **Bottom Slot (3 states):**
      1. `CONFIRMED` + upcoming: Full-width `h-9` outlined `Cancel Booking` button (`hover:border-[#FECACA] hover:text-[#991B1B] hover:bg-[#FEF2F2]`).
      2. `CANCELLED`: Muted `mono-xs uppercase` status label (no button).
      3. `CONFIRMED` + past/started: Muted `body-sm` `Event completed` (no button).
- **Cancel Confirmation AlertDialog (`max-w-[400px]`):** `Cancel this booking?`, seat-restoration message citing booking ID, `Keep Booking` secondary button + `Yes, Cancel` destructive `#991B1B` button.

### Admin Event Management (`/admin`)
- **Header:** `Manage Events` (`headline-lg`) + `+ New Event` primary button (`h-9`).
- **4-Column Stat Bar:** `grid-cols-2 lg:grid-cols-4 gap-4` (`Total Events`, `Upcoming`, `Open Seats`, `Sold Out`), each `#FFFFFF` card `border-[#DFDDD4] rounded-lg p-4` with `label-md` title and `mono-lg` count.
- **Events Table (`bg-[#FFFFFF] border-[#DFDDD4] rounded-lg overflow-x-auto`):**
  - Header (`bg-[#EAE8E1]/60 border-b border-[#DFDDD4]`): `Code`, `Event Name`, `Venue`, `Category`, `Date & Time`, `Price` (right), `Seats` (right), `Actions` (right); cells `px-4 py-3`.
  - Rows (`divide-y divide-[#DFDDD4] hover:bg-[#FAF9F7]`): `Code` (`mono-sm text-[#52524E]`), `Event Name` (`label-lg text-[#171717]`), `Venue` (`body-sm text-[#52524E]`), `Category` (`mono-xs uppercase` muted tag), `Date & Time` (`mono-sm text-[#52524E]`), `Price` (`mono-md text-right`), `Seats` (`mono-md text-right` with inline `6px` amber/crimson dot when `1–10` / `0`), and `Actions` (`gap-1` row of `h-7 px-2` outlined buttons: `+ Seats` in `mono-xs`, `Edit` in `label-md`, and `Delete` in `label-md text-[#52524E]` with crimson hover border/text `#FECACA` / `#991B1B`).
- **Admin Modals (`bg-[#FFFFFF] border-[#DFDDD4] rounded-lg p-6`):**
  - **New / Edit Event:** `h-8` fields for `Event Code` (uppercase `mono-sm` + `"Auto-uppercased on save"` hint), `Event Name`, `Venue`, 2-col `Category` + `Date & Time`, 2-col `Ticket Price ($)` + `Seats Available`, footer `Cancel` + `Save Event` (`h-8`).
  - **Add Seats:** `#F5F4F0` summary box (`event.name` + `Current seats: N`), `Seats to add` integer input (`h-9`, `min="1"`), live `Updated total` preview (`N seats`), footer `Cancel` + `Add Seats` (`h-8`).
  - **Delete Event Confirmation:** Prompt referencing `eventCode` and `"Events with existing bookings cannot be deleted."`, footer `Cancel` + destructive `#991B1B` `Delete` (`h-8`).

## 7. View State Requirements
Every route (`/`, `/bookings`, `/admin`, `/login`, `/register`) must render explicit:
- **Loading states:** Monochrome `#EAE8E1`/`#FFFFFF` bordered skeleton placeholders matching card/table geometry.
- **Empty states:** Clean `#FFFFFF` `1px` `#DFDDD4` bordered empty panel with clear explanation and reset/action CTA.
- **Error states:** Inline `#FEF2F2` / `#FECACA` / `#991B1B` alert slot with actionable message and retry option when applicable.
