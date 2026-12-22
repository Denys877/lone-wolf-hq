BEGIN;
DO $test$
DECLARE a uuid; b uuid; c uuid; cid uuid; q uuid; expired uuid;
BEGIN
 INSERT INTO clan_empire.accounts DEFAULT VALUES RETURNING id INTO a;
 INSERT INTO clan_empire.accounts DEFAULT VALUES RETURNING id INTO b;
 INSERT INTO clan_empire.accounts DEFAULT VALUES RETURNING id INTO c;
 cid:=clan_empire.create_clan(a,'Quest Test Pack');
 INSERT INTO clan_empire.clan_members(account_id,clan_id,role) VALUES(b,cid,'member');
 INSERT INTO clan_empire.clan_quests(clan_id,quest_key,starts_at,ends_at,target,xp_reward) VALUES(cid,'hunt',now()-interval '1 hour',now()+interval '1 hour',10,500) RETURNING id INTO q;
 IF clan_empire.credit_clan_quest(q,a,'hunt:1',6) IS DISTINCT FROM 6::bigint THEN RAISE EXCEPTION 'progress mismatch'; END IF;
 IF clan_empire.credit_clan_quest(q,a,'hunt:1',6) IS DISTINCT FROM 6::bigint THEN RAISE EXCEPTION 'duplicate progress'; END IF;
 IF EXISTS(SELECT 1 FROM clan_empire.clan_xp_events WHERE clan_id=cid) THEN RAISE EXCEPTION 'premature reward'; END IF;
 BEGIN
  PERFORM clan_empire.credit_clan_quest(q,c,'hunt:outside',1);
  RAISE EXCEPTION 'outsider allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN
  PERFORM clan_empire.credit_clan_quest(q,b,'hunt:1',6);
  RAISE EXCEPTION 'event conflict accepted' USING ERRCODE='XX000';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'request_conflict' THEN RAISE; END IF; END;
 IF clan_empire.credit_clan_quest(q,b,'hunt:2',8) IS DISTINCT FROM 10::bigint THEN RAISE EXCEPTION 'completion mismatch'; END IF;
 PERFORM clan_empire.credit_clan_quest(q,b,'hunt:2',8);
 PERFORM clan_empire.credit_clan_quest(q,a,'hunt:3',1);
 IF (SELECT xp FROM clan_empire.clan_progression WHERE clan_id=cid) IS DISTINCT FROM 500::bigint OR (SELECT count(*) FROM clan_empire.clan_xp_events WHERE clan_id=cid)<>1 THEN RAISE EXCEPTION 'reward mismatch'; END IF;
 IF (SELECT sum(credited_units) FROM clan_empire.clan_quest_contributions WHERE quest_id=q) IS DISTINCT FROM 10::numeric THEN RAISE EXCEPTION 'contribution mismatch'; END IF;
 INSERT INTO clan_empire.clan_quests(clan_id,quest_key,starts_at,ends_at,target,xp_reward) VALUES(cid,'expired',now()-interval '2 hours',now()-interval '1 hour',1,10) RETURNING id INTO expired;
 BEGIN
  PERFORM clan_empire.credit_clan_quest(expired,a,'late',1);
  RAISE EXCEPTION 'expired quest accepted' USING ERRCODE='XX000';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'quest_inactive' THEN RAISE; END IF; END;
 IF has_function_privilege('authenticated','clan_empire.credit_clan_quest(uuid,uuid,text,bigint)','EXECUTE') THEN RAISE EXCEPTION 'public execution'; END IF;
END;$test$;
ROLLBACK;
