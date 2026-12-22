-- Review-only. Internal debit primitive; no public endpoint or personal payout.
BEGIN;
CREATE TABLE clan_empire.clan_expenditures (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 clan_id uuid NOT NULL REFERENCES clan_empire.clans(id),
 actor_id uuid NOT NULL REFERENCES clan_empire.accounts(id),
 request_id uuid NOT NULL,
 purpose text NOT NULL CHECK(purpose IN ('construction')),
 amount bigint NOT NULL CHECK(amount>0),
 gold_after bigint NOT NULL CHECK(gold_after>=0),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 UNIQUE(actor_id,request_id)
);
ALTER TABLE clan_empire.clan_expenditures ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON clan_empire.clan_expenditures FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION clan_empire.debit_clan_treasury(p_actor uuid,p_clan uuid,p_request uuid,p_amount bigint)
RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE prior clan_empire.clan_expenditures%ROWTYPE; v_gold bigint; v_id uuid;
BEGIN
 IF p_actor IS NULL OR p_clan IS NULL OR p_request IS NULL OR p_amount IS NULL OR p_amount<=0 THEN RAISE EXCEPTION 'invalid_expenditure'; END IF;
 PERFORM 1 FROM clan_empire.accounts WHERE id=p_actor FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'invalid_account'; END IF;
 PERFORM 1 FROM clan_empire.clan_members WHERE account_id=p_actor AND clan_id=p_clan AND role='leader' FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 SELECT * INTO prior FROM clan_empire.clan_expenditures WHERE actor_id=p_actor AND request_id=p_request;
 IF FOUND THEN
  IF prior.clan_id<>p_clan OR prior.amount<>p_amount THEN RAISE EXCEPTION 'request_conflict'; END IF;
  RETURN prior.id;
 END IF;
 UPDATE clan_empire.clan_treasuries SET gold=gold-p_amount,updated_at=clock_timestamp() WHERE clan_id=p_clan AND gold>=p_amount RETURNING gold INTO v_gold;
 IF NOT FOUND THEN RAISE EXCEPTION 'insufficient_clan_gold'; END IF;
 INSERT INTO clan_empire.clan_expenditures(clan_id,actor_id,request_id,purpose,amount,gold_after) VALUES(p_clan,p_actor,p_request,'construction',p_amount,v_gold) RETURNING id INTO v_id;
 RETURN v_id;
END;$fn$;
REVOKE ALL ON FUNCTION clan_empire.debit_clan_treasury(uuid,uuid,uuid,bigint) FROM PUBLIC,anon,authenticated,service_role;
COMMIT;
