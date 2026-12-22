-- Review-only; requires existing apply_wallet_event and clan-treasury.sql.
BEGIN;
CREATE FUNCTION clan_empire.donate_clan_gold(p_actor uuid,p_clan uuid,p_request uuid,p_amount bigint)
RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE v_prior clan_empire.clan_donations%ROWTYPE; v_id uuid;
BEGIN
 IF p_actor IS NULL OR p_clan IS NULL OR p_request IS NULL OR p_amount IS NULL OR p_amount<=0 OR p_amount>2147483647 THEN RAISE EXCEPTION 'invalid_donation'; END IF;
 PERFORM 1 FROM clan_empire.accounts WHERE id=p_actor FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'invalid_account'; END IF;
 SELECT * INTO v_prior FROM clan_empire.clan_donations WHERE donor_id=p_actor AND request_id=p_request;
 IF FOUND THEN
  IF v_prior.clan_id<>p_clan OR v_prior.amount<>p_amount THEN RAISE EXCEPTION 'request_conflict'; END IF;
  RETURN v_prior.id;
 END IF;
 PERFORM 1 FROM clan_empire.clan_members WHERE account_id=p_actor AND clan_id=p_clan FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 PERFORM clan_empire.apply_wallet_event(p_actor,'clan-donation:'||p_request::text,-p_amount::integer,0);
 INSERT INTO clan_empire.clan_treasuries(clan_id,gold) VALUES(p_clan,p_amount)
 ON CONFLICT(clan_id) DO UPDATE SET gold=clan_treasuries.gold+EXCLUDED.gold,updated_at=clock_timestamp();
 INSERT INTO clan_empire.clan_donations(clan_id,donor_id,request_id,amount) VALUES(p_clan,p_actor,p_request,p_amount) RETURNING id INTO v_id;
 RETURN v_id;
END;$fn$;
REVOKE ALL ON FUNCTION clan_empire.donate_clan_gold(uuid,uuid,uuid,bigint) FROM PUBLIC,anon,authenticated,service_role;
COMMIT;
