# Seatgrid — Agent Guidelines

## Stack
- **Backend:** Node.js, TypeScript, Express, Zod, PostgreSQL (local dev + test DBs), Prisma ORM v7 (`@prisma/adapter-pg` + `pg`), Vitest + Supertest.
- **Frontend:** React, Vite, TypeScript, Tailwind CSS, shadcn/ui.

## Source of Truth & Scope
- Always read `docs/SPEC.md`, `docs/PROGRESS.md`, and (for frontend work) `DESIGN.md` before making edits.
- If anything conflicts or is ambiguous, ask the user instead of inventing rules.
- Work on **one milestone at a time** from `docs/PROGRESS.md`.

## Strict Backend TDD Workflow (Red -> Green -> Refactor)
1. **RED:** Write the smallest failing test first, run Vitest, and show the failing output. Never weaken a valid failing test to make broken code pass.
2. **GREEN:** Write the minimal production code required to make the failing test(s) pass, and show the passing output.
3. **REFACTOR:** Clean up only genuine duplication or naming issues while keeping all tests green, then re-run tests.

### Commit Checkpoints
- **STOP after each RED, GREEN, and REFACTOR step.**
- Print a ready-to-run Conventional Commit message using one of `test:`, `feat:`, `refactor:`, `fix:`, `docs:`, `chore:` and containing **two blank lines** before the trailer:

```text
<type>: <concise summary>


Co-authored-by: Antigravity <antigravity@users.noreply.github.com>
```

## Backend Architecture & Guardrails
- Follow strict layering: `routes -> controller -> validator (Zod) -> service -> repository`.
- Keep controllers thin (HTTP parsing/status codes only).
- Services must contain **zero Express imports** and accept repository interfaces via constructor injection.
- Never return `passwordHash` or raw Prisma errors; use centralized `AppError` classes and the error-handling middleware.
- **Concurrency:** Booking and cancellation must execute inside atomic `prisma.$transaction` blocks with conditional database updates.
- **Auth safety:** Public signup can never assign `ADMIN`.

## Frontend Standards
- Minimalist monochrome theme: `#F5F4F0` canvas, `#FFFFFF` cards, `#EAE8E1` muted surface, `1px` `#DFDDD4` borders, `#171717` ink/CTA, Geist Sans + Geist Mono.
- Reuse shadcn/ui primitives from `src/components/ui/`.
- Keep all network calls in a typed HTTP client under `src/api/`.
- Render explicit loading, empty, and error states for every view.
