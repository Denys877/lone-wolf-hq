-- Staging-only candidate. No runtime access; requires explicit staging review before application.
begin;
set local lock_timeout='3s';
create table clan_empire.item_templates (
 id text primary key,
 slot text not null check(slot in ('helmet','armor','weapon','gloves','shield','boots','amulet','ring','artifact')),
 rarity text not null check(rarity in ('common','uncommon','rare','epic','legendary')),
 min_level integer not null check(min_level between 1 and 100),
 strength integer not null default 0 check(strength between 0 and 1000),
 defense integer not null default 0 check(defense between 0 and 1000),
 endurance integer not null default 0 check(endurance between 0 and 1000),
 unique(id,slot)
);
create table clan_empire.inventory_items (
 id uuid primary key default gen_random_uuid(),
 account_id uuid not null references clan_empire.characters(account_id) on delete cascade,
 template_id text not null,
 slot text not null,
 equipped boolean not null default false,
 acquired_at timestamptz not null default now(),
 foreign key(template_id,slot) references clan_empire.item_templates(id,slot)
);
create unique index inventory_equipped_slot on clan_empire.inventory_items(account_id,slot) where equipped;
create index inventory_account on clan_empire.inventory_items(account_id);
alter table clan_empire.item_templates enable row level security;
alter table clan_empire.inventory_items enable row level security;
revoke all on clan_empire.item_templates,clan_empire.inventory_items from public,anon,authenticated,service_role,clan_empire_runtime,clan_empire_hunt_runtime;
-- Capacity, level gates and ownership checks must be enforced by future
-- transactional server operations locking the character row. No runtime grants yet.
commit;
