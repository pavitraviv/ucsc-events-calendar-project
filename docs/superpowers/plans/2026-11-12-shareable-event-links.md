# Shareable Event Links Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Copy an event URL and open its details directly for any visitor.

**Architecture:** Reuse EventDetails for the copy control. Load shared events independently of the calendar filters through a public GET handler; cancel pending requests when the page unmounts.

**Tech Stack:** Next.js 16, React 19, Supabase; Vitest and Testing Library for tests, Playwright for browser verification.

**Spec:** `docs/tasks/sprint-3/US-3.2.1.md`

## Global Constraints
- Preserve the approved spec and base commit, existing write permissions, and existing event formatting.
- No new runtime dependencies or database tables.
- Prefix task tests with `US-3.2.1`; cover every acceptance criterion.

## Review Focus
- Invalid numeric/UUID IDs must return 404 rather than a database error.
- Database failures must not expose internal error details.
- Clipboard denial must leave a selectable manual link.
- Delayed or cancelled requests must not reopen a dismissed event.
- Shared links must work independently of saved mode, calendar dates, and filters.

## Task 1: Public event lookup
- [x] Add Vitest configuration and a test command.
- [x] Write failing handler tests for public success, missing/invalid IDs, database errors and thrown failures, and unchanged write permissions.
- [x] Add GET to `src/app/api/events/[id]/route.ts`, selecting public fields only; preserve PATCH and DELETE.
- [x] Run handler tests and confirm passing results.

## Task 2: Copy link
- [x] Write failing `EventDetails` tests for successful copy, pending feedback, failure/unavailable fallback, encoded IDs, and keyboard/status behavior.
- [x] Add copy state and handler to `src/app/EventDetails.tsx`; construct the URL from the origin and event ID when clicked.
- [x] Run popup tests and confirm passing results.

## Task 3: Open shared event and verify
- [x] Write failing page tests for signed-out direct opening/remount, loading, empty query, 404, failed requests, and ordinary calendar visits.
- [x] In `src/app/page.tsx`, load `?event=` independently of the calendar list; show status messages and open EventDetails keyed by ID. Remove the event query when the popup closes.
- [x] Run the complete suite, TypeScript, lint, and production build; identify any pre-existing failures separately.
- [x] Use Playwright to verify copy, refresh, missing links, keyboard interaction, and mobile layout. Browser plugin not available, so use regular Playwright.
- [x] Review the diff against all acceptance criteria and report results. Do not merge, tag done, or push implementation without a user request.

## Execution notes
The user approved the task specification and requested implementation in this session. Continue inline without another approval gate. Keep the existing task branch to preserve the required spec-first history.

Verification: 24 unit/component tests and 3 browser tests passed; TypeScript passed. Lint reproduces a pre-existing calendar effect error and warnings. Production build remains blocked by a Turbopack CSS worker failing to bind a local port, even after escalation. Browser verification used local fixture data because Supabase credentials are absent.

Review: A reviewer found delayed requests could reopen dismissed details. Added a failing regression test, cancelled requests on dismissal, and confirmed 24 tests pass. Follow-up review found no further actionable issues.
