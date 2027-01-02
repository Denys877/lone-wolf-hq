-- Review only. Isolated PostgreSQL CI; never apply to hosted projects.
BEGIN;
DO $$ BEGIN
 IF current_database() NOT IN ('empire_ci','empire_device_alpha') THEN RAISE EXCEPTION 'disposable database required'; END IF;
END $$;
-- Keep raw sessions out of the training role. The row share lock lasts until commit,
-- so concurrent logout either wins first or waits until this mutation finishes.
CREATE FUNCTION clan_empire.lock_data_mutation_subject(p_token_hash text)
RETURNS text LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE s text;
BEGIN
 PERFORM clan_empire.require_data_actor();
 IF p_token_hash IS NULL OR p_token_hash !~ '^[0-9a-f]{64}$' THEN RAISE EXCEPTION 'invalid_request' USING ERRCODE='22023'; END IF;
 SELECT t.subject INTO s FROM clan_empire.telegram_sessions t
 WHERE t.token_hash=p_token_hash AND t.revoked_at IS NULL AND t.expires_at>pg_catalog.clock_timestamp() FOR SHARE;
 IF s IS NULL OR NOT EXISTS(SELECT 1 FROM clan_empire.data_api_testers t WHERE t.subject=s) THEN
  RAISE EXCEPTION 'invalid_credentials' USING ERRCODE='42501';
 END IF;
 RETURN s;
