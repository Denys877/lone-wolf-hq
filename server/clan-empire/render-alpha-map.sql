-- Apply once as the table owner on the isolated Render alpha database,
-- after render-alpha-lair.sql.
-- The world map lives inside lair_state, so no row, column or table changes:
-- one index keeps two homes off the same cell, two functions read the others.
begin;
set local lock_timeout='5s';
do $$ begin
 if to_regprocedure('clan_empire.read_lair_state_v1(text,text)') is null
 then raise exception 'lair migration required'; end if;
end $$;
create unique index characters_map_home_v1 on clan_empire.characters ((lair_state#>>'{map,home}'))
 where lair_state#>>'{map,home}' is not null;

-- For a player's own transaction: one map decision at a time, and only then a
-- fresh look at everybody else. No names and nothing about their strength.
create function clan_empire.lock_world_v1(p_account uuid)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
begin
 if p_account is null or p_account::text is distinct from pg_catalog.current_setting('clan_empire.alpha_account',true)
 then raise exception 'account_scope_denied' using errcode='42501'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('clan_empire:world-map:v1',0));
 return (select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
   'home',c.lair_state#>'{map,home}','used',c.lair_state#>'{map,used}',
   'march',c.lair_state#>'{army,march}')),'[]'::jsonb)
  from clan_empire.characters c
  where c.account_id<>p_account and c.lair_state#>>'{map,home}' is not null);
end $$;
revoke all on function clan_empire.lock_world_v1(uuid) from public;
grant execute on function clan_empire.lock_world_v1(uuid) to render_alpha_hunt;

-- For the holder of a live session only; null means the session is not valid.
create function clan_empire.read_world_v1(p_token_hash text,p_subject text)
returns jsonb language sql stable security definer set search_path='' as $$
 select pg_catalog.jsonb_build_object(
  'now',floor(extract(epoch from pg_catalog.clock_timestamp())*1000)::bigint,
  'players',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
    'name',c.nickname,'me',c.account_id=i.account_id,'den',c.lair_state#>'{levels,den}',
    'build',c.lair_state->'build','home',c.lair_state#>'{map,home}','used',c.lair_state#>'{map,used}',
    'march',c.lair_state#>'{army,march}')),'[]'::jsonb)
   from clan_empire.characters c where c.lair_state#>>'{map,home}' is not null))
 from clan_empire.telegram_sessions s
 join clan_empire.identities i on i.provider='telegram' and i.subject=s.subject
 where s.token_hash=p_token_hash and s.subject=p_subject
  and s.revoked_at is null and s.expires_at>pg_catalog.clock_timestamp();
$$;
revoke all on function clan_empire.read_world_v1(text,text) from public;
grant execute on function clan_empire.read_world_v1(text,text) to clan_empire_snapshot_v2_runtime;
commit;
