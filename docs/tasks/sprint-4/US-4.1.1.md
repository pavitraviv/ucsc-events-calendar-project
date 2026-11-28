---
id: US-4.1.1
story: US-4
sprint: 4
assignee: Angelica
estimate_hours: 2
---

# Database of UCSC Student Organizations

## Description
Serves US-4.1. This task creates a database of UCSC registered student organizations. The list is collected once from the Get Involved at UCSC website and stored in Supabase, so the calendar never depends on that website while it is running. The list will be used by US-4.1.2 (requesting access to posting), where people can pick their organization. US-4.1.2 is a separate task.

## Specs
- A one-time script reads the organization list from https://getinvolved.ucsc.edu/student-organizations/join/ and saves it to `organizations.json`.
- A second script loads `organizations.json` into an `organizations` table in Supabase.
- Each organization stores its name, description, Instagram link, status (active, probation or suspended), source URL, and the date it was collected.
- Dismissed organizations are not included.
- Running the load script again updates existing rows instead of creating duplicates.

## Requirements
- The calendar reads organizations from Supabase only; it never requests the UCSC website when users visit.
- The list is collected with a single request, run only when the list needs refreshing.
- No personal contact information is collected or stored. Officer email addresses are skipped.
- Row-level security is on for the `organizations` table, so it is not exposed through Supabase's public API. Only the server can read or write it.
- No extra options.

## Acceptance criteria
1. Running `node scripts/scrape-orgs.mjs` creates `organizations.json` with one entry for each organization listed on the page.
2. Every entry has a name, and entries include the description and Instagram link when the page lists them.
3. Organizations that the page marks as on probation or suspended have that status, and all others are marked active.
4. Dismissed organizations do not appear in the file or in the table.
5. Running `node --env-file=.env.local scripts/load-orgs.mjs` fills the `organizations` table in Supabase, and running it a second time does not create duplicate rows.
6. The table contains no email addresses.
7. A request to the table through Supabase's public API without the server key returns no data.