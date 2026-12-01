---
id: US-4.4.1
story: US-4.4
sprint: 2
assignee: Ranvir S. Shergill
estimate_hours: 2
---

# Add an option to heart events a user is interested in

## Description

Serves US-4.4. Let signed-in users save or remove personal interest in an event
using a heart in its details popup. The implementation is already merged in
https://github.com/libobadi/ucsc-events-calendar/pull/38.
This follow-up supplies only the task file at the path requested by the
submission checker; it does not add or resubmit implementation code.

## Specs

- Show an interest button inside the existing event details popup for signed-in
  users. Guests see a prompt to sign in.
- Display an empty heart when the account has not saved the event and a filled
  heart when it has. Clicking saves or removes that account's interest.
- GET `/api/events/[id]/interest` restores saved state; PUT saves interest and
  DELETE removes it. Successful responses contain `{ interested: boolean }`.
- Store one relationship per user/event in `event_interests`, including
  `event_id`, `user_id` and `created_at`.
- Disable the control while loading or saving. Update the heart only after the
  server confirms success, and show an error with a retry path after failure.
- Keep interest separate from RSVP; saving a heart does not reserve a seat.

## Requirements

- Reuse Better Auth sessions, Supabase server access, existing event IDs and the
  event details popup without adding runtime dependencies.
- Authenticate every interest request and derive identity from the server
  session, never from a user ID supplied by the browser.
- Scope reads and removals to that account; repeated saves and removals must be
  harmless and must not create duplicate relationships.
- Use the supplied migration's composite primary key, event foreign key with
  cascading deletion, and restrictions on direct browser database access.
- Restore interest after reopening or refreshing an event. Changing accounts or
  events must discard the previous displayed state and cancel obsolete requests.
- Preserve event details, sharing and RSVP behavior.
- Provide keyboard operation, an accessible button name and `aria-pressed` state.

## Acceptance criteria

1. A signed-in user sees the correct saved or unsaved heart when opening an event.
2. Saving interest creates one user/event relationship and fills the heart only
   after server confirmation.
3. Reopening or refreshing the event restores that account's saved interest.
4. Removing interest clears that account's relationship and displayed heart.
5. Repeated requests do not duplicate hearts or modify another account's interest.
6. Guests see a sign-in prompt and unauthenticated API requests return 401.
7. Failed saves/removals preserve the last confirmed state and allow retry.
8. Account/event changes cancel old requests and display the correct new state.
9. Missing events return 404 and database failures return 500 without reporting success.
10. The control works by keyboard and is disabled during loading or saving.

## Tests

Implementation tests are included in the original code PR #38:
`tests/event-interest.route.test.ts`, `tests/event-interest.test.tsx` and
`tests/e2e/event-interest.spec.ts`. This follow-up PR changes only this task file.
