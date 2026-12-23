-- Review draft only; no runtime grants or hosted deployment.
begin;
alter table clan_empire.inventory_items add column upgrade_rank integer not null default 0 check(upgrade_rank between 0 and 5);
create table clan_empire.forge_receipts(
 account_id uuid not null references clan_empire.characters(account_id) on delete cascade,
 request_id uuid not null,
 item_id uuid not null,
 result jsonb not null,
 primary key(account_id,request_id)
);
alter table clan_empire.forge_receipts enable row level security;
revoke all on clan_empire.forge_receipts from public,anon,authenticated,service_role;
create function clan_empire.upgrade_forge_item(p_account uuid,p_item uuid,p_request uuid)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare r clan_empire.forge_receipts%rowtype; i clan_empire.inventory_items%rowtype; price bigint; cost bigint; balance bigint; result jsonb;
begin
 if p_account is null or p_item is null or p_request is null then raise exception 'invalid_upgrade'; end if;
 perform 1 from clan_empire.characters where account_id=p_account for update;
 if not found then raise exception 'unknown_character'; end if;
 select * into r from clan_empire.forge_receipts where account_id=p_account and request_id=p_request;
 if found then
  if r.item_id<>p_item then raise exception 'request_conflict'; end if;
  return r.result;
 end if;
 select * into i from clan_empire.inventory_items where account_id=p_account and id=p_item for update;
 if not found then raise exception 'unknown_item'; end if;
 if i.upgrade_rank>=5 then raise exception 'upgrade_unavailable'; end if;
 select case rarity when 'common' then 100 when 'uncommon' then 350 when 'rare' then 1200 when 'epic' then 4500 when 'legendary' then 18000 end into price from clan_empire.item_templates where id=i.template_id;
 if price is null then raise exception 'upgrade_unavailable'; end if;
 cost:=(price*(i.upgrade_rank+1)+1)/2;
 select gold into balance from clan_empire.wallets where account_id=p_account for update;
 if not found or balance<cost then raise exception 'insufficient_gold'; end if;
 balance:=(clan_empire.apply_wallet_event(p_account,'forge:'||p_request::text,-cost,0)->>'gold')::bigint;
 update clan_empire.inventory_items set upgrade_rank=i.upgrade_rank+1 where account_id=p_account and id=p_item;
 result:=jsonb_build_object('itemId',p_item,'upgrade',i.upgrade_rank+1,'goldPaid',cost,'goldAfter',balance);
 insert into clan_empire.forge_receipts values(p_account,p_request,p_item,result);
 return result;
end $$;
revoke all on function clan_empire.upgrade_forge_item(uuid,uuid,uuid) from public,anon,authenticated,service_role;
commit;
