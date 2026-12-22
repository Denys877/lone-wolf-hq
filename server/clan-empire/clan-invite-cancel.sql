-- Review-only. Actor must come from verified server session.
BEGIN;
CREATE FUNCTION clan_empire.cancel_clan_invitation(p_actor uuid,p_invitation uuid)
RETURNS text LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE v_inv clan_empire.clan_invitations%ROWTYPE; v_role text; v_status text;
BEGIN
 SELECT * INTO v_inv FROM clan_empire.clan_invitations WHERE id=p_invitation FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'invitation_not_found'; END IF;
 SELECT role INTO v_role FROM clan_empire.clan_members WHERE account_id=p_actor AND clan_id=v_inv.clan_id FOR UPDATE;
 IF NOT FOUND OR NOT (v_role='leader' OR (v_role='officer' AND v_inv.inviter_id=p_actor)) THEN
  RAISE EXCEPTION 'forbidden' USING ERRCODE='42501';
 END IF;
 IF v_inv.status<>'pending' THEN RETURN v_inv.status; END IF;
 v_status:=CASE WHEN v_inv.expires_at<=clock_timestamp() THEN 'expired' ELSE 'cancelled' END;
 UPDATE clan_empire.clan_invitations SET status=v_status,resolved_at=clock_timestamp() WHERE id=p_invitation;
 RETURN v_status;
END;$fn$;
REVOKE ALL ON FUNCTION clan_empire.cancel_clan_invitation(uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
COMMIT;
