-- Review-only. Historical HQ is excluded from generic membership mutations.
BEGIN;
CREATE FUNCTION clan_empire.manage_clan_member(p_actor uuid,p_target uuid,p_action text)
RETURNS text LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE v_actor clan_empire.clan_members%ROWTYPE; v_target clan_empire.clan_members%ROWTYPE; v_historical boolean;
BEGIN
 IF p_actor IS NULL OR p_target IS NULL OR p_action IS NULL OR p_action NOT IN ('leave','remove','promote','demote') THEN RAISE EXCEPTION 'invalid_action'; END IF;
 PERFORM id FROM clan_empire.accounts WHERE id IN(p_actor,p_target) ORDER BY id FOR UPDATE;
 PERFORM account_id FROM clan_empire.clan_members WHERE account_id IN(p_actor,p_target) ORDER BY account_id FOR UPDATE;
 SELECT * INTO v_actor FROM clan_empire.clan_members WHERE account_id=p_actor;
 IF NOT FOUND THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 SELECT * INTO v_target FROM clan_empire.clan_members WHERE account_id=p_target AND clan_id=v_actor.clan_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 SELECT historical INTO v_historical FROM clan_empire.clans WHERE id=v_actor.clan_id;
 IF v_historical IS DISTINCT FROM false THEN RAISE EXCEPTION 'historical_clan_protected' USING ERRCODE='42501'; END IF;
 IF p_action='leave' AND p_actor=p_target AND v_actor.role<>'leader' THEN
  DELETE FROM clan_empire.clan_members WHERE account_id=p_target;
  RETURN 'left';
 ELSIF p_action='remove' AND p_actor<>p_target AND ((v_actor.role='leader' AND v_target.role IN ('officer','member')) OR (v_actor.role='officer' AND v_target.role='member')) THEN
  DELETE FROM clan_empire.clan_members WHERE account_id=p_target;
  RETURN 'removed';
 ELSIF p_action='promote' AND v_actor.role='leader' AND v_target.role='member' THEN
  UPDATE clan_empire.clan_members SET role='officer' WHERE account_id=p_target;
  RETURN 'officer';
 ELSIF p_action='demote' AND v_actor.role='leader' AND v_target.role='officer' THEN
  UPDATE clan_empire.clan_members SET role='member' WHERE account_id=p_target;
  RETURN 'member';
 END IF;
 RAISE EXCEPTION 'forbidden' USING ERRCODE='42501';
END;$fn$;
REVOKE ALL ON FUNCTION clan_empire.manage_clan_member(uuid,uuid,text) FROM PUBLIC,anon,authenticated,service_role;
COMMIT;
