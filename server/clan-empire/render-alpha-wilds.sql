-- Apply once as the table owner on the isolated Render alpha database,
-- after render-alpha-battle.sql and render-alpha-bosses.sql.
-- Adds one nullable column with the hunter's profile and unfinished wild hunt.
-- No row is rewritten and older code ignores the column. The server owns the
-- material catalog; the table keeps a format check for later additions.
begin;
set local lock_timeout='5s';
do $$ begin
 if to_regprocedure('clan_empire.read_hunt_wins_v1(text,text)') is null or not exists(
  select 1 from pg_catalog.pg_attribute where attrelid='clan_empire.characters'::regclass and attname='active_hunt' and not attisdropped)
 then raise exception 'battle and boss migrations required'; end if;
end $$;
alter table clan_empire.characters add column wild_state jsonb
 constraint wild_state_bounded check (wild_state is null or
  (jsonb_typeof(wild_state)='object' and octet_length(wild_state::text)<=16384));
grant update(wild_state) on clan_empire.characters to render_alpha_hunt;
alter table clan_empire.material_stock drop constraint material_stock_material_id_check,
 add constraint material_stock_material_id_check check (material_id ~ '^[a-z]{3,20}$');

-- For the holder of a live session only. An empty object means no hunts yet.
create function clan_empire.read_wild_state_v1(p_token_hash text,p_subject text)
returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(c.wild_state,'{}'::jsonb)
 from clan_empire.telegram_sessions s
 join clan_empire.identities i on i.provider='telegram' and i.subject=s.subject
 join clan_empire.characters c on c.account_id=i.account_id
 where s.token_hash=p_token_hash and s.subject=p_subject
  and s.revoked_at is null and s.expires_at>pg_catalog.clock_timestamp();
$$;
revoke all on function clan_empire.read_wild_state_v1(text,text) from public;
grant execute on function clan_empire.read_wild_state_v1(text,text) to clan_empire_snapshot_v2_runtime;
commit;
