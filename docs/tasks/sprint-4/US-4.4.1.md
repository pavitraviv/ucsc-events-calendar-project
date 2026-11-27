---
id: US-4.4.1
story: US-4.4
sprint: 4
assignee: Ranvir S. Shergill
estimate_hours: 1
---

# Task 1: Heart events a user is interested in

## Description

Serves US-4.4. Add an option to heart events a user is interested in.
Signed-in viewers and posters can save/remove a personal heart in event details.
Interest is separate from RSVP and does not reserve a seat. This PR works
independently of Task 2 (Past Events).

## Specs

- Reuse the event details popup and show an interest button for signed-in users.
- Show an empty heart for an event without saved interest and a filled heart
  for an event the current user has saved.
- Clicking an empty heart saves interest; clicking a filled heart removes it.
- Guests see a prompt to sign in instead of an interactive heart button.
- GET `/api/events/[id]/interest` loads the current user's saved state;
  PUT saves interest and DELETE removes it. Successful responses contain
  `{ interested: boolean }`.
- Persist the relationship in `event_interests`, with `event_id`, `user_id`
  and `created_at`. Allow only one row per user/event pair.
- Disable the button during loading or saving. Update the displayed heart only
  after confirmation; show an error and allow retry when a request fails.

## Requirements

- Use the existing Better Auth session, Supabase server client and event IDs.
- Require authentication on every interest endpoint and derive the user ID
  from the server session, never from browser-supplied data.
- Read and remove only the session user's interest. Repeated saves/removals
  must be harmless and must not create duplicate hearts.
- Supply the SQL migration with a composite primary key, an event foreign key
  with cascading deletion, and database access restricted to the server role.
- Restore the saved state after reopening an event or refreshing. Switching
  accounts/events must not retain the previous account/event's displayed state.
- Preserve existing event details and RSVP behavior. Add no runtime dependencies.
- Provide an accessible button name, pressed state, keyboard operation and
  visible request-error feedback.

## Acceptance criteria

1. A signed-in user opening a saved event sees the correct empty or filled heart.
2. Clicking an empty heart saves one user/event relationship and fills the heart
   only after the server confirms success.
3. Reopening or refreshing the event restores that account's saved interest.
4. Clicking a filled heart removes that account's interest and clears the heart.
5. Repeating a save/removal does not create duplicate rows or affect another user.
6. A guest sees a sign-in prompt; unauthenticated interest requests return 401.
7. A failed request displays an error and permits retry. A failed save/removal
   preserves the last confirmed heart state.
8. Switching accounts or events cancels old requests and loads the correct state
   without showing the previous account's saved heart.
9. Missing events return 404; database failures return 500 without claiming success.
10. The button supports keyboard activation, exposes `aria-pressed`, and is
    disabled while loading or saving.

## Setup

Use the team's existing Supabase/Better Auth environment. Run
`supabase/migrations/202611270001_event_interests.sql` once in Supabase SQL
Editor, unless already applied. The requester reports applying this migration.
It creates `event_interests` without changing events or RSVPs.

## Frontend-to-backend workflow

1. `EventDetails.tsx` passes the saved event ID to `EventInterest.tsx`.
2. The component checks `authClient.useSession()`. Guests see a sign-in prompt.
3. GET `/api/events/[id]/interest` restores the current user's saved heart.
4. Clicking sends PUT to save or DELETE to remove. The button is disabled while
   waiting and changes only after the server confirms success.
5. The handler verifies Better Auth's session and the event's existence. It uses
   the session user ID, never a client-supplied user ID.
6. Supabase reads/upserts/deletes the matching `(user_id, event_id)` row.
7. The handler returns `{ interested: boolean }`; React redraws the heart.

The composite primary key prevents duplicate hearts, and upsert makes repeated
saves harmless. Deleting an event cascades to its hearts. The event ID type is
copied from the actual events table; user IDs are Better Auth strings. There is
no foreign key to auth accounts, so account deletion does not clean up hearts.

RLS is enabled and browser database roles have no access. The server uses the
service-role client, so API filters by the session user are essential. A component
key containing user/event IDs and request cancellation prevent stale account
state from appearing after switching accounts or closing the dialog.

## Verification

Run `npm test` and `npx tsc --noEmit`. Heart tests cover authentication, isolation,
idempotence, database errors, restoration, save retry and account changes.
`tests/e2e/event-interest.spec.ts` covers the browser toggle and refresh using
substituted auth/interest responses; it does not verify live OAuth or persistence.
Live testing is left to the requester. Existing repository lint errors and the
existing directions browser test are outside this task.

The stale Your Events test expectation is corrected to match the existing
“Events You've…” wording. The same correction appears in Task 2 so either PR
passes unit tests independently; it does not change Your Events behavior.
