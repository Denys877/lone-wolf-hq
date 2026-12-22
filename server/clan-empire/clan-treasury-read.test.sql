BEGIN;
DO $test$
DECLARE a uuid; b uuid; cid uuid; first_id uuid; second_id uuid;
BEGIN
 INSERT INTO clan_empire.accounts DEFAULT VALUES RETURNING id INTO a;
 INSERT INTO clan_empire.accounts DEFAULT VALUES RETURNING id INTO b;
 cid:=clan_empire.create_clan(a,'Treasury Read Pack');
 IF clan_empire.read_clan_treasury(a,cid) IS DISTINCT FROM 0::bigint THEN RAISE EXCEPTION 'empty balance'; END IF;
 INSERT INTO clan_empire.clan_treasuries(clan_id,gold) VALUES(cid,30);
 INSERT INTO clan_empire.clan_donations(clan_id,donor_id,request_id,amount,created_at) VALUES(cid,a,gen_random_uuid(),10,clock_timestamp()-interval '1 day') RETURNING id INTO first_id;
 INSERT INTO clan_empire.clan_donations(clan_id,donor_id,request_id,amount) VALUES(cid,a,gen_random_uuid(),20) RETURNING id INTO second_id;
 IF clan_empire.read_clan_treasury(a,cid) IS DISTINCT FROM 30::bigint THEN RAISE EXCEPTION 'balance mismatch'; END IF;
 IF (SELECT donation_id FROM clan_empire.read_clan_donations(a,cid,1,0)) IS DISTINCT FROM second_id OR (SELECT donation_id FROM clan_empire.read_clan_donations(a,cid,1,1)) IS DISTINCT FROM first_id THEN RAISE EXCEPTION 'pagination mismatch'; END IF;
 BEGIN
  PERFORM clan_empire.read_clan_treasury(b,cid);
  RAISE EXCEPTION 'outsider balance access';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN
  PERFORM clan_empire.read_clan_donations(b,cid);
  RAISE EXCEPTION 'outsider history access';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN
  PERFORM clan_empire.read_clan_donations(a,cid,51,0);
  RAISE EXCEPTION 'invalid limit accepted' USING ERRCODE='XX000';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'invalid_pagination' THEN RAISE; END IF; END;
 IF has_function_privilege('authenticated','clan_empire.read_clan_treasury(uuid,uuid)','EXECUTE') OR has_function_privilege('authenticated','clan_empire.read_clan_donations(uuid,uuid,integer,integer)','EXECUTE') THEN RAISE EXCEPTION 'public execution'; END IF;
END;$test$;
ROLLBACK;
