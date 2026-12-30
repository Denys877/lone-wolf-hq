-- Apply once as the table owner on the isolated Render alpha database,
-- after render-alpha-guards.sql.
-- A robbed lair burns for an hour and every wolf sees it on the map. The reader
-- of the map now also gives the end of the fire and, for a raid of the last hour,
-- the lair as it was saved: the server counts the battle nobody has counted yet.
-- The state goes to the memory of the server only, never to a page.
-- No table and no row changes. An older server ignores the two new keys.
begin;
set local lock_timeout='5s';
do $$ begin
 if to_regprocedure('clan_empire.read_district_v1(text,text,integer)') is null or to_regprocedure('clan_empire.save_guarded_v1(uuid,uuid,jsonb)') is null
 then raise exception 'guards migration required'; end if;
end $$;
create or replace function clan_empire.read_district_v1(p_token_hash text,p_subject text,p_district integer)
returns jsonb language sql stable security definer set search_path='' as $$
 with arrived as materialized (select v.lair_state#>>'{army,strike,v}' as v from clan_empire.characters v
   where v.lair_state#>>'{army,strike,v}' is not null
    and (v.lair_state#>>'{army,strike,there}')::bigint between extract(epoch from pg_catalog.clock_timestamp())*1000-3600000 and extract(epoch from pg_catalog.clock_timestamp())*1000)
 select pg_catalog.jsonb_build_object(
  'now',floor(extract(epoch from pg_catalog.clock_timestamp())*1000)::bigint,
  'players',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
    'key',w.account_id,'subject',i.subject,'name',w.nickname,'den',w.l#>'{levels,den}','build',w.l->'build','home',w.l#>'{map,home}',
    'shield',w.l#>'{map,shield}','struck',w.l#>'{map,struck}','march',w.march-'units'-'loot','strike',w.strike-'units',
    'squad',w.squad-'units','boss',w.l#>'{map,boss}','clan',m.clan_id,'role',m.role,'fire',w.l#>'{map,fire}',
    'raid',case when w.account_id::text in (select v from arrived) then pg_catalog.jsonb_build_object('state',w.l,'strikes',clan_empire.lair_raids_v1(w.account_id)) end)),'[]'::jsonb)
   from (select c.account_id,c.nickname,c.lair_state||'{}'::jsonb as l,nullif(c.lair_state#>'{army,march}','null'::jsonb) as march,
      nullif(c.lair_state#>'{army,strike}','null'::jsonb) as strike,nullif(c.lair_state#>'{army,boss}','null'::jsonb) as squad from clan_empire.characters c
     where coalesce(c.lair_state#>>'{map,d}','1')=p_district::text and c.lair_state#>>'{map,home}' is not null offset 0) w
   join clan_empire.identities i on i.account_id=w.account_id and i.provider='telegram'
   left join clan_empire.clan_members m on m.account_id=w.account_id),
  'clans',(select coalesce(pg_catalog.jsonb_object_agg(c.id,pg_catalog.jsonb_build_object('name',c.name,'crest',c.crest)),'{}'::jsonb) from clan_empire.clans c),
  'forts',(select clan_empire.forts_world_v1(null)),
  'taken',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(t.place,t.until)),'[]'::jsonb) from clan_empire.map_taken t
   where t.district=p_district and t.until>extract(epoch from pg_catalog.clock_timestamp())*1000))
 from clan_empire.telegram_sessions s
 where s.token_hash=p_token_hash and s.subject=p_subject and s.revoked_at is null and s.expires_at>pg_catalog.clock_timestamp();
$$;
commit;
