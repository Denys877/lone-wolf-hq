-- Private draft; apply only after review and backup.
begin;
create table clan_empire.potion_stock (
 account_id uuid not null references clan_empire.characters(account_id) on delete cascade,
 potion_id text not null check (potion_id in ('health','energy')),
 quantity integer not null default 0 check (quantity between 0 and 10),
 primary key(account_id,potion_id)
);
create table clan_empire.potion_receipts (
 account_id uuid not null references clan_empire.characters(account_id) on delete cascade,
 request_id uuid not null,
 potion_id text not null check (potion_id in ('health','energy')),
 action text not null check (action in ('buy','use')),
 result jsonb not null check (jsonb_typeof(result)='object'),
 created_at timestamptz not null default now(),
 primary key(account_id,request_id)
);
alter table clan_empire.potion_stock enable row level security;
alter table clan_empire.potion_receipts enable row level security;
revoke all on clan_empire.potion_stock,clan_empire.potion_receipts from public,anon,authenticated,service_role;
commit;
