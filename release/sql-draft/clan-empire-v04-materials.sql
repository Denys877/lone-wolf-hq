-- Private migration draft; no runtime grants.
begin;
create table clan_empire.material_stock (
 account_id uuid not null references clan_empire.characters(account_id) on delete cascade,
 material_id text not null check(material_id in ('hide','bone','fang','ore','essence')),
 quantity bigint not null default 0 check(quantity between 0 and 9007199254740991),
 primary key(account_id,material_id)
);
create table clan_empire.material_hunt_receipts (
 account_id uuid not null,
 request_id uuid not null,
 reward jsonb not null check(jsonb_typeof(reward)='object'),
 primary key(account_id,request_id),
 foreign key(account_id,request_id) references clan_empire.hunt_receipts(account_id,request_id) on delete cascade
);
create table clan_empire.craft_receipts (
 account_id uuid not null references clan_empire.characters(account_id) on delete cascade,
 request_id uuid not null,
 template_id text not null references clan_empire.item_templates(id),
 item_id uuid not null,
 result jsonb not null check(jsonb_typeof(result)='object'),
 created_at timestamptz not null default now(),
 primary key(account_id,request_id)
);
alter table clan_empire.material_stock enable row level security;
alter table clan_empire.material_hunt_receipts enable row level security;
alter table clan_empire.craft_receipts enable row level security;
revoke all on clan_empire.material_stock,clan_empire.material_hunt_receipts,clan_empire.craft_receipts from public,anon,authenticated,service_role;
commit;
