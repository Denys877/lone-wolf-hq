-- Review-only; requires clan-storage.sql. No runtime grants or deployment.
BEGIN;
CREATE FUNCTION clan_empire.create_clan(p_account uuid,p_name text,p_description text DEFAULT '')
RETURNS uuid
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog
AS $fn$
DECLARE v_id uuid; v_name text;
BEGIN
 v_name := regexp_replace(btrim(normalize(p_name,NFKC)), ' +', ' ', 'g');
 IF v_name IS NULL OR char_length(v_name) NOT BETWEEN 3 AND 32
 OR v_name !~ '^[[:alpha:]][[:alnum:] _-]*$' THEN
  RAISE EXCEPTION 'invalid_clan_name' USING ERRCODE='22023';
 END IF;
 IF p_description IS NULL OR char_length(p_description)>500 OR p_description ~ '[[:cntrl:]]' THEN
  RAISE EXCEPTION 'invalid_clan_description' USING ERRCODE='22023';
 END IF;
 -- Serialize creation attempts for the same verified account.
 PERFORM 1 FROM clan_empire.accounts WHERE id=p_account FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'invalid_player' USING ERRCODE='22023'; END IF;
 IF EXISTS(SELECT 1 FROM clan_empire.clan_members WHERE account_id=p_account) THEN
  RAISE EXCEPTION 'already_in_clan' USING ERRCODE='23505';
 END IF;
 INSERT INTO clan_empire.clans(name,description,leader_id)
 VALUES(v_name,btrim(p_description),p_account) RETURNING id INTO v_id;
 INSERT INTO clan_empire.clan_members(account_id,clan_id,role)
 VALUES(p_account,v_id,'leader');
 RETURN v_id;
END;
$fn$;
REVOKE ALL ON FUNCTION clan_empire.create_clan(uuid,text,text) FROM PUBLIC,anon,authenticated,service_role;
COMMIT;
