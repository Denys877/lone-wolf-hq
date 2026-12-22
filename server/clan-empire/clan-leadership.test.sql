BEGIN;
DO $test$
DECLARE a uuid; b uuid; c uuid; cid uuid;
BEGIN
 INSERT INTO clan_empire.accounts DEFAULT VALUES RETURNING id INTO a;
 INSERT INTO clan_empire.accounts DEFAULT VALUES RETURNING id INTO b;
 INSERT INTO clan_empire.accounts DEFAULT VALUES RETURNING id INTO c;
 cid:=clan_empire.create_clan(a,'Leadership Pack');
 INSERT INTO clan_empire.clan_members(account_id,clan_id,role) VALUES(b,cid,'member');
 BEGIN
  PERFORM clan_empire.transfer_clan_leadership(b,a);
  RAISE EXCEPTION 'member transferred leadership';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 BEGIN
  PERFORM clan_empire.transfer_clan_leadership(a,c);
  RAISE EXCEPTION 'outsider became leader' USING ERRCODE='XX000';
 EXCEPTION WHEN raise_exception THEN
  IF SQLERRM<>'invalid_successor' THEN RAISE; END IF;
 END;
 SET CONSTRAINTS ALL IMMEDIATE;
 IF clan_empire.transfer_clan_leadership(a,b)<>cid THEN RAISE EXCEPTION 'transfer failed'; END IF;
 IF NOT EXISTS(SELECT 1 FROM clan_empire.clans WHERE id=cid AND leader_id=b) OR NOT EXISTS(SELECT 1 FROM clan_empire.clan_members WHERE account_id=a AND role='officer') OR NOT EXISTS(SELECT 1 FROM clan_empire.clan_members WHERE account_id=b AND role='leader') THEN RAISE EXCEPTION 'roles mismatch'; END IF;
 IF (SELECT count(*) FROM clan_empire.clan_members WHERE clan_id=cid AND role='leader')<>1 THEN RAISE EXCEPTION 'leader count'; END IF;
 UPDATE clan_empire.clans SET historical=true WHERE id=cid;
 BEGIN
  PERFORM clan_empire.transfer_clan_leadership(b,a);
  RAISE EXCEPTION 'historical transfer allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
END;$test$;
ROLLBACK;
