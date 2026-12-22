-- Staging candidate; no runtime grants. Review and test before applying.
begin;
set local lock_timeout='3s';
alter table clan_empire.inventory_items add constraint inventory_account_item_unique unique(account_id,id);
create table clan_empire.hunt_loot_receipts(
 account_id uuid not null,
 request_id uuid not null,
 item_id uuid,
 created_at timestamptz not null default clock_timestamp(),
 primary key(account_id,request_id),
 foreign key(account_id,request_id) references clan_empire.hunt_receipts(account_id,request_id) on delete restrict,
 foreign key(account_id,item_id) references clan_empire.inventory_items(account_id,id) on delete restrict,
 unique(item_id)
);
alter table clan_empire.hunt_loot_receipts enable row level security;
revoke all on clan_empire.hunt_loot_receipts from public,anon,authenticated,service_role,clan_empire_runtime,clan_empire_hunt_runtime;
-- A null item records a completed roll without loot. The trusted adapter must
-- lock the character and insert the item and receipt in the same transaction.
commit;
