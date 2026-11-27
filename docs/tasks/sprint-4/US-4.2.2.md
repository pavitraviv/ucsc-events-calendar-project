---
id: US-4.2.2
story: US-4.2
sprint: 4
assignee: Cody
estimate_hours: 1
---

# Let attendees submit an event request from the Request an Event page

## Description
Serves US-4.2. Attendees need a way to ask for events they would like to see on the calendar. This replaces the embedded Google Form on `/request` with our own form that saves to Supabase. Out of scope: viewing the saved requests, approving or denying them, tying a request to a signed-in user, and spam protection such as rate limiting.

## Specs
- The `/request` page shows the shared page header and a form, and no longer embeds the Google Form. The page is in `src/app/request/page.tsx`.
- The form has a single-select "Event type" list. It starts on a disabled "Select a type..." placeholder, followed by Social, Academic, Career, Club, Arts, Sports, and Other. The options and the description length limit live in `src/lib/requests.ts`.
- The form has a "Describe the event" text box limited to 2000 characters, with a live character counter.
- The submit button is disabled until an event type is chosen and the description has at least one non-whitespace character. It is also disabled while a submission is in progress, and its label changes to "SUBMITTING...".
- Submitting sends a `POST` to `/api/requests` with `description` and `event_type`. The route is in `src/app/api/requests/route.ts`.
- The route trims the description and rejects an empty description, a description over 2000 characters, or an event type not in the list. Each rejection returns `400` with a message and saves nothing.
- A valid request is inserted into the `event_requests` table in Supabase and the route returns `201`. If the insert fails, the route returns `500`.
- `event_requests` has `id` (uuid, default `gen_random_uuid()`), `description` (text, required), `event_type` (text, required), and `created_at` (timestamptz, default `now()`). Row Level Security is enabled with no policies, so only the server's service role key can read or write it.
- On success the page shows "Thanks! Your request has been submitted." and clears the form.
- On failure the page shows the server's error message (or a generic one) and keeps what the person typed.

## Requirements
- Use the existing `PageHeader` and the server-side Supabase client in `src/lib/supabase.ts`.
- Anyone can submit a request, signed in or not, as the Google Form allowed.
- The page is a client component and must never import `src/lib/supabase.ts`, because that client uses the service role key. It talks to Supabase only through the API route.
- The server validates every request. The form's disabled button is a convenience, not a safeguard.

## Acceptance criteria
1. `/request` shows the page header, a "Request an Event" heading, the event type list, and the description box, and has no embedded frame.
2. The event type list shows the "Select a type..." placeholder (not selectable) followed by all seven types.
3. The submit button is disabled when the form is empty, when only one field is filled, and when the description is only spaces. It is enabled once both fields are filled.
4. Submitting sends a `POST` to `/api/requests` with the description and event type.
5. After a successful submit, the confirmation message appears and both fields are cleared.
6. While the request is pending, the button reads "SUBMITTING..." and cannot be clicked again.
7. When the server returns an error, its message appears and the typed input is kept. A network failure also shows an error.
8. Submitting again after an error clears the old error message.
9. The API returns `400` and saves nothing for an empty description, an over-long description, or an unknown event type.
10. A valid submission creates a row in `requests`.
