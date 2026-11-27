---
id: US-4.2.1
story: US-4.2
sprint: 4
assignee: Cody
estimate_hours: 1
---

# Let posters view and sort event requests

## Description
Serves US-4.2. Posters need to see what events people have asked for. This replaces the placeholder content on `/posterRequests` with the list of saved requests from Supabase, which posters can sort by time created or event type. Out of scope: approving or denying requests, a status field, creating an event from a request, deleting requests, and pagination.

## Specs
- The `/posterRequests` page shows the shared page header and an "Event Requests" heading. The page is in `src/app/posterRequests/page.tsx`.
- The page uses `authClient.useSession()`. While the session is loading it shows "Loading...". For signed-out visitors and non-posters it shows "Only posters can view event requests." and does not request any data.
- For posters, the page fetches `GET /api/event-requests?sort=<sort>&order=<order>` and shows each request with an event type badge, the date and time it was created, and the description with its line breaks kept.
- A "Sort by" list offers "Time created" (default) and "Event type".
- An "Order" list changes with the sort. For time created it offers "Newest first" (default) and "Oldest first". For event type it offers "A to Z" (default) and "Z to A".
- Changing the sort resets the order to that sort's default. Any change to the sort or order fetches the list again.
- When sorted by event type, requests with the same type are shown newest first.
- The page shows "Loading requests..." while fetching, "No event requests yet." when the list is empty, and "Couldn't load requests. Please refresh and try again." when the fetch fails.
- `GET /api/event-requests` returns `401` when nobody is signed in and `403` when the user's role is not `poster`. For posters it returns `{ requests }`, where each item has `id`, `description`, `event_type`, and `created_at`.
- The route only accepts `sort` values `created` and `type` and `order` values `asc` and `desc`. Anything else falls back to `created` and `desc`.
- `PageHeader` works out `isPoster` from the session and passes it to `SideMenu`, so the "Event Requests" link shows on every page for posters, not only the calendar page.

## Requirements
- Use the existing `SideMenu`, `PageHeader`, session check (`authClient.useSession()`), and the `event_requests` table from the request form task.
- Unlike the side menu task, access is enforced on the server. The poster check in the API route is the real access control. The message on the page is a convenience.
- Read data through the API route with the server-side Supabase client, never from the page directly.
- The Calendar, Request an Event, and Feedback links keep working unchanged for everyone.

## Acceptance criteria
1. When signed in as a poster, `/posterRequests` shows the saved requests, newest first by default.
2. Each request shows its event type, the date and time it was created, and its description.
3. When signed in as an attendee or signed out, the page shows "Only posters can view event requests." with no requests and no sort controls, and makes no request for data.
4. Choosing "Event type" in "Sort by" lists requests A to Z, and the "Order" list offers "A to Z" and "Z to A".
5. Choosing "Oldest first" or "Z to A" reverses the list.
6. Switching back to "Time created" returns to newest first.
7. With no saved requests the page shows "No event requests yet."
8. If the data cannot be loaded, the page shows the error message.
9. The API returns `401` when signed out and `403` for a non-poster, and returns no rows in either case.
10. When signed in as a poster, the "Event Requests" link appears in the side menu on every page, including `/request`.
