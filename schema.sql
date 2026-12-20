create table public.trips (
 owner uuid not null references auth.users(id) on delete cascade,
 id uuid not null, stamp bigint not null, payload jsonb,
 primary key(owner,id)
);
alter table public.trips enable row level security;
revoke all on public.trips from anon, authenticated;
grant select,insert,update on public.trips to authenticated;
create policy mine on public.trips for all to authenticated
using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
create function public.trip_version() returns trigger language plpgsql set search_path = '' as $$
begin
 if new.stamp <= old.stamp then return null; end if;
 return new;
end $$;
create trigger trip_version before update on public.trips for each row execute function public.trip_version();
