---
id: US-4.4.2
story: US-4.4
sprint: 4
assignee: Ranvir S. Shergill
estimate_hours: 1
---

# Task 2: Add Past Events to the viewer menu

## Description

Serves US-4.4. Add a page to the menu so viewers can see past events.
Viewers, posters and guests can browse completed events from the side menu.
This PR works independently of Task 1 (event hearts), uses existing events,
and does not require a database migration.

## Specs

- Add a public `/past-events` page and a "Past Events" link to the existing menu.
- Retrieve completed events through GET `/api/past-events`.
- Include events with `end_time <= now`. If the end time is null, include the
  event when `start_time <= now`. Exclude events with a future end time.
- Order events by start time descending and event ID descending for ties.
- Display each event's title, start date/time in Pacific time, and location,
  with a placeholder when location is missing.
- Clicking an event opens the existing event details popup.
- Show loading, empty and error states, including a retry button on failure.

## Requirements

- Use the existing events table, Supabase server client, header, menu and details
  component. Add no database migration or runtime dependencies.
- Allow guests, viewers and posters to browse the page without signing in.
- Determine event completion using the server timestamp, not the browser clock.
- Include all completed events rather than only the user's RSVP history.
- Read successive database pages using the actual returned row count and total
  count so response-size caps do not silently truncate the archive.
- Keep menu links usable from the new page and support narrow mobile screens.
- Cancel pending page requests on navigation and prevent late state updates.
- Preserve the existing calendar, Your Events, and event details behavior.

## Acceptance criteria

1. The menu includes a "Past Events" link that opens `/past-events` for guests,
   viewers and posters.
2. Events ending before or exactly at the server timestamp appear in the list.
3. An event without an end time appears when its start time has passed or is
   exactly at the server timestamp.
4. Future events and ongoing events with future end times do not appear.
5. Events appear newest first by start time, with a stable ID ordering for ties.
6. Each row shows its title, Pacific start date/time and location or placeholder;
   selecting it opens the matching details popup, which can be closed.
7. The header and menu remain available, and the viewer can navigate back to
   the calendar and other existing menu pages.
8. An empty successful response shows "No past events yet." A failed request
   shows an error and "Try again" button; retry can load the list successfully.
9. Events beyond a single database response limit remain included in the archive.
10. The list fits a mobile viewport without horizontal overflow, and leaving the
    page cancels its pending request.

## Frontend-to-backend workflow

1. `SideMenu.tsx` links to `/past-events`.
2. The page reuses `PageHeader` and requests GET `/api/past-events` on mount.
3. The API compares events against one server timestamp: an event qualifies
   when `end_time <= now`, or when its end is null and `start_time <= now`.
   Ongoing events with future end times are excluded; exactly-ended events count.
4. Supabase sorts by start time descending, then event ID descending for ties.
   Successive ranges, the actual response size and total count prevent database
   row caps from hiding older events.
5. React renders title, location and Pacific date/time. UTC comparisons determine
   completion; timezone formatting only changes the displayed label.
6. Selecting a row sets `selectedEvent`, opening the existing `EventDetails`
   dialog. Closing clears that state. The page does not depend on heart controls.

Loading has a visible message. An empty successful response (`200`, `[]`) shows
“No past events yet.” A failure (`500`) shows an error and retry button.
An AbortController cancels pending work after navigation. The page refreshes
when visited or retried rather than polling. All completed events are shown,
not just events the viewer RSVPed to.

## Verification

Run `npm test` and `npx tsc --noEmit`. Archive tests cover time-filter construction,
ordering, empty/error responses, lower database row caps, loading, retry, menu
links, details opening/closing and request cancellation.
`tests/e2e/past-events.spec.ts` exercises the page with the real archive API and
Supabase client against the local data fixture, checking desktop/mobile layouts.
No live credentials are required for automated tests. Live testing is left to
the requester. Existing lint errors and the directions browser test remain
outside this task.

The stale Your Events test expectation is corrected to match existing “Events
You've…” wording. Task 1 includes the identical correction so either PR passes
unit tests independently; this does not change Your Events behavior.
