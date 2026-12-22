-- Staging candidate; no runtime grants; apply only after CI review.
begin;
set local lock_timeout='3s';
create table clan_empire.shop_receipts(
 account_id uuid not null,
 request_id uuid not null,
 template_id text not null references clan_empire.item_templates(id),
 item_id uuid not null unique,
 gold_paid bigint not null check(gold_paid>0),
 gold_after bigint not null check(gold_after>=0),
 primary key(account_id,request_id),
 foreign key(account_id,item_id) references clan_empire.inventory_items(account_id,id) on delete restrict
);
alter table clan_empire.shop_receipts enable row level security;
revoke all on clan_empire.shop_receipts from public,anon,authenticated,service_role,clan_empire_runtime,clan_empire_hunt_runtime;
commit;
