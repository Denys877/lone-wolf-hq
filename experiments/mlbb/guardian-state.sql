begin;
create table public.mlbb_guardian_state (
 id integer primary key check(id=1),
 budget_bytes bigint not null check(budget_bytes>0),
 used_bytes bigint not null default 0 check(used_bytes>=0),
 paused boolean not null default true,
 notified_level integer not null default 0 check(notified_level in (0,70,85,95)),
 measured_at timestamptz
);
insert into public.mlbb_guardian_state(id,budget_bytes) values(1,524288000);
alter table public.mlbb_guardian_state enable row level security;
revoke all on public.mlbb_guardian_state from public,anon,authenticated,service_role;
grant select on public.mlbb_guardian_state to service_role;
create function public.mlbb_storage_measure() returns jsonb language sql stable security definer set search_path='' as $fn$
 select jsonb_build_object('used',coalesce(sum((metadata->>'size')::bigint),0),'objects',count(*),'unknown_sizes',count(*) filter(where metadata->>'size' is null)) from storage.objects;
$fn$;
revoke all on function public.mlbb_storage_measure() from public,anon,authenticated,service_role;
grant execute on function public.mlbb_storage_measure() to service_role;
commit;