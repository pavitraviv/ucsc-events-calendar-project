---
id: US-4.4.1
story: US-4.4
sprint: 4
assignee: Ranvir S. Shergill
estimate_hours: 1
---

# Task 1: Heart events a user is interested in

Signed-in viewers and posters can save/remove a personal heart in event details.
Interest is separate from RSVP and does not reserve a seat. This PR works
independently of Task 2 (Past Events).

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
