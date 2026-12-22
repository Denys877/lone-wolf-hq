-- Review-only; actor derived from verified session.
BEGIN;
CREATE FUNCTION clan_empire.transfer_clan_leadership(p_actor uuid,p_successor uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE v_clan uuid; v_historical boolean;
BEGIN
 IF p_actor IS NULL OR p_successor IS NULL OR p_actor=p_successor THEN RAISE EXCEPTION 'invalid_successor'; END IF;
 PERFORM id FROM clan_empire.accounts WHERE id IN(p_actor,p_successor) ORDER BY id FOR UPDATE;
 PERFORM account_id FROM clan_empire.clan_members WHERE account_id IN(p_actor,p_successor) ORDER BY account_id FOR UPDATE;
 SELECT clan_id INTO v_clan FROM clan_empire.clan_members WHERE account_id=p_actor AND role='leader';
 IF NOT FOUND THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 SELECT historical INTO v_historical FROM clan_empire.clans WHERE id=v_clan AND leader_id=p_actor FOR UPDATE;
 IF NOT FOUND OR v_historical IS DISTINCT FROM false THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 IF NOT EXISTS(SELECT 1 FROM clan_empire.clan_members WHERE account_id=p_successor AND clan_id=v_clan AND role IN ('officer','member')) THEN RAISE EXCEPTION 'invalid_successor'; END IF;
 SET CONSTRAINTS clan_empire.clan_leader_membership DEFERRED;
 UPDATE clan_empire.clan_members SET role='officer' WHERE account_id=p_actor;
 UPDATE clan_empire.clan_members SET role='leader' WHERE account_id=p_successor;
 UPDATE clan_empire.clans SET leader_id=p_successor WHERE id=v_clan;
 SET CONSTRAINTS clan_empire.clan_leader_membership IMMEDIATE;
 RETURN v_clan;
END;$fn$;
REVOKE ALL ON FUNCTION clan_empire.transfer_clan_leadership(uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
COMMIT;
