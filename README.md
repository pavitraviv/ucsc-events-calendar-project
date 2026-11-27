This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Past Events (US-4.4 task 2)

Open **Menu → Past Events** to browse completed campus events, newest first.
Click a row to open the existing details popup. This page uses the existing
events table and needs no migration. See the [coding-review walkthrough](docs/tasks/sprint-4/US-4.4.2.md).

## Event details

Click an event in either the month or week calendar to see its title,
description, location, date, and start/end times. Times use the UCSC campus
time zone (America/Los_Angeles), including daylight saving time. Missing
descriptions and locations display a placeholder.

Close the popup using the close button, the Escape key, or by clicking the
dimmed background. Keyboard focus stays inside the popup while it is open.

To check this feature locally:

During `npm run dev`, the main calendar includes "Test Event: Campus Game Night"
on November 6, 2026, from 6–8 PM Pacific. You can click it even if the events API
is unavailable. This sample is not saved to the database or shown in production.

Without database or login settings, run `npm run dev` and open
http://localhost:3000/preview. Click the sample event to try the same details
popup used by the calendar. This preview page is only available in development;
it does not load or save real events.

To test with real calendar events:

1. Run `npm ci` and configure the project's existing database/auth environment variables.
2. Run `npm run dev` and open http://localhost:3000.
3. Click an event in both Month and Week views and compare the details with the saved event.
4. Check an event with no description, an event without an end time, and an event spanning midnight.
5. Check the close button, Escape, background click, keyboard focus, and a narrow mobile viewport.

## Sharing events

Open a saved event's details and choose **Copy link**. Paste the link into a
message or social post. Opening or refreshing `/?event=<event ID>` shows that
event without requiring sign-in. If the browser blocks clipboard access, the
popup provides a link you can select and copy manually.

Shared links need events saved in Supabase. The development-only sample event
and `/preview` sample are not saved and do not have working public links.
Local links work only while your local server is running; use your deployed
site's links when sharing with others.

Run the task's component and endpoint tests with `npm test`. To run browser
tests, install Chromium once and then run:

```bash
npx playwright install chromium
npm run test:e2e
```

Browser tests start local servers on ports 3000 and 4400. They use a local test
data service and placeholder settings, so no Supabase credentials are needed
and no team data is changed. Stop any existing server on those ports first.
Testing real saved events requires `SUPABASE_URL` and
`SUPABASE_SERVICE_ROLE_KEY` in your local environment.

## Event interest hearts (US-4.4 task 1)

Signed-in users can save or remove interest from event details, independently
of RSVP. Before using hearts, run
`supabase/migrations/202611270001_event_interests.sql` once in Supabase, unless
already applied. See [setup and the coding-review walkthrough](docs/tasks/sprint-4/US-4.4.1.md).

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
