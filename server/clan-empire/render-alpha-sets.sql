-- Apply once as the table owner on the isolated Render alpha database,
-- after render-alpha-forge.sql.
-- Pieces of the six sets and the mythic rarity. Forty eight new kinds of things
-- and one new column with a default; no row of any player is changed.
begin;
set local lock_timeout='5s';
do $$ begin
 if to_regprocedure('clan_empire.read_forge_v1(text,text)') is null then raise exception 'forge migration required'; end if;
end $$;
alter table clan_empire.item_templates drop constraint item_templates_rarity_check,
 add constraint item_templates_rarity_check check (rarity in ('common','uncommon','rare','epic','legendary','mythic'));
insert into clan_empire.item_templates(id,slot,rarity,min_level,strength,defense,endurance)
select p.slot||'_'||s.set_id,p.slot,s.rarity,s.min_level,
 case p.stat when 'strength' then s.power else 0 end,case p.stat when 'defense' then s.power else 0 end,case p.stat when 'endurance' then s.power else 0 end
from (values ('moon','rare',25,15),('north','epic',50,30),('shade','epic',50,30),('fenrir','legendary',100,60),('lord','legendary',100,60),('emperor','mythic',100,75)) s(set_id,rarity,min_level,power)
cross join (values ('helmet','defense'),('armor','defense'),('shield','defense'),('weapon','strength'),('gloves','strength'),('ring','strength'),('boots','endurance'),('amulet','endurance')) p(slot,stat);

-- A piece that is still being made lies on the anvil and cannot be worn.
alter table clan_empire.inventory_items add column forge_make boolean not null default false,
 add constraint made_item_waits check (not forge_make or (forge_until is not null and not equipped));

-- A new piece, or a mythic one out of the same piece of a legendary set, which
-- keeps its upgrades. p_change: until, materials (signed numbers). One request, one piece.
create function clan_empire.forge_make_v1(p_account uuid,p_request uuid,p_item uuid,p_template text,p_change jsonb,p_result jsonb)
returns uuid language plpgsql volatile security definer set search_path='' as $$
declare t clan_empire.item_templates%rowtype; i clan_empire.inventory_items%rowtype; v_until bigint; v_id uuid; m record;
begin
 if p_account is null or p_request is null or p_template is null or p_change is null or p_result is null
 or p_account::text is distinct from pg_catalog.current_setting('clan_empire.alpha_account',true)
 or not exists(select 1 from clan_empire.identities where account_id=p_account
   and provider='telegram' and subject=pg_catalog.current_setting('clan_empire.alpha_subject',true))
 then raise exception 'account_scope_denied'; end if;
 perform 1 from clan_empire.characters where account_id=p_account for update;
 select * into t from clan_empire.item_templates where id=p_template and id<>slot||'_'||rarity;
 v_until:=(p_change->>'until')::bigint;
 if t.id is null or v_until is null or v_until<=0 or (t.rarity='mythic')<>(p_item is not null) then raise exception 'upgrade_unavailable'; end if;
 for m in select key,value::bigint as n from pg_catalog.jsonb_each_text(p_change->'materials') order by key loop
  if m.n>=0 then raise exception 'upgrade_unavailable'; end if;
  update clan_empire.material_stock set quantity=quantity+m.n where account_id=p_account and material_id=m.key and quantity+m.n>=0;
  if not found then raise exception 'insufficient_materials'; end if;
 end loop;
 if p_item is null then
  if (select count(*) from clan_empire.inventory_items where account_id=p_account and not equipped and sold_at is null)>=20 then raise exception 'bag_full'; end if;
  insert into clan_empire.inventory_items(account_id,template_id,slot,forge_until,forge_make) values(p_account,t.id,t.slot,v_until,true) returning id into v_id;
 else
  select v.* into i from clan_empire.inventory_items v join clan_empire.item_templates o on o.id=v.template_id
  where v.account_id=p_account and v.id=p_item and v.sold_at is null and v.slot=t.slot and not v.equipped and v.forge_until is null
   and v.upgrade_rank>=10 and o.rarity='legendary' and o.id<>o.slot||'_'||o.rarity for update of v;
  if not found then raise exception 'upgrade_unavailable'; end if;
  update clan_empire.inventory_items set template_id=t.id,forge_until=v_until,forge_make=true where id=p_item;
  v_id:=p_item;
 end if;
 insert into clan_empire.forge_receipts(account_id,request_id,item_id,result) values(p_account,p_request,v_id,p_result);
 return v_id;
end $$;
revoke all on function clan_empire.forge_make_v1(uuid,uuid,uuid,text,jsonb,jsonb) from public;
grant execute on function clan_empire.forge_make_v1(uuid,uuid,uuid,text,jsonb,jsonb) to render_alpha_craft;

-- Five functions keep their text but for one place each: the forge ends the making,
-- the sale knows the mythic price, others see the set a wolf wears.
do $$
declare p record; v_old text;
begin
 for p in select * from (values
  ('clan_empire.forge_save_v1(uuid,uuid,uuid,jsonb,jsonb)','forge_until=v_until where','forge_until=v_until,forge_make=forge_make and v_until is not null where'),
  ('clan_empire.sell_bag_item_v1(uuid,uuid)','when ''legendary'' then 18000 end','when ''legendary'' then 18000 when ''mythic'' then 18000 end'),
  ('clan_empire.read_players_v1(text,text,text)','''armor'',(select t.rarity from','''armor'',(select pg_catalog.split_part(t.id,''_'',2) from'),
  ('clan_empire.read_yard_v1(text,text,text)','''rarity'',t.rarity','''rarity'',pg_catalog.split_part(t.id,''_'',2)'),
  -- The shop never sells a piece of a set, whatever is asked of it.
  ('clan_empire.debit_shop_gold(uuid,uuid,text)','where id=p_template;','where id=p_template and id=slot||''_''||rarity;')
 ) x(fn,was,now) loop
  v_old:=pg_catalog.pg_get_functiondef(p.fn::regprocedure);
  if pg_catalog.length(v_old)-pg_catalog.length(pg_catalog.replace(v_old,p.was,''))<>pg_catalog.length(p.was) then raise exception 'unexpected function: %',p.fn; end if;
  execute pg_catalog.replace(v_old,p.was,p.now);
 end loop;
end $$;

-- For the holder of a live session only: the anvil, and whether a new piece lies on it.
create function clan_empire.read_forge_v2(p_token_hash text,p_subject text)
returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce((select pg_catalog.jsonb_strip_nulls(pg_catalog.jsonb_build_object('item',v.id,'until',v.forge_until,'make',case when v.forge_make then true end))
   from clan_empire.inventory_items v where v.account_id=i.account_id and v.forge_until is not null),'{}'::jsonb)
 from clan_empire.telegram_sessions s
 join clan_empire.identities i on i.provider='telegram' and i.subject=s.subject
 where s.token_hash=p_token_hash and s.subject=p_subject
  and s.revoked_at is null and s.expires_at>pg_catalog.clock_timestamp();
$$;
revoke all on function clan_empire.read_forge_v2(text,text) from public;
grant execute on function clan_empire.read_forge_v2(text,text) to clan_empire_snapshot_v2_runtime;
commit;
