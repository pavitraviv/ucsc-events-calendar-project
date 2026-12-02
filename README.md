# UCSC Events Calendar

A website where UCSC students can find campus events in one calendar, filter them, get directions on a map, RSVP, share events, and mark events they are interested in. Approved campus organizations ("posters") can create and manage events.

**Team:** Linse Bobadilla, Angelica Marie Manigque, Cody Pham, Pavitra Vivekanandan, Ranvir Shergill

## Features

- Month and week calendar of campus events, with an event details popup
- Filters by college, event type, and provisions
- Map with directions to the event location (Leaflet)
- Request form to ask for an event listing, and a feedback form
- Sign-in with a UCSC Google account (`@ucsc.edu` only)
- Poster accounts: organizations request posting access, and an admin approves them
- RSVPs with optional limits, and a guest list for posters
- Heart (interested) events, plus Past Events and Your Events pages
- Shareable event links (`/?event=<event ID>`), no sign-in needed to view

## Tech stack

Next.js (React 19, TypeScript, Tailwind CSS), FullCalendar, Leaflet, Supabase (events, RSVPs, organizations), Better Auth with PostgreSQL (accounts and sessions), Vitest and Playwright for tests.

## Requirements

- Node.js 20 or newer and npm
- A Supabase project (database for events and related tables)
- A PostgreSQL database for Better Auth (`DATABASE_URL`)
- A Google OAuth client (for UCSC sign-in)

## Installation

```bash
git clone https://github.com/libobadi/ucsc-events-calendar.git
cd ucsc-events-calendar
git checkout release
npm ci
```

## Configuration

Create a file named `.env.local` in the project root (it is git-ignored, so secrets are never committed):

```
SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
DATABASE_URL=postgres://...
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
BETTER_AUTH_SECRET=...
BETTER_AUTH_URL=http://localhost:3000
```

Database setup:

1. Create the tables used by the app in Supabase: `events`, `rsvps`, `event_requests`, `flyers`, `poster_requests`, `organizations`, `organization_contacts`, and `event_interests`.
2. Run `supabase/migrations/202611270001_event_interests.sql` once in the Supabase SQL editor to create `event_interests`.
3. Load the student organization list: `node --env-file=.env.local scripts/load-orgs.mjs` (reads `organizations.json`; safe to re-run).

## Running the app

```bash
npm run dev
```

Open http://localhost:3000. For a production build, run `npm run build` and then `npm start`.

**Try it without a database or login:** with `npm run dev` running, open http://localhost:3000/preview to click a sample event and see the details popup. These sample events are development-only and are not saved.

## Running the tests

```bash
npm test                      # unit, component, and API route tests (Vitest)
npx playwright install chromium   # once
npm run test:e2e              # browser tests (Playwright)
```

The browser tests use a local fake data service on port 4400 and the app on port 3000, so no real Supabase credentials are needed and no real data is changed. Stop anything running on those ports first.

## Project structure

```
src/app/          Pages and API routes (calendar, request, feedback, past-events, your-events, posting requests)
src/lib/          Auth, Supabase client, RSVP logic, role resolution
scripts/          scrape-orgs.mjs, load-orgs.mjs, promote.mjs
supabase/         SQL migrations
tests/            Vitest tests; tests/e2e has Playwright tests
docs/             Project documentation (see below)
```

## Documentation

- `docs/scrum/`: release plan, sprint plans, sprint reports, test plan/ report
- `docs/tasks/`: per-task specs and code-review walkthroughs for each sprint
- User guide and design documents: see `docs/`

## Dependencies

All dependencies and versions are listed in `package.json` and locked in `package-lock.json`. Main runtime libraries: next, react, react-dom, @fullcalendar/react, @fullcalendar/interaction, leaflet, react-leaflet, @supabase/supabase-js, better-auth, pg, better-sqlite3, temporal-polyfill.
