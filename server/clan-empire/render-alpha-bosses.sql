-- Apply once as the table owner on the isolated Render alpha database.
-- Boss fights settle through the same receipts, wallet and roles as hunts.
-- No row is rewritten. The server owns the enemy catalog; the table keeps a
-- format check, so later enemies need no further migration.
begin;
set local lock_timeout='5s';
alter table clan_empire.hunt_receipts drop constraint hunt_receipts_enemy_id_check,
 add constraint hunt_receipts_enemy_id_check check (enemy_id ~ '^[a-z][a-z_]{2,39}$');

-- Trophy counts for the holder of a live session only.
create function clan_empire.read_hunt_wins_v1(p_token_hash text,p_subject text)
returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce((
   select pg_catalog.jsonb_object_agg(w.enemy_id,w.n) from (
    select h.enemy_id,pg_catalog.count(*) as n from clan_empire.hunt_receipts h
    where h.account_id=i.account_id and h.result->>'victory'='true' group by h.enemy_id
   ) w),'{}'::jsonb)
 from clan_empire.telegram_sessions s
 join clan_empire.identities i on i.provider='telegram' and i.subject=s.subject
 where s.token_hash=p_token_hash and s.subject=p_subject
  and s.revoked_at is null and s.expires_at>pg_catalog.clock_timestamp();
$$;
revoke all on function clan_empire.read_hunt_wins_v1(text,text) from public;
grant execute on function clan_empire.read_hunt_wins_v1(text,text) to clan_empire_snapshot_v2_runtime;
commit;
