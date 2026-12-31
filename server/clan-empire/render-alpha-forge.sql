-- Apply once as the table owner on the isolated Render alpha database,
-- after render-alpha-market.sql.
-- The forge: upgrades up to +15 that take time, and breaking of spare things.
-- One new empty column; no existing row is changed and no function of the
-- former server is removed. The prices live on the server; here one function
-- pays, changes the thing and writes the receipt as a single step.
begin;
set local lock_timeout='5s';
do $$ begin
 if to_regprocedure('clan_empire.read_market_v1(text,text)') is null or to_regprocedure('clan_empire.sell_bag_item_v1(uuid,uuid)') is null or to_regclass('clan_empire.forge_receipts') is null
 then raise exception 'market migration required'; end if;
end $$;
alter table clan_empire.inventory_items drop constraint inventory_items_upgrade_rank_check,
 add constraint inventory_items_upgrade_rank_check check (upgrade_rank between 0 and 15),
 -- While a thing lies on the anvil this is the moment it is ready.
 add column forge_until bigint,
 add constraint forged_item_not_sold check (forge_until is null or (forge_until>0 and sold_at is null));
create unique index inventory_one_anvil on clan_empire.inventory_items(account_id) where forge_until is not null;

grant select on clan_empire.forge_receipts to render_alpha_craft;
create policy render_alpha_craft on clan_empire.forge_receipts for select to render_alpha_craft
 using (account_id::text=pg_catalog.current_setting('clan_empire.alpha_account',true));

-- p_change: was, rank, until (0 takes it off the anvil), gone, gold, materials (signed numbers).
-- Answers with the gold that is left.
create function clan_empire.forge_save_v1(p_account uuid,p_request uuid,p_item uuid,p_change jsonb,p_result jsonb)
returns bigint language plpgsql volatile security definer set search_path='' as $$
declare i clan_empire.inventory_items%rowtype; v_rank integer; v_until bigint; v_cost bigint; v_left bigint; m record;
begin
 if p_account is null or p_request is null or p_item is null or p_change is null or p_result is null
 or p_account::text is distinct from pg_catalog.current_setting('clan_empire.alpha_account',true)
 or not exists(select 1 from clan_empire.identities where account_id=p_account
   and provider='telegram' and subject=pg_catalog.current_setting('clan_empire.alpha_subject',true))
 then raise exception 'account_scope_denied'; end if;
 perform 1 from clan_empire.characters where account_id=p_account for update;
 select * into i from clan_empire.inventory_items where account_id=p_account and id=p_item and sold_at is null for update;
 if not found then raise exception 'unknown_item'; end if;
 v_rank:=(p_change->>'rank')::integer; v_until:=nullif((p_change->>'until')::bigint,0); v_cost:=(p_change->>'gold')::bigint;
 if i.upgrade_rank is distinct from (p_change->>'was')::integer or v_rank is null or v_rank not between i.upgrade_rank and i.upgrade_rank+1
 or v_cost is null or v_cost<0 then raise exception 'upgrade_unavailable'; end if;
 if v_cost>0 then
  select gold into v_left from clan_empire.wallets where account_id=p_account for update;
  if not found or v_left<v_cost then raise exception 'insufficient_gold'; end if;
  perform clan_empire.apply_wallet_event(p_account,'forge:'||p_request::text,-v_cost,0::bigint);
 end if;
 for m in select key,value::bigint as n from pg_catalog.jsonb_each_text(p_change->'materials') order by key loop
  if m.n<0 then
   update clan_empire.material_stock set quantity=quantity+m.n where account_id=p_account and material_id=m.key and quantity+m.n>=0;
   if not found then raise exception 'insufficient_materials'; end if;
  elsif m.n>0 then
   insert into clan_empire.material_stock(account_id,material_id,quantity) values(p_account,m.key,m.n)
   on conflict(account_id,material_id) do update set quantity=clan_empire.material_stock.quantity+excluded.quantity;
  end if;
 end loop;
 if (p_change->>'gone')::boolean then
  -- A worn thing or one on the anvil is never broken.
  if i.equipped or i.forge_until is not null then raise exception 'upgrade_unavailable'; end if;
  update clan_empire.inventory_items set sold_at=pg_catalog.clock_timestamp() where id=p_item;
 else
  update clan_empire.inventory_items set upgrade_rank=v_rank,forge_until=v_until where id=p_item;
 end if;
 insert into clan_empire.forge_receipts(account_id,request_id,item_id,result) values(p_account,p_request,p_item,p_result);
 return coalesce((select gold from clan_empire.wallets where account_id=p_account),0);
end $$;
revoke all on function clan_empire.forge_save_v1(uuid,uuid,uuid,jsonb,jsonb) from public;
grant execute on function clan_empire.forge_save_v1(uuid,uuid,uuid,jsonb,jsonb) to render_alpha_craft;

-- A thing on the anvil cannot be sold either. Otherwise the sale is as it was.
create or replace function clan_empire.sell_bag_item_v1(p_account uuid,p_item uuid)
returns bigint language plpgsql security definer set search_path='' as $$
declare credit bigint;
begin
 if p_account is null or p_account::text is distinct from current_setting('clan_empire.alpha_account',true)
 or not exists(select 1 from clan_empire.identities where account_id=p_account
   and provider='telegram' and subject=current_setting('clan_empire.alpha_subject',true))
 then raise exception 'account_scope_denied'; end if;
 perform 1 from clan_empire.characters where account_id=p_account for update;
 update clan_empire.inventory_items i set sold_at=clock_timestamp()
 from clan_empire.item_templates t
 where i.account_id=p_account and i.id=p_item and i.template_id=t.id
 and not i.equipped and i.sold_at is null and i.forge_until is null
 returning (case t.rarity when 'common' then 100 when 'uncommon' then 350
  when 'rare' then 1200 when 'epic' then 4500 when 'legendary' then 18000 end)/4 into credit;
 if credit is null then raise exception 'unknown_item'; end if;
 perform clan_empire.apply_wallet_event(p_account,'sale:'||p_item::text,credit,0::bigint);
 return credit;
end $$;

-- For the holder of a live session only. An empty object means a free anvil.
create function clan_empire.read_forge_v1(p_token_hash text,p_subject text)
returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce((select pg_catalog.jsonb_build_object('item',v.id,'until',v.forge_until)
   from clan_empire.inventory_items v where v.account_id=i.account_id and v.forge_until is not null),'{}'::jsonb)
 from clan_empire.telegram_sessions s
 join clan_empire.identities i on i.provider='telegram' and i.subject=s.subject
 where s.token_hash=p_token_hash and s.subject=p_subject
  and s.revoked_at is null and s.expires_at>pg_catalog.clock_timestamp();
$$;
revoke all on function clan_empire.read_forge_v1(text,text) from public;
grant execute on function clan_empire.read_forge_v1(text,text) to clan_empire_snapshot_v2_runtime;
commit;
