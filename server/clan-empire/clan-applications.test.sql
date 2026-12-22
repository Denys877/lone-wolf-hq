BEGIN;
DO $test$
DECLARE a uuid; b uuid; c uuid; d uuid; cid uuid; app uuid;
BEGIN
 INSERT INTO clan_empire.accounts DEFAULT VALUES RETURNING id INTO a;
 INSERT INTO clan_empire.accounts DEFAULT VALUES RETURNING id INTO b;
 INSERT INTO clan_empire.accounts DEFAULT VALUES RETURNING id INTO c;
 INSERT INTO clan_empire.accounts DEFAULT VALUES RETURNING id INTO d;
 cid:=clan_empire.create_clan(a,'Northern Pack');
 IF NOT EXISTS(SELECT 1 FROM clan_empire.search_clans('NORTHERN') WHERE clan_id=cid AND member_count=1) THEN RAISE EXCEPTION 'search failed'; END IF;
 IF EXISTS(SELECT 1 FROM clan_empire.search_clans('%') WHERE clan_id=cid) THEN RAISE EXCEPTION 'wildcard search'; END IF;
 app:=clan_empire.submit_clan_application(b,cid);
 IF clan_empire.submit_clan_application(b,cid)<>app THEN RAISE EXCEPTION 'duplicate application'; END IF;
 BEGIN
  PERFORM clan_empire.resolve_clan_application(c,app,'accept');
  RAISE EXCEPTION 'outsider accepted';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 IF clan_empire.resolve_clan_application(a,app,'accept')<>'accepted' THEN RAISE EXCEPTION 'accept failed'; END IF;
 IF clan_empire.resolve_clan_application(a,app,'accept')<>'accepted' THEN RAISE EXCEPTION 'retry failed'; END IF;
 IF NOT EXISTS(SELECT 1 FROM clan_empire.clan_members WHERE account_id=b AND clan_id=cid AND role='member') THEN RAISE EXCEPTION 'membership missing'; END IF;
 app:=clan_empire.submit_clan_application(c,cid);
 IF clan_empire.resolve_clan_application(c,app,'withdraw')<>'withdrawn' THEN RAISE EXCEPTION 'withdraw failed'; END IF;
 app:=clan_empire.submit_clan_application(c,cid);
 IF clan_empire.resolve_clan_application(a,app,'decline')<>'declined' THEN RAISE EXCEPTION 'decline failed'; END IF;
 app:=clan_empire.submit_clan_application(d,cid);
 UPDATE clan_empire.clan_applications SET created_at=clock_timestamp()-interval '8 days',expires_at=clock_timestamp()-interval '1 day' WHERE id=app;
 IF clan_empire.resolve_clan_application(a,app,'accept')<>'expired' THEN RAISE EXCEPTION 'expiry failed'; END IF;
 IF EXISTS(SELECT 1 FROM clan_empire.clan_members WHERE account_id IN(c,d)) THEN RAISE EXCEPTION 'unexpected membership'; END IF;
 SET CONSTRAINTS ALL IMMEDIATE;
END;$test$;
ROLLBACK;
