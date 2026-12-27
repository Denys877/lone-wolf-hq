-- Apply once as the table owner on the isolated Render alpha database,
-- after render-alpha-quests.sql.
-- What a visitor sees in the camp of any other wolf: the look, the worn things,
-- the buildings and the fire pit. Reads only. Warriors, wood, gold, squads and
-- ids are not returned: finding those out is what scouts are paid for.
begin;
set local lock_timeout='5s';
do $$ begin
 if to_regprocedure('clan_empire.player_key_v1(uuid)') is null or to_regprocedure('clan_empire.read_wild_state_v1(text,text)') is null
 then raise exception 'friends migration required'; end if;
end $$;

-- Null without a session; {"error":...} for a wolf that is gone.
create function clan_empire.read_yard_v1(p_token_hash text,p_subject text,p_key text)
returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce((
  select pg_catalog.jsonb_build_object('now',floor(extract(epoch from pg_catalog.clock_timestamp())*1000)::bigint,
   'form',c.form,'levels',c.lair_state->'levels','build',c.lair_state->'build','pit',c.wild_state->'pit',
   'worn',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('slot',t.slot,'rarity',t.rarity) order by t.slot),'[]'::jsonb)
    from clan_empire.inventory_items i join clan_empire.item_templates t on t.id=i.template_id
    where i.account_id=c.account_id and i.equipped))
  from clan_empire.characters c where clan_empire.player_key_v1(c.account_id)=p_key
 ),'{"error":"player_unavailable"}'::jsonb)
 from clan_empire.telegram_sessions s
 join clan_empire.identities i on i.provider='telegram' and i.subject=s.subject
 join clan_empire.characters me on me.account_id=i.account_id
 where s.token_hash=p_token_hash and s.subject=p_subject
  and s.revoked_at is null and s.expires_at>pg_catalog.clock_timestamp();
$$;
revoke all on function clan_empire.read_yard_v1(text,text,text) from public;
grant execute on function clan_empire.read_yard_v1(text,text,text) to clan_empire_snapshot_v2_runtime;
commit;
