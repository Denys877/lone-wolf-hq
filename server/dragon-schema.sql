create table public.dragon_sessions (
id uuid primary key default gen_random_uuid(), member_id bigint not null references public."Members"(id), seed bigint not null check(seed between 0 and 4294967295), level integer not null check(level between 1 and 5), created_at timestamptz not null default now(), completed_at timestamptz, score integer check(score>=0));
create table public.dragon_records (member_id bigint not null references public."Members"(id), level integer not null check(level between 1 and 5), score integer not null check(score>=0), updated_at timestamptz not null default now(), primary key(member_id,level));
alter table public.dragon_sessions enable row level security;
alter table public.dragon_records enable row level security;
revoke all on public.dragon_sessions,public.dragon_records from public,anon,authenticated;
grant select,insert,update,delete on public.dragon_sessions,public.dragon_records to service_role;
create index dragon_sessions_member_created on public.dragon_sessions(member_id,created_at desc);
create index dragon_records_rank on public.dragon_records(level,score desc);
