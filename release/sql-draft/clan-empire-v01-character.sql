-- Review draft: read-only private character snapshot. No hosted deployment.
begin;
create function clan_empire.read_verified_character(p_provider text,p_subject text)
returns jsonb language sql volatile security invoker set search_path='' as $$
  select pg_catalog.jsonb_build_object(
    'gameId',a.game_id,'nickname',c.nickname,'form',c.form,'totalXp',c.total_xp,
    'health',c.health,'energy',c.energy,
    'energyAt',floor(extract(epoch from c.energy_at)*1000)::bigint,
    'now',floor(extract(epoch from pg_catalog.clock_timestamp())*1000)::bigint,
    'rules',pg_catalog.jsonb_build_object(
      'maxEnergy',r.max_energy,'regenMs',r.regen_ms,
      'costs',pg_catalog.jsonb_build_object('hunt',r.hunt_cost,'pvp',r.pvp_cost,'training',r.training_cost),
      'xpBase',r.xp_base,'maxLevel',r.max_level,
      'baseStats',pg_catalog.jsonb_build_object('health',r.base_health,'strength',r.base_strength,'defense',r.base_defense,'endurance',r.base_endurance),
      'perLevel',pg_catalog.jsonb_build_object('health',r.health_per_level,'strength',r.strength_per_level,'defense',r.defense_per_level,'endurance',r.endurance_per_level)
    )
  )
  from clan_empire.identities i
  join clan_empire.accounts a on a.id=i.account_id
  join clan_empire.characters c on c.account_id=a.id
  join clan_empire.rules r on r.version=c.rules_version
  where i.provider=p_provider and i.subject=p_subject;
$$;
revoke all on function clan_empire.read_verified_character(text,text) from public,anon,authenticated,service_role;
grant execute on function clan_empire.read_verified_character(text,text) to service_role;
commit;
