BEGIN;
DO $test$
DECLARE a uuid; b uuid; c uuid; cid uuid; req uuid:=gen_random_uuid(); receipt uuid;
BEGIN
 INSERT INTO clan_empire.accounts DEFAULT VALUES RETURNING id INTO a;
 INSERT INTO clan_empire.accounts DEFAULT VALUES RETURNING id INTO b;
 INSERT INTO clan_empire.accounts DEFAULT VALUES RETURNING id INTO c;
 cid:=clan_empire.create_clan(a,'Treasury Spend Pack');
 INSERT INTO clan_empire.clan_members(account_id,clan_id,role) VALUES(b,cid,'officer');
 INSERT INTO clan_empire.clan_treasuries(clan_id,gold) VALUES(cid,100);
 receipt:=clan_empire.debit_clan_treasury(a,cid,req,40);
 IF clan_empire.debit_clan_treasury(a,cid,req,40) IS DISTINCT FROM receipt THEN RAISE EXCEPTION 'replay mismatch'; END IF;
 BEGIN
  PERFORM clan_empire.debit_clan_treasury(a,cid,req,41);
  RAISE EXCEPTION 'conflict accepted' USING ERRCODE='XX000';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'request_conflict' THEN RAISE; END IF; END;
 BEGIN
  PERFORM clan_empire.debit_clan_treasury(a,cid,gen_random_uuid(),61);
  RAISE EXCEPTION 'overdraft accepted' USING ERRCODE='XX000';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'insufficient_clan_gold' THEN RAISE; END IF; END;
 BEGIN
  PERFORM clan_empire.debit_clan_treasury(b,cid,gen_random_uuid(),1);
  RAISE EXCEPTION 'officer debit allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN
  PERFORM clan_empire.debit_clan_treasury(c,cid,gen_random_uuid(),1);
  RAISE EXCEPTION 'outsider debit allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 IF (SELECT gold FROM clan_empire.clan_treasuries WHERE clan_id=cid) IS DISTINCT FROM 60::bigint OR (SELECT count(*) FROM clan_empire.clan_expenditures WHERE clan_id=cid)<>1 THEN RAISE EXCEPTION 'ledger mismatch'; END IF;
 IF NOT EXISTS(SELECT 1 FROM clan_empire.clan_expenditures WHERE id=receipt AND amount=40 AND gold_after=60 AND purpose='construction') THEN RAISE EXCEPTION 'receipt mismatch'; END IF;
 IF has_function_privilege('authenticated','clan_empire.debit_clan_treasury(uuid,uuid,uuid,bigint)','EXECUTE') THEN RAISE EXCEPTION 'public execution'; END IF;
END;$test$;
ROLLBACK;
