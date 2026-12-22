-- Review draft; not granted to runtime or deployed.
begin;
create or replace function clan_empire.purchase_shop_item(p_provider text,p_subject text,p_template text,p_request uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare a uuid; xp bigint; xp_base_value bigint; max_level_value integer; prior clan_empire.shop_receipts%rowtype;
 t clan_empire.item_templates%rowtype; price bigint; balance bigint; item uuid;
begin
 if p_provider is distinct from 'telegram' or p_subject is null or p_request is null or p_template is null then raise exception 'invalid_purchase'; end if;
 select c.account_id,c.total_xp,r.xp_base,r.max_level into a,xp,xp_base_value,max_level_value from clan_empire.identities i join clan_empire.characters c on c.account_id=i.account_id join clan_empire.rules r on r.version=c.rules_version where i.provider=p_provider and i.subject=p_subject for update of c;
 if not found then raise exception 'unknown_character'; end if;
 select * into prior from clan_empire.shop_receipts where account_id=a and request_id=p_request;
 if found then
  if prior.template_id<>p_template then raise exception 'request_conflict'; end if;
  return jsonb_build_object('itemId',prior.item_id,'goldPaid',prior.gold_paid,'goldAfter',prior.gold_after);
 end if;
 select * into t from clan_empire.item_templates where id=p_template;
 -- Use the character's persisted rules version, including its level cap.
 if not found or t.min_level > max_level_value or xp < xp_base_value*t.min_level*(t.min_level-1)/2 then raise exception 'item_unavailable'; end if;
 price:=case t.rarity when 'common' then 100 when 'uncommon' then 350 when 'rare' then 1200 when 'epic' then 4500 when 'legendary' then 18000 else null end;
 if price is null then raise exception 'item_unavailable'; end if;
 if (select count(*) from clan_empire.inventory_items where account_id=a and not equipped)>=20 then raise exception 'bag_full'; end if;
 balance:=clan_empire.debit_shop_gold(a,p_request,p_template);
 insert into clan_empire.inventory_items(account_id,template_id,slot) values(a,t.id,t.slot) returning id into item;
 insert into clan_empire.shop_receipts(account_id,request_id,template_id,item_id,gold_paid,gold_after) values(a,p_request,t.id,item,price,balance);
 return jsonb_build_object('itemId',item,'goldPaid',price,'goldAfter',balance);
end $$;
revoke all on function clan_empire.purchase_shop_item(text,text,text,uuid) from public,anon,authenticated,service_role,clan_empire_runtime,clan_empire_shop_runtime;
-- No EXECUTE grant: owner isolation, trusted identity binding and rules parity remain gates.
commit;
