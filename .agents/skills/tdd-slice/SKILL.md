---
name: tdd-slice
description: >-
  Execute one backend TDD milestone from docs/PROGRESS.md following strict
  Red -> Green -> Refactor checkpoints with commit messages and progress updates.
---

# TDD Slice Workflow

Use this skill when implementing a single backend milestone (Milestones 1–10) from `docs/PROGRESS.md`.

## Procedure

1. **Read Context**
   - Read `AGENTS.md`, `docs/SPEC.md`, and `docs/PROGRESS.md`.
   - Identify the target milestone row, its routes, business rules, validation rules, error codes, and transaction requirements.
   - Do not start multiple milestones at once.

2. **Plan Tests**
   - List 3–6 focused test cases covering the happy path, validation/auth edge cases, and business/concurrency rules.

3. **RED Phase**
   - Write the smallest failing unit and/or integration test(s) under `backend/tests/`.
   - Run Vitest and verify the new test(s) fail for the expected reason. Show the failing output.
   - **Never weaken a valid failing test to make broken code pass.**
   - **STOP** and print a ready-to-run Conventional Commit message:
     ```text
     test(<scope>): add failing tests for <milestone>


     Co-authored-by: Antigravity <antigravity@users.noreply.github.com>
     ```
   - Wait for the user to confirm the commit before proceeding to GREEN.

4. **GREEN Phase**
   - Implement the minimal production code to pass the failing test(s) while preserving strict layering (`routes -> controller -> validator -> service -> repository`), zero Express imports in services, centralized `AppError` handling, and atomic `prisma.$transaction` blocks where required.
   - Run Vitest and confirm all tests pass. Show the passing output.
   - **STOP** and print a ready-to-run Conventional Commit message:
     ```text
     feat(<scope>): implement <milestone>


     Co-authored-by: Antigravity <antigravity@users.noreply.github.com>
     ```
   - Wait for the user to confirm the commit before proceeding to REFACTOR.

5. **REFACTOR Phase & Progress Update**
   - Clean up only real duplication, naming, or layering issues (if needed) while keeping all tests green.
   - Re-run Vitest and confirm everything remains green.
   - Update the milestone row in `docs/PROGRESS.md` (`Status` -> `Done`, `Tests` count/summary, `Notes`).
   - **STOP** and print a ready-to-run Conventional Commit message (`refactor:` or `docs:` / `chore:`):
     ```text
     refactor(<scope>): tidy <milestone> and update progress


     Co-authored-by: Antigravity <antigravity@users.noreply.github.com>
     ```
