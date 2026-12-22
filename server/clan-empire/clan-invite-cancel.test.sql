BEGIN;
DO $test$
DECLARE a uuid; b uuid; c uuid; d uuid; cid uuid; inv uuid;
BEGIN
 INSERT INTO clan_empire.accounts DEFAULT VALUES RETURNING id INTO a;
 INSERT INTO clan_empire.accounts DEFAULT VALUES RETURNING id INTO b;
 INSERT INTO clan_empire.accounts DEFAULT VALUES RETURNING id INTO c;
 INSERT INTO clan_empire.accounts DEFAULT VALUES RETURNING id INTO d;
 cid:=clan_empire.create_clan(a,'Cancel Pack');
 INSERT INTO clan_empire.clan_members(account_id,clan_id,role) VALUES(b,cid,'officer');
 inv:=clan_empire.send_clan_invitation(a,c);
 BEGIN
  PERFORM clan_empire.cancel_clan_invitation(b,inv);
  RAISE EXCEPTION 'officer cancelled leader invitation';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 BEGIN
  PERFORM clan_empire.cancel_clan_invitation(d,inv);
  RAISE EXCEPTION 'outsider cancelled invitation';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 IF clan_empire.cancel_clan_invitation(a,inv)<>'cancelled' THEN RAISE EXCEPTION 'cancel failed'; END IF;
 IF clan_empire.respond_clan_invitation(c,inv,true)<>'cancelled' THEN RAISE EXCEPTION 'cancelled invitation accepted'; END IF;
 inv:=clan_empire.send_clan_invitation(b,c);
 IF clan_empire.cancel_clan_invitation(b,inv)<>'cancelled' THEN RAISE EXCEPTION 'officer cancel failed'; END IF;
 IF clan_empire.cancel_clan_invitation(b,inv)<>'cancelled' THEN RAISE EXCEPTION 'retry failed'; END IF;
 inv:=clan_empire.send_clan_invitation(b,c);
 IF clan_empire.cancel_clan_invitation(a,inv)<>'cancelled' THEN RAISE EXCEPTION 'leader cancel failed'; END IF;
 IF EXISTS(SELECT 1 FROM clan_empire.clan_members WHERE account_id=c) THEN RAISE EXCEPTION 'unexpected membership'; END IF;
 SET CONSTRAINTS ALL IMMEDIATE;
END;$test$;
ROLLBACK;
