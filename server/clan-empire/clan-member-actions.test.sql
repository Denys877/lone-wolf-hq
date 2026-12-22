BEGIN;
DO $test$
DECLARE a uuid; b uuid; c uuid; d uuid; cid uuid;
BEGIN
 INSERT INTO clan_empire.accounts DEFAULT VALUES RETURNING id INTO a;
 INSERT INTO clan_empire.accounts DEFAULT VALUES RETURNING id INTO b;
 INSERT INTO clan_empire.accounts DEFAULT VALUES RETURNING id INTO c;
 INSERT INTO clan_empire.accounts DEFAULT VALUES RETURNING id INTO d;
 cid:=clan_empire.create_clan(a,'Command Pack');
 INSERT INTO clan_empire.clan_members(account_id,clan_id,role) VALUES(b,cid,'member'),(c,cid,'member'),(d,cid,'member');
 IF clan_empire.manage_clan_member(a,b,'promote')<>'officer' THEN RAISE EXCEPTION 'promotion failed'; END IF;
 BEGIN
  PERFORM clan_empire.manage_clan_member(b,a,'remove');
  RAISE EXCEPTION 'leader removed';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 BEGIN
  PERFORM clan_empire.manage_clan_member(b,c,'promote');
  RAISE EXCEPTION 'officer promoted member';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 BEGIN
  PERFORM clan_empire.manage_clan_member(a,a,'leave');
  RAISE EXCEPTION 'leader left';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 IF clan_empire.manage_clan_member(b,c,'remove')<>'removed' THEN RAISE EXCEPTION 'removal failed'; END IF;
 IF clan_empire.manage_clan_member(a,b,'demote')<>'member' THEN RAISE EXCEPTION 'demotion failed'; END IF;
 IF clan_empire.manage_clan_member(d,d,'leave')<>'left' THEN RAISE EXCEPTION 'leave failed'; END IF;
 UPDATE clan_empire.clans SET historical=true WHERE id=cid;
 BEGIN
  PERFORM clan_empire.manage_clan_member(a,b,'remove');
  RAISE EXCEPTION 'historical membership changed';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 IF NOT EXISTS(SELECT 1 FROM clan_empire.clan_members WHERE account_id=b AND role='member') OR EXISTS(SELECT 1 FROM clan_empire.clan_members WHERE account_id IN(c,d)) THEN RAISE EXCEPTION 'membership mismatch'; END IF;
 SET CONSTRAINTS ALL IMMEDIATE;
END;$test$;
ROLLBACK;
