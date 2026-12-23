-- Isolated review draft only. Requires v04 snapshot, materials, potions and daily-login.
-- No v1 changes, login memberships, HTTP endpoints or hosted grants.
begin;
create role clan_empire_snapshot_v2_owner nologin noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls;
create role clan_empire_snapshot_v2_runtime nologin noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls;
grant usage on schema clan_empire to clan_empire_snapshot_v2_owner,clan_empire_snapshot_v2_runtime;
grant execute on function clan_empire.read_atomic_snapshot(text,text) to clan_empire_snapshot_v2_owner;
grant select(id,game_id) on clan_empire.accounts to clan_empire_snapshot_v2_owner;
grant select(account_id,material_id,quantity) on clan_empire.material_stock to clan_empire_snapshot_v2_owner;
grant select(account_id,potion_id,quantity) on clan_empire.potion_stock to clan_empire_snapshot_v2_owner;
grant select(account_id,login_day,step,gold) on clan_empire.daily_login_claims to clan_empire_snapshot_v2_owner;
grant select(account_id,created_at,result) on clan_empire.hunt_receipts to clan_empire_snapshot_v2_owner;
grant execute on function clan_empire.quest_counts(uuid,timestamptz,timestamptz) to clan_empire_snapshot_v2_owner;
grant select(account_id,quest_id,period_start) on clan_empire.quest_claims to clan_empire_snapshot_v2_owner;
grant select(account_id,achievement_id) on clan_empire.character_achievements to clan_empire_snapshot_v2_owner;
do $$
declare t text;
begin
 foreach t in array array['accounts','material_stock','potion_stock','daily_login_claims','hunt_receipts','quest_claims','character_achievements'] loop
  execute format('create policy snapshot_v2_owner_select on clan_empire.%I for select to clan_empire_snapshot_v2_owner using (true)',t);
 end loop;
end $$;

-- STABLE functions called by a single SQL statement share the statement snapshot.
-- Only the authenticated v1 result selects an account, never an input account id.
-- Fixed catalog keys, at most seven resource quantities and one latest claim.
create function clan_empire.read_atomic_snapshot_v2(p_token_hash text,p_subject text)
returns jsonb language sql stable security definer set search_path='' as $$
 with base as materialized (
  select clan_empire.read_atomic_snapshot(p_token_hash,p_subject) as data
 ), windows as materialized (
  select pg_catalog.date_trunc('day',pg_catalog.statement_timestamp() at time zone 'UTC') at time zone 'UTC' as day_start,
         pg_catalog.date_trunc('week',pg_catalog.statement_timestamp() at time zone 'UTC') at time zone 'UTC' as week_start
 )
 select base.data || pg_catalog.jsonb_build_object(
   'materials', coalesce((
     select pg_catalog.jsonb_object_agg(m.material_id,m.quantity)
     from clan_empire.material_stock m where m.account_id=a.id
   ),'{}'::jsonb),
   'potions', coalesce((
     select pg_catalog.jsonb_object_agg(p.potion_id,p.quantity)
     from clan_empire.potion_stock p where p.account_id=a.id
   ),'{}'::jsonb),
   'daily',pg_catalog.jsonb_build_object(
     'utcDay',(pg_catalog.statement_timestamp() at time zone 'UTC')::date,
     'lastClaim',(
       select pg_catalog.jsonb_build_object('day',d.login_day,'step',d.step,'gold',d.gold)
       from clan_empire.daily_login_claims d where d.account_id=a.id
       order by d.login_day desc limit 1
     )
   ),
   'questProgress',pg_catalog.jsonb_build_object(
     'daily',clan_empire.quest_counts(a.id,windows.day_start,windows.day_start+interval '24 hours'),
     'weekly',clan_empire.quest_counts(a.id,windows.week_start,windows.week_start+interval '168 hours'),
     'claimed',coalesce((
       select pg_catalog.jsonb_agg(q.quest_id order by q.quest_id) from clan_empire.quest_claims q
       where q.account_id=a.id and
        ((q.quest_id in ('daily_hunts','daily_wins') and q.period_start=windows.day_start) or
         (q.quest_id in ('weekly_hunts','weekly_wins') and q.period_start=windows.week_start))
     ),'[]'::jsonb)
   ),
   'achievements',coalesce((
     select pg_catalog.jsonb_agg(x.achievement_id order by x.achievement_id)
     from clan_empire.character_achievements x where x.account_id=a.id
   ),'[]'::jsonb)
 )
 from base join clan_empire.accounts a on a.game_id=(base.data->'character'->>'gameId')::uuid
 cross join windows
 where base.data is not null;
$$;
revoke all on function clan_empire.read_atomic_snapshot_v2(text,text) from public,anon,authenticated,service_role,clan_empire_runtime,clan_empire_snapshot_runtime;
alter function clan_empire.read_atomic_snapshot_v2(text,text) owner to clan_empire_snapshot_v2_owner;
grant execute on function clan_empire.read_atomic_snapshot_v2(text,text) to clan_empire_snapshot_v2_runtime;
commit;
