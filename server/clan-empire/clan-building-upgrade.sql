-- Review-only; no public endpoint. Prices must be configured by trusted operator.
BEGIN;
CREATE FUNCTION clan_empire.upgrade_clan_building(p_actor uuid,p_clan uuid,p_building text,p_target integer,p_request uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE prior record; v_level integer; v_xp bigint; rule clan_empire.building_upgrade_rules%ROWTYPE; receipt uuid;
BEGIN
 IF p_actor IS NULL OR p_clan IS NULL OR p_building IS NULL OR p_target IS NULL OR p_target NOT BETWEEN 2 AND 5 OR p_request IS NULL THEN RAISE EXCEPTION 'invalid_upgrade'; END IF;
 PERFORM 1 FROM clan_empire.accounts WHERE id=p_actor FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'invalid_account'; END IF;
 PERFORM 1 FROM clan_empire.clan_members WHERE account_id=p_actor AND clan_id=p_clan AND role='leader' FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 SELECT e.id,e.clan_id,u.building_key,u.to_level INTO prior FROM clan_empire.clan_expenditures e LEFT JOIN clan_empire.clan_building_upgrades u ON u.expenditure_id=e.id WHERE e.actor_id=p_actor AND e.request_id=p_request;
 IF FOUND THEN
  IF prior.clan_id IS DISTINCT FROM p_clan OR prior.building_key IS DISTINCT FROM p_building OR prior.to_level IS DISTINCT FROM p_target THEN RAISE EXCEPTION 'request_conflict'; END IF;
  RETURN prior.id;
 END IF;
 SELECT * INTO rule FROM clan_empire.building_upgrade_rules WHERE building_key=p_building AND target_level=p_target;
 IF NOT FOUND THEN RAISE EXCEPTION 'upgrade_not_configured'; END IF;
 SELECT coalesce((SELECT xp FROM clan_empire.clan_progression WHERE clan_id=p_clan),0) INTO v_xp;
 IF clan_empire.clan_level_for_xp(v_xp)<rule.required_clan_level THEN RAISE EXCEPTION 'clan_level_required'; END IF;
 INSERT INTO clan_empire.clan_buildings(clan_id,building_key) VALUES(p_clan,p_building) ON CONFLICT DO NOTHING;
 SELECT level INTO v_level FROM clan_empire.clan_buildings WHERE clan_id=p_clan AND building_key=p_building FOR UPDATE;
 IF p_target<>v_level+1 THEN RAISE EXCEPTION 'invalid_target_level'; END IF;
 receipt:=clan_empire.debit_clan_treasury(p_actor,p_clan,p_request,rule.gold_cost);
 UPDATE clan_empire.clan_buildings SET level=p_target,updated_at=clock_timestamp() WHERE clan_id=p_clan AND building_key=p_building;
 INSERT INTO clan_empire.clan_building_upgrades(expenditure_id,clan_id,building_key,from_level,to_level) VALUES(receipt,p_clan,p_building,v_level,p_target);
 RETURN receipt;
END;$fn$;
REVOKE ALL ON FUNCTION clan_empire.upgrade_clan_building(uuid,uuid,text,integer,uuid) FROM PUBLIC,anon,authenticated,service_role;
COMMIT;
