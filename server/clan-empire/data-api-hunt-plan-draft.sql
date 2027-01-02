-- Isolated parity stage only: no mutation, no RPC exposure, no random loot.
BEGIN;
DO $$ BEGIN
 IF current_database() NOT IN ('empire_ci','empire_device_alpha') THEN RAISE EXCEPTION 'disposable database required'; END IF;
END $$;
CREATE FUNCTION clan_empire.plan_data_hunt(p_state jsonb,p_enemy text,p_now bigint,p_rules jsonb,p_bonuses jsonb)
RETURNS jsonb LANGUAGE plpgsql IMMUTABLE SECURITY INVOKER SET search_path='' AS $$
DECLARE
 xp bigint; hp bigint; energy bigint; energy_at bigint; health_at bigint; max_energy bigint; regen_ms bigint; cost bigint;
 xp_base bigint; max_level integer; base_health bigint; base_strength bigint; base_defense bigint;
 health_step bigint; strength_step bigint; defense_step bigint; bonus_strength bigint; bonus_defense bigint; bonus_endurance bigint;
 player_level integer; new_level integer; max_health bigint; restored_hp bigint; st bigint; df bigint; mitigation bigint;
 enemy_level integer; enemy_hp bigint; enemy_st bigint; enemy_df bigint; enemy_xp bigint; enemy_gold bigint; drops jsonb;
 ticks bigint; dealt bigint; received bigint; turn integer; won boolean; gained bigint;
 rounds jsonb:='[]'::jsonb;
