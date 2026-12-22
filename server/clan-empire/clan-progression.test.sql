BEGIN;
DO $test$
DECLARE a uuid; b uuid; cid uuid; other uuid;
BEGIN
 INSERT INTO clan_empire.accounts DEFAULT VALUES RETURNING id INTO a;
 INSERT INTO clan_empire.accounts DEFAULT VALUES RETURNING id INTO b;
 cid:=clan_empire.create_clan(a,'Progression Pack');
 other:=clan_empire.create_clan(b,'Other Progression Pack');
 IF clan_empire.award_clan_xp(cid,'quest:1',100) IS DISTINCT FROM 100::bigint THEN RAISE EXCEPTION 'award failed'; END IF;
 IF clan_empire.award_clan_xp(cid,'quest:1',100) IS DISTINCT FROM 100::bigint THEN RAISE EXCEPTION 'replay failed'; END IF;
 IF clan_empire.award_clan_xp(cid,'quest:2',50) IS DISTINCT FROM 150::bigint THEN RAISE EXCEPTION 'second award failed'; END IF;
 IF clan_empire.award_clan_xp(other,'quest:1',10) IS DISTINCT FROM 10::bigint THEN RAISE EXCEPTION 'clan isolation failed'; END IF;
 BEGIN
  PERFORM clan_empire.award_clan_xp(cid,'quest:1',101);
  RAISE EXCEPTION 'conflict accepted' USING ERRCODE='XX000';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'request_conflict' THEN RAISE; END IF; END;
 BEGIN
  PERFORM clan_empire.award_clan_xp(cid,'invalid',-1);
  RAISE EXCEPTION 'negative accepted' USING ERRCODE='XX000';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'invalid_clan_xp' THEN RAISE; END IF; END;
 BEGIN
  PERFORM clan_empire.award_clan_xp(cid,'overflow',9007199254740991);
  RAISE EXCEPTION 'overflow accepted';
 EXCEPTION WHEN check_violation THEN NULL; END;
 IF (SELECT xp FROM clan_empire.clan_progression WHERE clan_id=cid) IS DISTINCT FROM 150::bigint OR (SELECT count(*) FROM clan_empire.clan_xp_events WHERE clan_id=cid)<>2 THEN RAISE EXCEPTION 'ledger mismatch'; END IF;
 IF has_function_privilege('authenticated','clan_empire.award_clan_xp(uuid,text,bigint)','EXECUTE') THEN RAISE EXCEPTION 'public execution'; END IF;
END;$test$;
ROLLBACK;
