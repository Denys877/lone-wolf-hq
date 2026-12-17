create table public.mlbb_history_batch (
 id uuid primary key default gen_random_uuid(),
 member_id bigint not null references public."Members"(id),
 evidence_sha256 text not null check (evidence_sha256 ~ '^[0-9a-f]{64}$'),
 created_at timestamptz not null default now(),
 unique(member_id,evidence_sha256)
);
create table public.mlbb_history_row (
 id uuid primary key default gen_random_uuid(),
 batch_id uuid not null references public.mlbb_history_batch(id),
 member_id bigint not null references public."Members"(id),
 played_at timestamptz not null,
 hero text not null,
 kills integer not null check(kills between 0 and 999),
 deaths integer not null check(deaths between 0 and 999),
 assists integer not null check(assists between 0 and 999),
 win boolean not null,
 mvp boolean not null,
 unique(member_id,played_at)
);
alter table public.mlbb_history_batch enable row level security;
alter table public.mlbb_history_row enable row level security;
revoke all on public.mlbb_history_batch,public.mlbb_history_row from public,anon,authenticated;
grant select,insert on public.mlbb_history_batch,public.mlbb_history_row to service_role;