BEGIN
 xp:=(p_state->>'totalXp')::bigint; hp:=(p_state->>'health')::bigint; energy:=(p_state->>'energy')::bigint;
 energy_at:=(p_state->>'energyAt')::bigint; health_at:=(p_state->>'healthAt')::bigint;
 max_energy:=(p_rules->>'maxEnergy')::bigint; regen_ms:=(p_rules->>'regenMs')::bigint; cost:=(p_rules#>>'{costs,hunt}')::bigint;
 xp_base:=(p_rules->>'xpBase')::bigint; max_level:=(p_rules->>'maxLevel')::integer;
 base_health:=(p_rules#>>'{baseStats,health}')::bigint; base_strength:=(p_rules#>>'{baseStats,strength}')::bigint; base_defense:=(p_rules#>>'{baseStats,defense}')::bigint;
 health_step:=(p_rules#>>'{perLevel,health}')::bigint; strength_step:=(p_rules#>>'{perLevel,strength}')::bigint; defense_step:=(p_rules#>>'{perLevel,defense}')::bigint;
 bonus_strength:=(p_bonuses->>'strength')::bigint; bonus_defense:=(p_bonuses->>'defense')::bigint; bonus_endurance:=(p_bonuses->>'endurance')::bigint;
 IF (xp BETWEEN 0 AND 9007199254740991 AND p_now BETWEEN 0 AND 9007199254740991
     AND max_energy BETWEEN 1 AND 1000000 AND regen_ms BETWEEN 1 AND 86400000 AND cost BETWEEN 1 AND max_energy
     AND xp_base BETWEEN 1 AND 1000000 AND max_level BETWEEN 1 AND 10000
     AND base_health BETWEEN 1 AND 1000000 AND base_strength BETWEEN 1 AND 1000000 AND base_defense BETWEEN 1 AND 1000000
     AND health_step BETWEEN 0 AND 1000000 AND strength_step BETWEEN 0 AND 1000000 AND defense_step BETWEEN 0 AND 1000000
     AND (p_rules#>>'{costs,pvp}')::bigint BETWEEN 1 AND max_energy AND (p_rules#>>'{costs,training}')::bigint BETWEEN 1 AND max_energy
     AND (p_rules#>>'{baseStats,endurance}')::bigint BETWEEN 1 AND 1000000 AND (p_rules#>>'{perLevel,endurance}')::bigint BETWEEN 0 AND 1000000) IS NOT TRUE THEN
  RAISE EXCEPTION 'invalid_integer' USING ERRCODE='22023';
 END IF;
 SELECT max(l) INTO player_level FROM pg_catalog.generate_series(1,max_level) AS levels(l) WHERE xp_base*(l*(l-1)/2+3*greatest(0,l*(l-1)/2-300))<=xp;
 max_health:=base_health+(player_level-1)*health_step;
 IF (hp BETWEEN 0 AND max_health AND health_at BETWEEN 0 AND p_now) IS NOT TRUE THEN RAISE EXCEPTION 'invalid_health_state' USING ERRCODE='22023'; END IF;
 ticks:=(p_now-health_at)*max_health/6000000;
 IF hp+ticks>=max_health THEN hp:=max_health; health_at:=p_now; ELSE hp:=hp+ticks; health_at:=least(p_now,health_at+ceil(ticks*6000000::numeric/max_health)::bigint); END IF;
 IF hp=0 THEN RAISE EXCEPTION 'character_recovering' USING ERRCODE='22023'; END IF;
 restored_hp:=hp;
 IF (bonus_strength BETWEEN 0 AND 9000 AND bonus_defense BETWEEN 0 AND 9000 AND bonus_endurance BETWEEN 0 AND 9000) IS NOT TRUE THEN
  RAISE EXCEPTION 'invalid_equipment_bonus' USING ERRCODE='22023';
 END IF;
 CASE p_enemy
 WHEN 'forest_beast' THEN enemy_level:=1;enemy_hp:=35;enemy_st:=5;enemy_df:=2;enemy_xp:=20;enemy_gold:=10;drops:='{"hide":1,"bone":1}';
 WHEN 'wild_wolf' THEN enemy_level:=5;enemy_hp:=70;enemy_st:=12;enemy_df:=5;enemy_xp:=40;enemy_gold:=20;drops:='{"hide":2,"fang":1}';
 WHEN 'dark_hunter' THEN enemy_level:=10;enemy_hp:=130;enemy_st:=22;enemy_df:=10;enemy_xp:=75;enemy_gold:=40;drops:='{"bone":2,"ore":1}';
 WHEN 'pack_leader' THEN enemy_level:=25;enemy_hp:=300;enemy_st:=50;enemy_df:=25;enemy_xp:=160;enemy_gold:=80;drops:='{"fang":2,"ore":2}';
 WHEN 'ancient_predator' THEN enemy_level:=50;enemy_hp:=650;enemy_st:=100;enemy_df:=50;enemy_xp:=350;enemy_gold:=160;drops:='{"ore":3,"essence":1}';
 ELSE RAISE EXCEPTION 'enemy_unavailable' USING ERRCODE='22023';
 END CASE;
 IF player_level<enemy_level THEN RAISE EXCEPTION 'enemy_unavailable' USING ERRCODE='22023'; END IF;
 IF (energy BETWEEN 0 AND max_energy AND energy_at BETWEEN 0 AND p_now) IS NOT TRUE THEN RAISE EXCEPTION 'invalid_integer' USING ERRCODE='22023'; END IF;
 ticks:=(p_now-energy_at)/regen_ms;
 IF ticks>=max_energy-energy THEN energy:=max_energy;energy_at:=p_now;
 ELSE energy:=energy+ticks;energy_at:=energy_at+ticks*regen_ms; END IF;
 IF energy<cost THEN RAISE EXCEPTION 'insufficient_energy' USING ERRCODE='22023'; END IF;
 energy:=energy-cost;
 st:=base_strength+(player_level-1)*strength_step+bonus_strength;
 df:=base_defense+(player_level-1)*defense_step+bonus_defense;
 mitigation:=least(20,bonus_endurance/5);
 FOR turn IN 1..100 LOOP
  EXIT WHEN hp<=0 OR enemy_hp<=0;
  dealt:=least(enemy_hp,greatest(1,st-enemy_df)); enemy_hp:=enemy_hp-dealt;
  IF enemy_hp=0 THEN received:=0;
  ELSE received:=least(hp,greatest(1,(greatest(1,enemy_st-df)*(100-mitigation)+99)/100)); END IF;
  hp:=hp-received;
  rounds:=rounds||pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object('turn',turn,'dealt',dealt,'received',received,'health',hp,'enemyHealth',enemy_hp));
 END LOOP;
 won:=enemy_hp=0; gained:=CASE WHEN won THEN enemy_xp ELSE 0 END;
 IF xp+gained>9007199254740991 THEN RAISE EXCEPTION 'invalid_integer' USING ERRCODE='22023'; END IF;
 xp:=xp+gained;
 SELECT max(l) INTO new_level FROM pg_catalog.generate_series(1,max_level) AS levels(l) WHERE xp_base*(l*(l-1)/2+3*greatest(0,l*(l-1)/2-300))<=xp;
 IF hp<restored_hp THEN health_at:=p_now; END IF;
 RETURN pg_catalog.jsonb_build_object('enemyId',p_enemy,'victory',won,'rounds',rounds,'xp',gained,'level',new_level,
  'state',pg_catalog.jsonb_build_object('energy',energy,'energyAt',energy_at,'health',hp,'totalXp',xp,'healthAt',health_at),
  'reward',pg_catalog.jsonb_build_object('gold',CASE WHEN won THEN enemy_gold ELSE 0 END,'crystals',0),
  'materials',CASE WHEN won THEN drops ELSE '{}'::jsonb END);
END $$;
REVOKE ALL ON FUNCTION clan_empire.plan_data_hunt(jsonb,text,bigint,jsonb,jsonb) FROM PUBLIC,anon,authenticated,service_role,clan_empire_runtime;
GRANT EXECUTE ON FUNCTION clan_empire.plan_data_hunt(jsonb,text,bigint,jsonb,jsonb) TO clan_empire_hunt_runtime;
COMMIT;
