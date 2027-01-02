-- Apply once as the table owner on the isolated Render alpha database,
-- after render-alpha-npc.sql.
-- Five healing potions join the two former kinds, and a wolf that grows keeps
-- exactly the health it recovered before: the time up to the new level counts
-- at the former maximum, the time after it at the new one. No row changes.
begin;
set local lock_timeout='5s';
do $$ begin
 if to_regclass('clan_empire.potion_stock') is null or to_regclass('clan_empire.potion_receipts') is null
 then raise exception 'potions migration required'; end if;
end $$;
alter table clan_empire.potion_stock drop constraint potion_stock_potion_id_check;
alter table clan_empire.potion_stock add constraint potion_stock_potion_id_check
 check(potion_id in ('health','energy','health_small','health_medium','health_large','health_great','health_imperial'));
alter table clan_empire.potion_receipts drop constraint potion_receipts_potion_id_check;
alter table clan_empire.potion_receipts add constraint potion_receipts_potion_id_check
 check(potion_id in ('health','energy','health_small','health_medium','health_large','health_great','health_imperial'));

-- Experience comes from hunts, training, quests and the work of a clan. Whoever
-- settled the health in the same write is left alone; the others are settled here.
create function clan_empire.settle_health_v1() returns trigger
language plpgsql security definer set search_path='' as $$
declare
 r clan_empire.rules%rowtype; v_old bigint; v_new bigint; v_at bigint; v_now bigint; v_gained bigint; v_rest bigint;
begin
 if new.health is distinct from old.health or
  floor(extract(epoch from new.health_at)*1000) is distinct from floor(extract(epoch from old.health_at)*1000) then return new; end if;
 select * into r from clan_empire.rules where version=old.rules_version;
 if not found then return new; end if;
 v_old:=r.base_health+(clan_empire.level_of_v1(old.total_xp,r.xp_base,r.max_level)-1)::bigint*r.health_per_level;
 v_new:=r.base_health+(clan_empire.level_of_v1(new.total_xp,r.xp_base,r.max_level)-1)::bigint*r.health_per_level;
 if v_old=v_new or old.health>v_old then return new; end if;
 v_at:=floor(extract(epoch from old.health_at)*1000)::bigint;
 v_now:=floor(extract(epoch from pg_catalog.statement_timestamp())*1000)::bigint;
 if v_now<=v_at then return new; end if;
 v_gained:=(v_now-v_at)*v_old/6000000;
 if old.health+v_gained>=v_old then
  new.health:=v_old; new.health_at:=pg_catalog.to_timestamp(v_now::double precision/1000);
 else
  -- The begun part of the next point moves on, measured at the new speed.
  v_rest:=(v_now-v_at)*v_old-v_gained*6000000;
  new.health:=old.health+v_gained; new.health_at:=pg_catalog.to_timestamp((v_now-v_rest/v_new)::double precision/1000);
 end if;
 return new;
end $$;
-- The same level as progression() of rules.mjs.
create function clan_empire.level_of_v1(p_xp bigint,p_base integer,p_most integer) returns integer
language plpgsql immutable set search_path='' as $$
declare v integer;
begin
 v:=greatest(1,least(p_most::numeric,floor((1+sqrt(1+8*p_xp::numeric/p_base))/2)))::integer;
 while v<p_most and p_base::numeric*(v+1)*v/2<=p_xp loop v:=v+1; end loop;
 while v>1 and p_base::numeric*v*(v-1)/2>p_xp loop v:=v-1; end loop;
 return v;
end $$;
revoke all on function clan_empire.settle_health_v1(),clan_empire.level_of_v1(bigint,integer,integer) from public;
create trigger characters_health_settled before update of total_xp on clan_empire.characters
 for each row when (new.total_xp is distinct from old.total_xp) execute function clan_empire.settle_health_v1();
commit;
