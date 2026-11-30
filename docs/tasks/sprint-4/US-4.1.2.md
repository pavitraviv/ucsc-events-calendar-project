---
id: US-4.1.2
story: US-4
sprint: 4
assignee: Angelica
estimate_hours: 1
---

# Request and Review Posting Access

## Description
Serves US-4.1. This task allows signed-in UCSC users with the `viewing` role to request `posting` access on behalf of a UCSC student organization, and provides an admin review view to approve or reject pending requests. Organization choices are loaded from the `organizations` table created in US-4.1.1.

## Specs
- A `poster_requests` table in Supabase stores access requests (`user_id`, `user_email`, `organization_id`, `role_title`, `reason`, `status` defaulting to `pending`, `created_at`, `reviewed_at`).
- A "Request to Post" link in the menu sidebar opens the request form for signed-in users.
- The form populates its organization dropdown from the `organizations` table via a server route, pre-fills or pulls the requester's email from their Better Auth session, and collects their officer/role title and reason.
- Submitting creates a `pending` request in `poster_requests` and blocks duplicate pending requests from the same user for the same organization.
- An admin review view lists pending requests with requester email, organization name, role title, and reason, allowing an admin to approve or reject each request.
- Approving a request updates its status to `approved` and grants the user the `posting` role; rejecting sets its status to `rejected` without changing their role.

## Requirements
- Only authenticated UCSC users can submit a posting access request.
- Organization options are fetched from Supabase via server code using the service role key; the `organizations` table stays locked down under RLS.
- `poster_requests` has Row-Level Security enabled so direct unauthenticated public API calls return no data.
- Only authorized admins can view all pending requests or approve/reject them.
- Every acceptance criterion has at least one automated test prefixed with `US-4.1.2`.

## Acceptance criteria
1. Signed-in users see a "Request to Post" option in the menu sidebar that navigates to the posting access request form.
2. Unauthenticated visitors cannot submit a posting access request (redirected or rejected with `401`).
3. The request form loads UCSC student organizations from the Supabase `organizations` table into the organization dropdown.
4. Submitting the form with an organization, role/officer title, and reason saves a `pending` record in `poster_requests` linked to the user's Better Auth session.
5. Submitting a duplicate pending request for the same user and organization is rejected instead of creating a second pending row.
6. Admin users can view pending requests and approve or reject them; approving updates the request status to `approved` and updates the user's role to `posting`, while rejecting updates the status to `rejected` and leaves the role as `viewing`.
7. Direct public Supabase API queries to `poster_requests` without the server key return no data.