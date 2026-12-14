begin;
create table public.mlbb_battles (
 id uuid primary key default gen_random_uuid(),
 member_id bigint not null references public."Members"(id),
 battle_id text not null check (battle_id ~ '^[0-9]{1,30}$'),
 hero text not null check (length(btrim(hero)) between 1 and 80),
 kills integer not null check(kills between 0 and 999),
 deaths integer not null check(deaths between 0 and 999),
 assists integer not null check(assists between 0 and 999),
 win boolean not null, mvp boolean not null default false,
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 evidence_sha256 text check(evidence_sha256 ~ '^[0-9a-f]{64}$'),
 created_at timestamptz not null default now(),
 reviewed_at timestamptz,
 reviewer_id bigint references public."Members"(id),
 unique(member_id,battle_id),
 check ((status='pending' and reviewed_at is null and reviewer_id is null) or (status in ('approved','rejected') and reviewed_at is not null and reviewer_id is not null))
);
create index mlbb_battles_review_idx on public.mlbb_battles(status,created_at);
create unique index mlbb_battles_evidence_idx on public.mlbb_battles(member_id,evidence_sha256) where evidence_sha256 is not null;
alter table public.mlbb_battles enable row level security;
revoke all on public.mlbb_battles from public,anon,authenticated,service_role;
grant select,insert,update on public.mlbb_battles to service_role;
commit;
