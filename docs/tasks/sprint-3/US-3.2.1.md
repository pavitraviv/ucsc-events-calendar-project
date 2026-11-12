---
id: US-3.2.1
story: US-3.2
sprint: 3
assignee: Ranvir S. Shergill
estimate_hours: 2
---

# Share an event using a direct link

## Description
Serves US-3.2 (sharing events). Let users copy an event link to share through messages or social media. Anyone opening the link can view that event's details. Adding events to personal calendars, map directions, direct social posting, and social preview cards are outside this task.

## Specs
- Add a "Copy link" button to `src/app/EventDetails.tsx`. It copies `<site address>/?event=<encoded event ID>`, without login or filter information.
- Show "Link copied!" after copying succeeds. If copying fails or is unavailable, show a selectable link labeled "Event link" and "Copy this link manually."
- In `src/app/page.tsx`, opening or refreshing a shared link opens the matching event's details, even when signed out or viewing a different calendar month. Keep the existing detail fields and formatting.
- Add `GET /api/events/[id]` in `src/app/api/events/[id]/route.ts`. Return 200 with public event data, 404 with `{ "error": "Event not found" }` for a missing or invalid ID, or 500 with `{ "error": "Unable to load event" }` for a database error.
- Show "Loading event..." while loading. For a 404, show "Event not found". For a network or server error, show "Unable to load event. Please try again." Never open a different event instead.
- Visiting `/` without an event ID keeps the normal calendar behavior.

## Requirements
- Reuse the existing event IDs, Supabase table, and details popup. Add no new database tables or runtime dependencies.
- Keep the existing permissions for creating, editing, and deleting events.
- Support keyboard use and announce copy feedback to screen readers.
- Add at least one test per acceptance criterion in `tests/` or `*.test.ts` / `*.test.tsx` files. Start test names with `US-3.2.1`. Existing tests must still pass.

## Acceptance criteria
1. "Copy link" copies the correct full event URL and shows "Link copied!" only after success.
2. If copying fails or is unavailable, the correct link is selectable for manual copying and no success message appears.
3. A signed-out visitor can open or refresh a shared link and see the correct event's details, including events outside the displayed month.
4. The event endpoint returns the 200, 404, and 500 responses described above.
5. Loading, missing events, and failed requests show the messages above without opening an unrelated event. Visiting `/` still shows the normal calendar.
6. The copy button works with a keyboard, and screen readers receive the copy feedback.
