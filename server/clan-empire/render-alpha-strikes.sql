-- Apply once as the table owner on the isolated Render alpha database,
-- after render-alpha-map.sql.
-- Raids between neighbours. A raid lives in the row of the attacker, so no
-- row, column or table changes: one index finds the raids on a lair, and
-- these functions let two lairs meet.
begin;
set local lock_timeout='5s';
do $$ begin
 if to_regprocedure('clan_empire.read_world_v1(text,text)') is null
 then raise exception 'world map migration required'; end if;
end $$;

create index characters_strike_v1 on clan_empire.characters ((lair_state#>>'{army,strike,v}'))
 where lair_state#>>'{army,strike,v}' is not null;

create function clan_empire.lock_world_v2(p_account uuid)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
begin
 if p_account is null or p_account::text is distinct from pg_catalog.current_setting('clan_empire.alpha_account',true)
 then raise exception 'account_scope_denied' using errcode='42501'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('clan_empire:world-map:v1',0));
 return (select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
   'key',c.account_id,'name',c.nickname,'den',c.lair_state#>'{levels,den}','build',c.lair_state->'build',
   'home',c.lair_state#>'{map,home}','used',c.lair_state#>'{map,used}','shield',c.lair_state#>'{map,shield}',
   'struck',c.lair_state#>'{map,struck}','march',c.lair_state#>'{army,march}','strike',c.lair_state#>'{army,strike}')),'[]'::jsonb)
  from clan_empire.characters c
  where c.account_id<>p_account and c.lair_state#>>'{map,home}' is not null);
end $$;
revoke all on function clan_empire.lock_world_v2(uuid) from public;
grant execute on function clan_empire.lock_world_v2(uuid) to render_alpha_hunt;

-- Raids on the player's own lair.
create function clan_empire.read_strikes_v1(p_account uuid)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
begin
 if p_account is null or p_account::text is distinct from pg_catalog.current_setting('clan_empire.alpha_account',true)
 then raise exception 'account_scope_denied' using errcode='42501'; end if;
 return (select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('name',c.nickname,'strike',c.lair_state#>'{army,strike}')),'[]'::jsonb)
  from clan_empire.characters c where c.lair_state#>>'{army,strike,v}'=p_account::text);
end $$;
revoke all on function clan_empire.read_strikes_v1(uuid) from public;
grant execute on function clan_empire.read_strikes_v1(uuid) to render_alpha_hunt;

-- Never waits for the other player: a busy row refuses with 55P03 and the
-- whole transaction is tried again, so two raiders cannot block each other.
create function clan_empire.lock_rival_v1(p_account uuid,p_rival uuid)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare v_state jsonb;
begin
 if p_account is null or p_rival is null or p_account=p_rival or p_account::text is distinct from pg_catalog.current_setting('clan_empire.alpha_account',true)
 then raise exception 'account_scope_denied' using errcode='42501'; end if;
 select c.lair_state into v_state from clan_empire.characters c where c.account_id=p_rival for update nowait;
 return pg_catalog.jsonb_build_object('state',v_state,'strikes',
  (select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('name',c.nickname,'strike',c.lair_state#>'{army,strike}')),'[]'::jsonb)
   from clan_empire.characters c where c.lair_state#>>'{army,strike,v}'=p_rival::text));
end $$;
revoke all on function clan_empire.lock_rival_v1(uuid,uuid) from public;
grant execute on function clan_empire.lock_rival_v1(uuid,uuid) to render_alpha_hunt;

-- Only a raider whose squad has already reached this very neighbour may
-- write there, and only the lair: never a wallet, an item or a character.
create function clan_empire.save_rival_v1(p_account uuid,p_rival uuid,p_state jsonb)
returns boolean language plpgsql volatile security definer set search_path='' as $$
begin
 if p_account is null or p_rival is null or p_account=p_rival or p_account::text is distinct from pg_catalog.current_setting('clan_empire.alpha_account',true)
  or not exists(select 1 from clan_empire.characters c where c.account_id=p_account
   and c.lair_state#>>'{army,strike,v}'=p_rival::text
   and (c.lair_state#>>'{army,strike,there}')::bigint<=extract(epoch from pg_catalog.clock_timestamp())*1000)
 then raise exception 'account_scope_denied' using errcode='42501'; end if;
 update clan_empire.characters c set lair_state=p_state
  where c.account_id=p_rival and c.lair_state#>'{map,home}'=p_state#>'{map,home}';
 return found;
end $$;
revoke all on function clan_empire.save_rival_v1(uuid,uuid,jsonb) from public;
grant execute on function clan_empire.save_rival_v1(uuid,uuid,jsonb) to render_alpha_hunt;

-- For the holder of a live session only; null means the session is not valid.
create function clan_empire.read_lair_strikes_v1(p_token_hash text,p_subject text)
returns jsonb language sql stable security definer set search_path='' as $$
 select (select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('name',c.nickname,'strike',c.lair_state#>'{army,strike}')),'[]'::jsonb)
   from clan_empire.characters c where c.lair_state#>>'{army,strike,v}'=i.account_id::text)
 from clan_empire.telegram_sessions s
 join clan_empire.identities i on i.provider='telegram' and i.subject=s.subject
 where s.token_hash=p_token_hash and s.subject=p_subject
  and s.revoked_at is null and s.expires_at>pg_catalog.clock_timestamp();
$$;
revoke all on function clan_empire.read_lair_strikes_v1(text,text) from public;
grant execute on function clan_empire.read_lair_strikes_v1(text,text) to clan_empire_snapshot_v2_runtime;

-- "key" stays on the server: it only matches a raid with its target.
create function clan_empire.read_world_v2(p_token_hash text,p_subject text)
returns jsonb language sql stable security definer set search_path='' as $$
 select pg_catalog.jsonb_build_object(
  'now',floor(extract(epoch from pg_catalog.clock_timestamp())*1000)::bigint,
  'players',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
    'key',c.account_id,'name',c.nickname,'me',c.account_id=i.account_id,'den',c.lair_state#>'{levels,den}',
    'build',c.lair_state->'build','home',c.lair_state#>'{map,home}','used',c.lair_state#>'{map,used}',
    'shield',c.lair_state#>'{map,shield}','struck',c.lair_state#>'{map,struck}',
    'march',c.lair_state#>'{army,march}','strike',c.lair_state#>'{army,strike}')),'[]'::jsonb)
   from clan_empire.characters c where c.lair_state#>>'{map,home}' is not null))
 from clan_empire.telegram_sessions s
 join clan_empire.identities i on i.provider='telegram' and i.subject=s.subject
 where s.token_hash=p_token_hash and s.subject=p_subject
  and s.revoked_at is null and s.expires_at>pg_catalog.clock_timestamp();
$$;
revoke all on function clan_empire.read_world_v2(text,text) from public;
grant execute on function clan_empire.read_world_v2(text,text) to clan_empire_snapshot_v2_runtime;
commit;
