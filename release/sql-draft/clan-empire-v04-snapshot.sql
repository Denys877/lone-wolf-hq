-- Draft only. Do not apply to a hosted database without a separate audit/approval.
begin;
create role clan_empire_snapshot_owner nologin noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls;
create role clan_empire_snapshot_runtime nologin noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls;
grant usage on schema clan_empire to clan_empire_snapshot_owner,clan_empire_snapshot_runtime;
-- Only the isolated function owner may read these columns. The runtime has no table grants.
grant select(token_hash,subject,expires_at,revoked_at) on clan_empire.telegram_sessions to clan_empire_snapshot_owner;
grant select(provider,subject,account_id) on clan_empire.identities to clan_empire_snapshot_owner;
grant select(id,game_id) on clan_empire.accounts to clan_empire_snapshot_owner;
grant select(account_id,nickname,form,total_xp,health,health_at,energy,energy_at,rules_version) on clan_empire.characters to clan_empire_snapshot_owner;
grant select on clan_empire.rules to clan_empire_snapshot_owner;
grant select(account_id,gold,crystals) on clan_empire.wallets to clan_empire_snapshot_owner;
grant select(id,account_id,template_id,equipped,upgrade_rank) on clan_empire.inventory_items to clan_empire_snapshot_owner;
grant select(id,slot,rarity,min_level) on clan_empire.item_templates to clan_empire_snapshot_owner;
do $$
declare t text;
begin
 foreach t in array array['telegram_sessions','identities','accounts','characters','rules','wallets','inventory_items','item_templates'] loop
  execute format('create policy snapshot_owner_select on clan_empire.%I for select to clan_empire_snapshot_owner using (true)',t);
 end loop;
end $$;

-- STABLE single statement: all rows and time come from one MVCC view.
-- No SELECT FOR UPDATE, writes, ledger entries, or session extension.
-- The token hash is rechecked here even after trusted backend verification.
create function clan_empire.read_atomic_snapshot(p_token_hash text,p_subject text)
returns jsonb language sql stable security definer set search_path='' as $$
 select pg_catalog.jsonb_build_object(
   'character',pg_catalog.jsonb_build_object(
      'gameId',a.game_id,'nickname',c.nickname,'form',c.form,'totalXp',c.total_xp,
      'health',c.health,'healthAt',floor(extract(epoch from c.health_at)*1000)::bigint,'energy',c.energy,
      'energyAt',floor(extract(epoch from c.energy_at)*1000)::bigint,
      'now',floor(extract(epoch from pg_catalog.statement_timestamp())*1000)::bigint,
      'rules',pg_catalog.jsonb_build_object(
       'maxEnergy',r.max_energy,'regenMs',r.regen_ms,
       'costs',pg_catalog.jsonb_build_object('hunt',r.hunt_cost,'pvp',r.pvp_cost,'training',r.training_cost),
       'xpBase',r.xp_base,'maxLevel',r.max_level,
       'baseStats',pg_catalog.jsonb_build_object('health',r.base_health,'strength',r.base_strength,'defense',r.base_defense,'endurance',r.base_endurance),
       'perLevel',pg_catalog.jsonb_build_object('health',r.health_per_level,'strength',r.strength_per_level,'defense',r.defense_per_level,'endurance',r.endurance_per_level)
      )
   ),
   'wallet',pg_catalog.jsonb_build_object('gold',coalesce(w.gold,0),'crystals',coalesce(w.crystals,0)),
   'items',coalesce((
     select pg_catalog.jsonb_agg(pg_catalog.to_jsonb(b) order by b.id)
     from (
       select it.id,it.template_id as "templateId",it.equipped,it.upgrade_rank as upgrade,t.slot,t.rarity,t.min_level as "minLevel"
       from clan_empire.inventory_items it join clan_empire.item_templates t on t.id=it.template_id
       where it.account_id=c.account_id order by it.id limit 30
     ) b
   ),'[]'::jsonb)
 )
 from clan_empire.telegram_sessions s
 join clan_empire.identities i on i.provider='telegram' and i.subject=s.subject
 join clan_empire.accounts a on a.id=i.account_id
 join clan_empire.characters c on c.account_id=a.id
 join clan_empire.rules r on r.version=c.rules_version
 left join clan_empire.wallets w on w.account_id=c.account_id
 where s.token_hash=p_token_hash and s.subject=p_subject
 and s.revoked_at is null and s.expires_at>pg_catalog.statement_timestamp();
$$;
revoke all on function clan_empire.read_atomic_snapshot(text,text) from public,anon,authenticated,service_role,clan_empire_runtime;
alter function clan_empire.read_atomic_snapshot(text,text) owner to clan_empire_snapshot_owner;
grant execute on function clan_empire.read_atomic_snapshot(text,text) to clan_empire_snapshot_runtime;
-- No login membership or edge route activation in this migration.
commit;