END $$;
REVOKE ALL ON FUNCTION clan_empire.lock_data_mutation_subject(text) FROM PUBLIC,anon,authenticated,service_role;
ALTER FUNCTION clan_empire.lock_data_mutation_subject(text) OWNER TO clan_empire_runtime;
GRANT EXECUTE ON FUNCTION clan_empire.lock_data_mutation_subject(text) TO clan_empire_training_runtime;
-- Only append the existing level/achievement records, never modify or delete them.
GRANT SELECT(account_id,achievement_id),INSERT(account_id,achievement_id) ON clan_empire.character_achievements TO clan_empire_training_runtime;
GRANT INSERT(account_id,event_key,event_type,details) ON clan_empire.character_chronicle TO clan_empire_training_runtime;
CREATE POLICY data_training_achievement_read ON clan_empire.character_achievements FOR SELECT TO clan_empire_training_runtime USING(true);
CREATE POLICY data_training_achievement_insert ON clan_empire.character_achievements FOR INSERT TO clan_empire_training_runtime WITH CHECK(true);
CREATE POLICY data_training_chronicle_insert ON clan_empire.character_chronicle FOR INSERT TO clan_empire_training_runtime WITH CHECK(true);
-- All values except opaque session hash/request UUID are derived from persistent state.
CREATE FUNCTION clan_empire_data_api.training_resolve(p_token_hash text,p_request_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE s text; c record; receipt jsonb; now_ms bigint; at_ms bigint; ticks bigint;
 restored integer; new_energy integer; new_xp bigint; old_level integer; new_level integer; tier integer; achievement text;
BEGIN
 IF p_request_id IS NULL OR p_request_id::text !~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' THEN
  RAISE EXCEPTION 'invalid_request' USING ERRCODE='22023';
 END IF;
 s:=clan_empire.lock_data_mutation_subject(p_token_hash);
 SELECT ch.account_id,ch.total_xp,ch.energy, floor(extract(epoch from ch.energy_at)*1000)::bigint AS energy_at_ms,
  r.max_energy,r.regen_ms,r.training_cost,r.xp_base,r.max_level INTO c
 FROM clan_empire.identities i JOIN clan_empire.characters ch ON ch.account_id=i.account_id
 JOIN clan_empire.rules r ON r.version=ch.rules_version
 WHERE i.provider='telegram' AND i.subject=s FOR UPDATE OF ch;
 IF NOT FOUND THEN RETURN pg_catalog.jsonb_build_object('error','character_not_found'); END IF;
 SELECT tr.result INTO receipt FROM clan_empire.training_receipts tr WHERE tr.account_id=c.account_id AND tr.request_id=p_request_id;
 IF FOUND THEN RETURN receipt; END IF;
 now_ms:=floor(extract(epoch from pg_catalog.clock_timestamp())*1000)::bigint;
 at_ms:=c.energy_at_ms;
 IF at_ms<0 OR at_ms>now_ms OR c.energy<0 OR c.energy>c.max_energy OR c.total_xp>9007199254740986 THEN
  RAISE EXCEPTION 'invalid_training_state' USING ERRCODE='22023';
 END IF;
 ticks:=(now_ms-at_ms)/c.regen_ms;
 IF ticks>=c.max_energy-c.energy THEN restored:=c.max_energy; at_ms:=now_ms;
 ELSE restored:=c.energy+ticks::integer; at_ms:=at_ms+ticks*c.regen_ms; END IF;
 IF restored<c.training_cost THEN RETURN pg_catalog.jsonb_build_object('error','insufficient_energy'); END IF;
 new_energy:=restored-c.training_cost; new_xp:=c.total_xp+5;
 -- Exact integer threshold, four times as steep from level 25, same as rules.mjs.
 SELECT max(l) INTO old_level FROM pg_catalog.generate_series(1,c.max_level) AS levels(l)
 WHERE c.xp_base::bigint*(l*(l-1)/2+3*greatest(0,l*(l-1)/2-300))<=c.total_xp;
 SELECT max(l) INTO new_level FROM pg_catalog.generate_series(1,c.max_level) AS levels(l)
 WHERE c.xp_base::bigint*(l*(l-1)/2+3*greatest(0,l*(l-1)/2-300))<=new_xp;
 receipt:=pg_catalog.jsonb_build_object('xp',5,'level',new_level,'energy',new_energy);
 UPDATE clan_empire.characters SET total_xp=new_xp,energy=new_energy,energy_at=pg_catalog.to_timestamp(at_ms::double precision/1000)
 WHERE account_id=c.account_id;
 INSERT INTO clan_empire.training_receipts(account_id,request_id,result) VALUES(c.account_id,p_request_id,receipt);
 IF new_level>old_level THEN
  INSERT INTO clan_empire.character_chronicle(account_id,event_key,event_type,details)
  VALUES(c.account_id,'training-level:'||p_request_id,'level_up',pg_catalog.jsonb_build_object('from',old_level,'to',new_level));
  FOREACH tier IN ARRAY ARRAY[10,25,50,100] LOOP
   IF old_level<tier AND tier<=new_level THEN
    INSERT INTO clan_empire.character_chronicle(account_id,event_key,event_type,details)
    VALUES(c.account_id,'training-title:'||p_request_id||':'||tier,'title_unlock',pg_catalog.jsonb_build_object('level',tier));
    achievement:='level_'||tier;
    INSERT INTO clan_empire.character_achievements(account_id,achievement_id) VALUES(c.account_id,achievement)
    ON CONFLICT(account_id,achievement_id) DO NOTHING;
    IF FOUND THEN
     INSERT INTO clan_empire.character_chronicle(account_id,event_key,event_type,details)
     VALUES(c.account_id,'achievement:'||achievement,'achievement',pg_catalog.jsonb_build_object('achievementId',achievement));
    END IF;
   END IF;
  END LOOP;
 END IF;
 RETURN receipt;
END $$;
REVOKE ALL ON FUNCTION clan_empire_data_api.training_resolve(text,uuid) FROM PUBLIC,anon,authenticated,service_role;
ALTER FUNCTION clan_empire_data_api.training_resolve(text,uuid) OWNER TO clan_empire_training_runtime;
GRANT EXECUTE ON FUNCTION clan_empire_data_api.training_resolve(text,uuid) TO authenticated;
COMMIT;
