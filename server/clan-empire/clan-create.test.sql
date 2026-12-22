-- Disposable PostgreSQL only; load clan-storage.sql and clan-create.sql first.
BEGIN;
DO $test$
DECLARE a uuid; b uuid; cid uuid;
BEGIN
 INSERT INTO clan_empire.accounts DEFAULT VALUES RETURNING id INTO a;
 INSERT INTO clan_empire.accounts DEFAULT VALUES RETURNING id INTO b;
 cid := clan_empire.create_clan(a,'  Silver   Pack  ','Welcome');
 SET CONSTRAINTS ALL IMMEDIATE;
 IF NOT EXISTS (SELECT 1 FROM clan_empire.clans c JOIN clan_empire.clan_members m ON m.clan_id=c.id WHERE c.id=cid AND c.name='Silver Pack' AND c.leader_id=a AND m.account_id=a AND m.role='leader') THEN
  RAISE EXCEPTION 'missing founder membership';
 END IF;
 BEGIN
  PERFORM clan_empire.create_clan(a,'Another Pack');
  RAISE EXCEPTION 'second clan accepted';
 EXCEPTION WHEN unique_violation THEN NULL;
 END;
 BEGIN
  PERFORM clan_empire.create_clan(b,'silver pack');
  RAISE EXCEPTION 'duplicate name accepted';
 EXCEPTION WHEN unique_violation THEN NULL;
 END;
 IF EXISTS (SELECT 1 FROM clan_empire.clan_members WHERE account_id=b) THEN RAISE EXCEPTION 'failed creation left membership'; END IF;
 IF EXISTS (SELECT 1 FROM clan_empire.clans WHERE leader_id=b) THEN RAISE EXCEPTION 'failed creation left clan'; END IF;
 IF has_function_privilege('anon','clan_empire.create_clan(uuid,text,text)','EXECUTE') OR has_function_privilege('authenticated','clan_empire.create_clan(uuid,text,text)','EXECUTE') OR has_function_privilege('service_role','clan_empire.create_clan(uuid,text,text)','EXECUTE') THEN RAISE EXCEPTION 'unexpected execute privilege'; END IF;
END;
$test$;
ROLLBACK;
