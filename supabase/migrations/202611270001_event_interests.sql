-- Run once in the project's Supabase SQL editor before testing saved hearts.
begin;

-- Copy the event ID's actual database type (integer, UUID, etc.) without copying
-- any events. Better Auth account IDs are strings, separate from Supabase Auth.
create table public.event_interests as
select id as event_id, ''::text as user_id, now() as created_at
from public.events
with no data;

alter table public.event_interests
  alter column event_id set not null,
  alter column user_id set not null,
  alter column created_at set not null,
  alter column created_at set default now(),
  add primary key (user_id, event_id),
  add foreign key (event_id) references public.events(id) on delete cascade;

-- Index the foreign key so deleting an event can efficiently remove its hearts.
create index event_interests_event_id_idx on public.event_interests(event_id);

-- Better Auth sessions are checked by our API, not Supabase Auth policies.
-- Browser database roles have no access; only the server service-role client
-- can use this table. Each API query must also filter by the session user ID.
alter table public.event_interests enable row level security;
revoke all on public.event_interests from anon, authenticated;
grant select, insert, update, delete on public.event_interests to service_role;

commit;
