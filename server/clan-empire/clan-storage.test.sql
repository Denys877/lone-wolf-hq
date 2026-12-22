-- Run only against disposable PostgreSQL after clan-storage.sql.
BEGIN;
DO $test$
DECLARE
 a uuid; b uuid; c uuid; clan uuid;
BEGIN
 INSERT INTO clan_empire.accounts DEFAULT VALUES RETURNING id INTO a;
 INSERT INTO clan_empire.accounts DEFAULT VALUES RETURNING id INTO b;
 INSERT INTO clan_empire.accounts DEFAULT VALUES RETURNING id INTO c;
 INSERT INTO clan_empire.clans(name,leader_id) VALUES ('Test Pack',a) RETURNING id INTO clan;
 INSERT INTO clan_empire.clan_members(account_id,clan_id,role) VALUES(a,clan,'leader');
 SET CONSTRAINTS ALL IMMEDIATE;
 BEGIN
  INSERT INTO clan_empire.clans(name,leader_id) VALUES ('test pack',b);
  RAISE EXCEPTION 'duplicate name accepted';
 EXCEPTION WHEN unique_violation THEN NULL;
 END;
 BEGIN
  INSERT INTO clan_empire.clan_members(account_id,clan_id,role) VALUES(a,clan,'member');
  RAISE EXCEPTION 'duplicate membership accepted';
 EXCEPTION WHEN unique_violation THEN NULL;
 END;
 BEGIN
  INSERT INTO clan_empire.clan_members(account_id,clan_id,role) VALUES(b,clan,'leader');
  RAISE EXCEPTION 'second leader accepted';
 EXCEPTION WHEN unique_violation THEN NULL;
 END;
 BEGIN
  DELETE FROM clan_empire.clan_members WHERE account_id=a;
  RAISE EXCEPTION 'leader deletion accepted';
 EXCEPTION WHEN foreign_key_violation THEN NULL;
 END;
 BEGIN
  INSERT INTO clan_empire.clans(name,leader_id) VALUES ('Lone-Wolf',c);
  RAISE EXCEPTION 'reserved name accepted';
 EXCEPTION WHEN check_violation THEN NULL;
 END;
 IF has_table_privilege('anon','clan_empire.clans','INSERT')
 OR has_table_privilege('authenticated','clan_empire.clan_members','UPDATE')
 OR has_table_privilege('service_role','clan_empire.clans','INSERT') THEN
  RAISE EXCEPTION 'unexpected direct write privileges';
 END IF;
END;
$test$;
ROLLBACK;
