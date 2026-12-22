-- Disposable database only. Load storage, creation and invitation SQL first.
BEGIN;
DO $test$
DECLARE a uuid; b uuid; c uuid; d uuid; cid uuid; inv uuid;
BEGIN
 INSERT INTO clan_empire.accounts DEFAULT VALUES RETURNING id INTO a;
 INSERT INTO clan_empire.accounts DEFAULT VALUES RETURNING id INTO b;
 INSERT INTO clan_empire.accounts DEFAULT VALUES RETURNING id INTO c;
 INSERT INTO clan_empire.accounts DEFAULT VALUES RETURNING id INTO d;
 cid:=clan_empire.create_clan(a,'Test Pack');
 inv:=clan_empire.send_clan_invitation(a,b);
 BEGIN
  PERFORM clan_empire.respond_clan_invitation(c,inv,true);
  RAISE EXCEPTION 'foreign invitation accepted' USING ERRCODE='XX000';
 EXCEPTION WHEN raise_exception THEN
  IF SQLERRM<>'invitation_not_found' THEN RAISE; END IF;
 END;
 IF clan_empire.respond_clan_invitation(b,inv,true)<>'accepted' THEN RAISE EXCEPTION 'accept failed'; END IF;
 IF clan_empire.respond_clan_invitation(b,inv,true)<>'accepted' THEN RAISE EXCEPTION 'retry failed'; END IF;
 IF NOT EXISTS(SELECT 1 FROM clan_empire.clan_members WHERE account_id=b AND clan_id=cid AND role='member') THEN RAISE EXCEPTION 'missing membership'; END IF;
 BEGIN
  PERFORM clan_empire.send_clan_invitation(b,c);
  RAISE EXCEPTION 'member invited';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 inv:=clan_empire.send_clan_invitation(a,c);
 IF clan_empire.respond_clan_invitation(c,inv,false)<>'declined' THEN RAISE EXCEPTION 'decline failed'; END IF;
 inv:=clan_empire.send_clan_invitation(a,d);
 UPDATE clan_empire.clan_invitations SET created_at=clock_timestamp()-interval '4 days',expires_at=clock_timestamp()-interval '1 day' WHERE id=inv;
 IF clan_empire.respond_clan_invitation(d,inv,true)<>'expired' THEN RAISE EXCEPTION 'expiry failed'; END IF;
 IF EXISTS(SELECT 1 FROM clan_empire.clan_members WHERE account_id IN(c,d)) THEN RAISE EXCEPTION 'unexpected membership'; END IF;
 SET CONSTRAINTS ALL IMMEDIATE;
END;$test$;
ROLLBACK;
