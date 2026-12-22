BEGIN;
DO $test$
DECLARE a uuid; b uuid; cid uuid; req uuid:=gen_random_uuid(); receipt uuid;
BEGIN
 a:=clan_empire.register_verified_identity('telegram','987654771','Donation test','black');
 b:=clan_empire.register_verified_identity('telegram','987654772','Outsider test','black');
 cid:=clan_empire.create_clan(a,'Donation Pack');
 PERFORM clan_empire.apply_wallet_event(a,'test:fund',100,0);
 receipt:=clan_empire.donate_clan_gold(a,cid,req,40);
 IF clan_empire.donate_clan_gold(a,cid,req,40)<>receipt THEN RAISE EXCEPTION 'replay mismatch'; END IF;
 BEGIN
  PERFORM clan_empire.donate_clan_gold(a,cid,req,41);
  RAISE EXCEPTION 'conflict accepted' USING ERRCODE='XX000';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'request_conflict' THEN RAISE; END IF;
 END;
 BEGIN
  PERFORM clan_empire.donate_clan_gold(a,cid,gen_random_uuid(),61);
  RAISE EXCEPTION 'overdraft accepted';
 EXCEPTION WHEN check_violation THEN NULL;
 END;
 BEGIN
  PERFORM clan_empire.donate_clan_gold(b,cid,gen_random_uuid(),1);
  RAISE EXCEPTION 'outsider accepted';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 IF (SELECT gold FROM clan_empire.wallets WHERE account_id=a) IS DISTINCT FROM 60::bigint OR (SELECT gold FROM clan_empire.clan_treasuries WHERE clan_id=cid) IS DISTINCT FROM 40::bigint OR (SELECT count(*) FROM clan_empire.clan_donations WHERE clan_id=cid)<>1 OR (SELECT count(*) FROM clan_empire.wallet_events WHERE account_id=a)<>2 THEN RAISE EXCEPTION 'ledger mismatch'; END IF;
 IF has_function_privilege('authenticated','clan_empire.donate_clan_gold(uuid,uuid,uuid,bigint)','EXECUTE') THEN RAISE EXCEPTION 'public execution'; END IF;
END;$test$;
ROLLBACK;
