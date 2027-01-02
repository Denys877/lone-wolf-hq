-- Apply once as the table owner on the isolated Render alpha database,
-- after render-alpha-remedies.sql.
-- From level 25 on every further level asks for four times the experience, as
-- in xpThreshold() of rules.mjs. A wolf above level 25 keeps its level and the
-- share of the next one: its experience beyond level 25 counts four times.
-- Nothing else of a player changes, and the file proves it before the commit.
begin;
set local lock_timeout='5s';
do $$ begin
 if to_regprocedure('clan_empire.settle_health_v1()') is null then raise exception 'remedies migration required'; end if;
end $$;
create temporary table curve_before on commit drop as
 select c.account_id,c.total_xp,clan_empire.level_of_v1(c.total_xp,r.xp_base,r.max_level) as level,r.xp_base,r.max_level,
  md5((to_jsonb(c)-'total_xp')::text) as rest
 from clan_empire.characters c join clan_empire.rules r on r.version=c.rules_version;
-- The level itself does not move, so the health has nothing to settle.
alter table clan_empire.characters disable trigger characters_health_settled;
update clan_empire.characters c set total_xp=c.total_xp+3*(c.total_xp-300*r.xp_base::bigint)
 from clan_empire.rules r where r.version=c.rules_version and c.total_xp>300*r.xp_base::bigint;
alter table clan_empire.characters enable trigger characters_health_settled;
create or replace function clan_empire.level_of_v1(p_xp bigint,p_base integer,p_most integer) returns integer
language plpgsql immutable set search_path='' as $$
declare v integer; v_easy numeric:=300::numeric*p_base; v_xp numeric:=p_xp;
begin
 -- Beyond level 25 four points weigh as much as one did before it.
 if v_xp>v_easy then v_xp:=v_easy+(v_xp-v_easy)/4; end if;
 v:=greatest(1,least(p_most::numeric,floor((1+sqrt(1+8*v_xp/p_base))/2)))::integer;
 while v<p_most and p_base::numeric*(v+1)*v/2<=v_xp loop v:=v+1; end loop;
 while v>1 and p_base::numeric*v*(v-1)/2>v_xp loop v:=v-1; end loop;
 return v;
end $$;
-- One condition of the live shop function changes; the rest of it, its owner and
-- its grants stay as the former migrations left them.
do $$
declare v_was constant text:='xp < xp_base_value*t.min_level*(t.min_level-1)/2 then';
 v_now constant text:='xp < xp_base_value*(t.min_level*(t.min_level-1)/2+3*greatest(0,t.min_level*(t.min_level-1)/2-300)) then'; v_old text;
begin
 v_old:=pg_catalog.pg_get_functiondef('clan_empire.purchase_shop_item(text,text,text,uuid)'::regprocedure);
 if pg_catalog.length(v_old)-pg_catalog.length(pg_catalog.replace(v_old,v_was,''))<>pg_catalog.length(v_was) then raise exception 'unexpected function'; end if;
 execute pg_catalog.replace(v_old,v_was,v_now);
end $$;
do $$ begin
 if (select count(*) from clan_empire.characters)<>(select count(*) from pg_temp.curve_before) or exists(
  select 1 from pg_temp.curve_before b left join clan_empire.characters c using(account_id)
  where c.account_id is null or md5((to_jsonb(c)-'total_xp')::text)<>b.rest
   or clan_empire.level_of_v1(c.total_xp,b.xp_base,b.max_level)<>b.level
   or c.total_xp<>b.total_xp+3*greatest(0,b.total_xp-300*b.xp_base::bigint))
 then raise exception 'level changed'; end if;
end $$;
drop table pg_temp.curve_before;
commit;
