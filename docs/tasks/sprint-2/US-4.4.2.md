---
id: US-4.4.2
story: US-4.4
sprint: 2
assignee: Ranvir S. Shergill
estimate_hours: 2
---

# Add a page to the menu for viewers to see past events

## Description

Serves US-4.4. Let viewers browse completed campus events from the side menu
and open their details. The implementation is already merged in
https://github.com/libobadi/ucsc-events-calendar/pull/37.
This follow-up supplies only the task file at the path requested by the
submission checker; it does not add or resubmit implementation code.

## Specs

- Add a Past Events menu link opening `/past-events`, available without sign-in.
- Load completed events through GET `/api/past-events`.
- Include events whose end time is before or exactly at the server timestamp.
  When there is no end time, use the start time instead.
- Exclude future events and events with a future end time.
- List completed events newest first by start time, then event ID for ties.
- Show each event's title, Pacific start date/time and location, with a fallback
  for missing locations. Selecting a row opens the existing event details popup.
- Display loading, empty and failure states, including a retry action.

## Requirements

- Reuse the existing events table, Supabase server client, header, menu and
  details popup. Require no database migration or new runtime dependencies.
- Allow viewers, posters and guests to browse all completed events, rather than
  only personal RSVP history.
- Determine completion on the server, independently of the browser's clock.
- Read successive database pages so response limits do not omit older events.
- Preserve menu navigation, keyboard-accessible controls and mobile layout.
- Cancel pending requests when leaving the page and ignore obsolete responses.
- Keep the calendar, Your Events and existing event details behavior working.

## Acceptance criteria

1. The menu's Past Events link opens `/past-events` without requiring sign-in.
2. Completed events, including events ending exactly now, appear newest first.
3. Events with no end time are included once their start time has been reached.
4. Future and ongoing events with future end times remain excluded.
5. Rows show the correct title, Pacific date/time and location or placeholder.
6. Selecting and closing an event opens and dismisses the matching details popup.
7. An empty archive shows a clear empty message; failed loads show an error and
   can be retried successfully.
8. Events beyond one database response limit remain available in the archive.
9. Viewers can use the header/menu to navigate back to the calendar.
10. The list fits a mobile screen and navigation cancels pending requests.

## Tests

Implementation tests are included in the original code PR #37:
`tests/past-events.route.test.ts`, `tests/past-events.page.test.tsx` and
`tests/e2e/past-events.spec.ts`. This follow-up PR changes only this task file.
