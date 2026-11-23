---
id: US-4.3.2
story: US-4.3
sprint: 4
assignee: Pavitra Vivekanandan
estimate_hours: 2
---

# Let posters set a limit on RSVPs

## Description
Serves US-4.3. Posters who require RSVPs can set a maximum number of RSVPs. Once the limit is reached, no more students can RSVP. Out of scope: waitlists, showing how many spots are left, and removing RSVPs if the limit is lowered.

## Specs
- The event form has an "RSVP limit" box. It only shows when "Require RSVP" is checked.
- The limit is optional. Leaving it blank means no limit.
- If filled in, the limit must be a whole number of at least 1. Anything else shows "RSVP limit must be a whole number of at least 1." and the event is not saved. This check is `validateRsvpLimit(value)` in `src/lib/rsvp.ts`.
- The limit is saved as `rsvp_limit` when posting or editing an event. In edit mode, the box is pre-filled with the saved limit.
- `isEventFull(rsvpCount, limit)` in `src/lib/rsvp.ts` returns true when there is a limit and `rsvpCount` is at or above it, and false when there is no limit.
- If an event is full, `POST /api/events/[id]/rsvp` returns HTTP 409 and `{ "error": "This event is full." }`, and the RSVP is not saved. The popup shows that message.

## Requirements
- Use the existing event form, RSVP section, and RSVP API route.
- The limit is checked on the server, not only in the form.
- Events without RSVP, and RSVP events without a limit, keep working unchanged.

## Acceptance criteria
1. The "RSVP limit" box shows only when "Require RSVP" is checked.
2. A blank limit saves as no limit, and RSVPs are not blocked.
3. A limit of `0`, `-1`, `2.5`, or `abc` shows "RSVP limit must be a whole number of at least 1." and is not saved.
4. With a limit of 2 and 2 RSVPs already saved, another RSVP returns 409 with "This event is full." and is not saved.
5. With a limit of 2 and 1 RSVP saved, an RSVP succeeds.
6. In edit mode, the "RSVP limit" box shows the event's saved limit.