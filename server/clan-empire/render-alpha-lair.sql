-- Apply once as the table owner on the isolated Render alpha database,
-- after render-alpha-wilds.sql.
-- Adds one nullable column with the player's personal lair. No row is
-- rewritten, no table or role is added, and older code ignores the column.
begin;
set local lock_timeout='5s';
do $$ begin
 if to_regprocedure('clan_empire.read_wild_state_v1(text,text)') is null
 then raise exception 'wild hunt migration required'; end if;
end $$;
alter table clan_empire.characters add column lair_state jsonb
 constraint lair_state_bounded check (lair_state is null or
  (jsonb_typeof(lair_state)='object' and octet_length(lair_state::text)<=4096));
grant update(lair_state) on clan_empire.characters to render_alpha_hunt;

-- For the holder of a live session only. An empty object means no lair yet.
create function clan_empire.read_lair_state_v1(p_token_hash text,p_subject text)
returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(c.lair_state,'{}'::jsonb)
 from clan_empire.telegram_sessions s
 join clan_empire.identities i on i.provider='telegram' and i.subject=s.subject
 join clan_empire.characters c on c.account_id=i.account_id
 where s.token_hash=p_token_hash and s.subject=p_subject
  and s.revoked_at is null and s.expires_at>pg_catalog.clock_timestamp();
$$;
revoke all on function clan_empire.read_lair_state_v1(text,text) from public;
grant execute on function clan_empire.read_lair_state_v1(text,text) to clan_empire_snapshot_v2_runtime;
commit;
