---
id: US-3.3-T-2
story: US-3.3
sprint: 3
assignee: Pavitra Vivekanandan
estimate_hours: 2
---

# Let a poster edit their own event from the calendar

## Description
Serves US-3.3 (posters can manage the events they post). In Posting mode, clicking an event the signed-in poster created opens the existing event form, pre-filled with that event's details, so they can change it and save. Out of scope: deleting events (US-3.3-T-3), changing an event's flyer image, editing events created by other users, and any change to Viewing mode.


## Specs
- `PATCH /api/events/[id]` (in `src/app/api/events/[id]/route.ts`) takes a JSON body with `title`, `description`, `location`, `college`, `event_type`, `food`, `start_time`, `end_time`.
  - Signed-in poster who created the event: returns HTTP 200 and the updated event.
  - Not signed in, or role is not `poster`: returns HTTP 403 and `{ "error": "Not allowed" }`. The event is not changed.
  - Signed-in poster who did not create the event, or an id that does not exist: returns HTTP 404 and `{ "error": "Event not found or not yours" }`. The event is not changed.
- `getClickAction(event, { isPosting, userId })` in `src/lib/event-helpers.ts` returns `"edit"` when `isPosting` is true and `event.created_by` equals `userId`, and `"details"` otherwise (including when `userId` is missing or the event has no `created_by`).
- `toFormEvent(event)` in `src/lib/event-helpers.ts` converts a saved event into the form's shape: `date` as `YYYY-MM-DD`, `startTime` and `endTime` as `HH:MM`, all in the browser's local time, and empty strings or `false` for missing optional fields.
- `EventForm` (`src/app/EventForm.tsx`) given an `initialEvent`:
  - shows the heading "Edit Event" and every field pre-filled with that event's values;
  - shows a "Save changes" button that is disabled until any field is changed;
  - on submit, calls `onSubmit` with the edited values, then closes.
  - If `onSubmit` fails, the form stays open and shows "Something went wrong saving the event. Please try again."
- `EventForm` without `initialEvent` behaves as before: heading "Post an Event" and button "Post event".
- In `src/app/page.tsx`, a calendar event click uses `getClickAction`: `"edit"` opens `EventForm` in edit mode, `"details"` opens the existing `EventDetails` popup. After a successful save, events reload from `GET /api/events`.

## Requirements
- Reuse `EventForm` for editing. Do not add a second form component.
- The server must check both the poster role and that `created_by` matches the signed-in user. Hiding the form in the UI is not enough.
- Use the existing Supabase client (`src/lib/supabase.ts`) and auth (`src/lib/auth.ts`). No new runtime dependencies; test tools are dev dependencies only.
- Creating new events (`POST /api/events`) and Viewing mode must keep working unchanged.

## Acceptance criteria
1. `PATCH /api/events/[id]` from the poster who created the event returns 200 with the updated fields.
2. `PATCH /api/events/[id]` when not signed in, or signed in as an attendee, returns 403 and does not update the event.
3. `PATCH /api/events/[id]` on an event created by a different user returns 404 and does not update the event.
4. `getClickAction` returns `"edit"` only in Posting mode for the user's own event, and `"details"` in Viewing mode, for another user's event, and when no user is signed in.
5. `toFormEvent` turns `start_time` `2026-11-06T18:00:00-08:00` and `end_time` `2026-11-06T20:00:00-08:00` into date `2026-11-06`, start `18:00`, end `20:00` (in Pacific time).
6. `EventForm` with an `initialEvent` shows "Edit Event", the pre-filled values, and a disabled "Save changes" button.
7. After changing a field in edit mode, "Save changes" is enabled, and submitting calls `onSubmit` with the changed value.
8. `EventForm` without an `initialEvent` still shows "Post an Event" and a "Post event" button.

