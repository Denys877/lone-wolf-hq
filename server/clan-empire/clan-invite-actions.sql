-- Review-only; caller must derive actor from verified session.
BEGIN;
CREATE FUNCTION clan_empire.send_clan_invitation(p_actor uuid,p_target uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE v_clan uuid; v_id uuid;
BEGIN
 PERFORM id FROM clan_empire.accounts WHERE id IN (p_actor,p_target) ORDER BY id FOR UPDATE;
 SELECT clan_id INTO v_clan FROM clan_empire.clan_members WHERE account_id=p_actor AND role IN ('leader','officer') FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 IF p_target IS NULL OR p_target=p_actor OR NOT EXISTS(SELECT 1 FROM clan_empire.accounts WHERE id=p_target) THEN RAISE EXCEPTION 'invalid_target'; END IF;
 IF EXISTS(SELECT 1 FROM clan_empire.clan_members WHERE account_id=p_target) THEN RAISE EXCEPTION 'already_in_clan'; END IF;
 UPDATE clan_empire.clan_invitations SET status='expired',resolved_at=clock_timestamp()
 WHERE clan_id=v_clan AND invitee_id=p_target AND status='pending' AND expires_at<=clock_timestamp();
 INSERT INTO clan_empire.clan_invitations(clan_id,inviter_id,invitee_id) VALUES(v_clan,p_actor,p_target) RETURNING id INTO v_id;
 RETURN v_id;
END;$fn$;
CREATE FUNCTION clan_empire.respond_clan_invitation(p_actor uuid,p_invitation uuid,p_accept boolean)
RETURNS text LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE v_inv clan_empire.clan_invitations%ROWTYPE; v_status text;
BEGIN
 IF p_accept IS NULL THEN RAISE EXCEPTION 'invalid_response'; END IF;
 PERFORM 1 FROM clan_empire.accounts WHERE id=p_actor FOR UPDATE;
 SELECT * INTO v_inv FROM clan_empire.clan_invitations WHERE id=p_invitation AND invitee_id=p_actor FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'invitation_not_found'; END IF;
 IF v_inv.status<>'pending' THEN RETURN v_inv.status; END IF;
 IF v_inv.expires_at<=clock_timestamp() THEN v_status:='expired';
 ELSIF NOT p_accept THEN v_status:='declined';
 ELSE
  IF NOT EXISTS(SELECT 1 FROM clan_empire.clan_members WHERE account_id=v_inv.inviter_id AND clan_id=v_inv.clan_id AND role IN ('leader','officer') FOR UPDATE) THEN
   v_status:='cancelled';
  ELSE
   INSERT INTO clan_empire.clan_members(account_id,clan_id,role) VALUES(p_actor,v_inv.clan_id,'member');
   v_status:='accepted';
  END IF;
 END IF;
 UPDATE clan_empire.clan_invitations SET status=v_status,resolved_at=clock_timestamp() WHERE id=p_invitation;
 RETURN v_status;
END;$fn$;
REVOKE ALL ON FUNCTION clan_empire.send_clan_invitation(uuid,uuid),clan_empire.respond_clan_invitation(uuid,uuid,boolean) FROM PUBLIC,anon,authenticated,service_role;
COMMIT;
