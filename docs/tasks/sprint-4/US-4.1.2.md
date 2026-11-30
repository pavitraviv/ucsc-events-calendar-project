---
id: US-4.1.2
story: US-4
sprint: 4
assignee: Angelica
estimate_hours: 1
---

# Request and Review Posting Access

## Description
Serves US-4.1. Allows signed-in UCSC users to request `poster` access for a UCSC student organization from the `organizations` table, and gives reviewers an approve/reject queue.

## Specs
- `poster_requests` table in Supabase stores `id`, `user_id`, `user_email`, `organization_id`, `organization_name`, `role_title`, `reason`, `status` (`pending` | `approved` | `rejected`), `created_at`, and `reviewed_at`.
- `GET /api/posting-requests` returns active `organizations` for the dropdown (using the server service role key) and lists `poster_requests` for authorized reviewers.
- `POST /api/posting-requests` requires a Better Auth session (`401` if unauthenticated), blocks duplicate `pending` requests for the same `(user_id, organization_id)` (`409`), and inserts a `pending` row.
- `PATCH /api/posting-requests/[id]` approves (`status: 'approved'` and updates Better Auth `user.role` to `'poster'`) or rejects (`status: 'rejected'`, keeping existing user role).
- `SideMenu.tsx` includes a "Request to Post" link for signed-in users.

## Requirements
- Unauthenticated requests to `POST /api/posting-requests` return `401`.
- `organizations` and `poster_requests` keep RLS enabled with no public read policy; server routes use `SUPABASE_SERVICE_ROLE_KEY`.
- Every acceptance criterion has at least one test prefixed with `US-4.1.2`.

## Acceptance criteria
1. Signed-in users see a "Request to Post" option in the menu sidebar that navigates to `/request-posting`.
2. Unauthenticated callers cannot submit a posting access request (`POST /api/posting-requests` returns `401`).
3. The request form loads organization names from Supabase's `organizations` table into a dropdown.
4. Submitting valid form data creates a `pending` row in `poster_requests` tied to the signed-in user's Better Auth session.
5. Submitting a duplicate `pending` request for the same user and organization is rejected (`409`).
6. Approving sets `status` to `approved` and promotes the user's role to `poster`; rejecting sets `status` to `rejected` without changing their role.
7. Direct public Supabase queries to `poster_requests` with the anon key return no data.