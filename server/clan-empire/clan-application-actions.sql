-- Review-only; actor must be derived from authenticated server session.
BEGIN;
CREATE FUNCTION clan_empire.submit_clan_application(p_actor uuid,p_clan uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE v_id uuid;
BEGIN
 PERFORM 1 FROM clan_empire.accounts WHERE id=p_actor FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'invalid_account'; END IF;
 IF EXISTS(SELECT 1 FROM clan_empire.clan_members WHERE account_id=p_actor) THEN RAISE EXCEPTION 'already_in_clan'; END IF;
 UPDATE clan_empire.clan_applications SET status='expired',resolved_at=clock_timestamp()
 WHERE applicant_id=p_actor AND clan_id=p_clan AND status='pending' AND expires_at<=clock_timestamp();
 SELECT id INTO v_id FROM clan_empire.clan_applications WHERE applicant_id=p_actor AND clan_id=p_clan AND status='pending';
 IF FOUND THEN RETURN v_id; END IF;
 INSERT INTO clan_empire.clan_applications(clan_id,applicant_id) VALUES(p_clan,p_actor) RETURNING id INTO v_id;
 RETURN v_id;
END;$fn$;
CREATE FUNCTION clan_empire.resolve_clan_application(p_actor uuid,p_application uuid,p_action text)
RETURNS text LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE v_app clan_empire.clan_applications%ROWTYPE; v_applicant uuid; v_status text;
BEGIN
 IF p_action IS NULL OR p_action NOT IN ('accept','decline','withdraw') THEN RAISE EXCEPTION 'invalid_action'; END IF;
 SELECT applicant_id INTO v_applicant FROM clan_empire.clan_applications WHERE id=p_application;
 IF NOT FOUND THEN RAISE EXCEPTION 'application_not_found'; END IF;
 PERFORM 1 FROM clan_empire.accounts WHERE id=v_applicant FOR UPDATE;
 SELECT * INTO v_app FROM clan_empire.clan_applications WHERE id=p_application FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'application_not_found'; END IF;
 IF p_action='withdraw' THEN
  IF p_actor IS DISTINCT FROM v_app.applicant_id THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 ELSE
  PERFORM 1 FROM clan_empire.clan_members WHERE account_id=p_actor AND clan_id=v_app.clan_id AND role IN ('leader','officer') FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 END IF;
 IF v_app.status<>'pending' THEN RETURN v_app.status; END IF;
 IF v_app.expires_at<=clock_timestamp() THEN v_status:='expired';
 ELSIF p_action='withdraw' THEN v_status:='withdrawn';
 ELSIF p_action='decline' THEN v_status:='declined';
 ELSE
  IF EXISTS(SELECT 1 FROM clan_empire.clan_members WHERE account_id=v_applicant) THEN RAISE EXCEPTION 'already_in_clan'; END IF;
  INSERT INTO clan_empire.clan_members(account_id,clan_id,role) VALUES(v_applicant,v_app.clan_id,'member');
  v_status:='accepted';
 END IF;
 UPDATE clan_empire.clan_applications SET status=v_status,resolved_at=clock_timestamp(),resolved_by=p_actor WHERE id=p_application;
 RETURN v_status;
END;$fn$;
REVOKE ALL ON FUNCTION clan_empire.submit_clan_application(uuid,uuid),clan_empire.resolve_clan_application(uuid,uuid,text) FROM PUBLIC,anon,authenticated,service_role;
COMMIT;
