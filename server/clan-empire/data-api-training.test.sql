-- Rollback-only security, energy, title and receipt parity checks.
BEGIN;
DO $$ BEGIN
 IF current_database()<>'empire_ci' OR EXISTS(SELECT 1 FROM clan_empire.data_api_actor) THEN RAISE EXCEPTION 'disposable empty gate required'; END IF;
 IF has_function_privilege('anon','clan_empire_data_api.training_resolve(text,uuid)','EXECUTE') OR
    has_function_privilege('service_role','clan_empire_data_api.training_resolve(text,uuid)','EXECUTE') OR
    NOT has_function_privilege('authenticated','clan_empire_data_api.training_resolve(text,uuid)','EXECUTE') OR
    has_function_privilege('authenticated','clan_empire.lock_data_mutation_subject(text)','EXECUTE') OR
    has_any_column_privilege('clan_empire_training_runtime','clan_empire.telegram_sessions','SELECT,UPDATE') OR
    has_table_privilege('clan_empire_training_runtime','public."Members"','SELECT,INSERT,UPDATE,DELETE') OR
    has_table_privilege('clan_empire_training_runtime','clan_empire.character_achievements','DELETE') OR
    has_any_column_privilege('clan_empire_training_runtime','clan_empire.character_chronicle','UPDATE') OR
    pg_has_role('authenticated','clan_empire_training_runtime','MEMBER') OR
    EXISTS(SELECT 1 FROM pg_roles WHERE rolname='clan_empire_training_runtime' AND (rolcanlogin OR rolsuper OR rolbypassrls OR rolcreaterole OR rolcreatedb)) THEN
  RAISE EXCEPTION 'unsafe training role';
 END IF;
END $$;
INSERT INTO clan_empire.data_api_actor(actor_id) VALUES('10000000-0000-4000-8000-000000000001');
INSERT INTO clan_empire.data_api_testers(subject) VALUES('990094000001');
SET LOCAL ROLE clan_empire_runtime;
SELECT clan_empire.register_verified_identity('telegram','990094000001','Test Training Wolf','black');
SELECT clan_empire.issue_telegram_session(repeat('a',64),repeat('1',64),'990094000001',extract(epoch from clock_timestamp())::bigint);
SELECT clan_empire.issue_telegram_session(repeat('b',64),repeat('2',64),'990094000001',extract(epoch from clock_timestamp())::bigint);
RESET ROLE;
UPDATE clan_empire.characters c SET total_xp=4495,energy=4,energy_at=clock_timestamp()
 FROM clan_empire.identities i WHERE i.account_id=c.account_id AND i.subject='990094000001';
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims='{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}';
DO $$ BEGIN
 IF clan_empire_data_api.training_resolve(repeat('a',64),'00000000-0000-4000-8000-000000000001') IS DISTINCT FROM '{"error":"insufficient_energy"}'::jsonb THEN
  RAISE EXCEPTION 'expected insufficient energy';
 END IF;
END $$;
RESET ROLE;
DO $$ DECLARE a uuid; BEGIN
 SELECT account_id INTO a FROM clan_empire.identities WHERE subject='990094000001';
 IF EXISTS(SELECT 1 FROM clan_empire.training_receipts WHERE account_id=a) OR NOT EXISTS(SELECT 1 FROM clan_empire.characters WHERE account_id=a AND energy=4 AND total_xp=4495) THEN
  RAISE EXCEPTION 'failed training mutated data';
 END IF;
END $$;
UPDATE clan_empire.characters c SET energy_at=clock_timestamp()-interval '5 minutes'
 FROM clan_empire.identities i WHERE i.account_id=c.account_id AND i.subject='990094000001';
SET LOCAL ROLE authenticated;
DO $$ DECLARE a jsonb;b jsonb; BEGIN
 a:=clan_empire_data_api.training_resolve(repeat('a',64),'00000000-0000-4000-8000-000000000001');
 b:=clan_empire_data_api.training_resolve(repeat('b',64),'00000000-0000-4000-8000-000000000001');
 IF a IS DISTINCT FROM '{"xp":5,"level":10,"energy":0}'::jsonb OR a IS DISTINCT FROM b THEN RAISE EXCEPTION 'regen/title/replay mismatch'; END IF;
END $$;
RESET ROLE;
DO $$ DECLARE a uuid; BEGIN
 SELECT account_id INTO a FROM clan_empire.identities WHERE subject='990094000001';
 IF (SELECT count(*) FROM clan_empire.training_receipts WHERE account_id=a)<>1 OR
    NOT EXISTS(SELECT 1 FROM clan_empire.characters WHERE account_id=a AND energy=0 AND total_xp=4500) OR
    (SELECT count(*) FROM clan_empire.character_achievements WHERE account_id=a AND achievement_id='level_10')<>1 OR
    (SELECT count(*) FROM clan_empire.character_chronicle WHERE account_id=a AND event_type IN ('level_up','title_unlock','achievement'))<>3 THEN
   RAISE EXCEPTION 'atomic training writes mismatch';
 END IF;
END $$;
UPDATE clan_empire.characters c SET energy=10,energy_at=clock_timestamp()
 FROM clan_empire.identities i WHERE i.account_id=c.account_id AND i.subject='990094000001';
SET LOCAL ROLE authenticated;
DO $$ BEGIN
 BEGIN
  PERFORM clan_empire_data_api.training_resolve(repeat('a',64),'00000000-0000-4000-8000-000000000002');
  RAISE EXCEPTION 'forced rollback' USING ERRCODE='P0002';
 EXCEPTION WHEN SQLSTATE 'P0002' THEN NULL; END;
END $$;
RESET ROLE;
DO $$ DECLARE a uuid; BEGIN
 SELECT account_id INTO a FROM clan_empire.identities WHERE subject='990094000001';
 IF (SELECT count(*) FROM clan_empire.training_receipts WHERE account_id=a)<>1 OR NOT EXISTS(SELECT 1 FROM clan_empire.characters WHERE account_id=a AND energy=10 AND total_xp=4500) THEN
  RAISE EXCEPTION 'rollback leaked training writes';
 END IF;
END $$;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
 IF clan_empire_data_api.training_resolve(repeat('b',64),'00000000-0000-4000-8000-000000000002') IS DISTINCT FROM '{"xp":5,"level":10,"energy":5}'::jsonb THEN
  RAISE EXCEPTION 'rollback retry mismatch';
 END IF;
END $$;
RESET ROLE;
DELETE FROM clan_empire.data_api_testers WHERE subject='990094000001';
SET LOCAL ROLE authenticated;
DO $$ BEGIN
 BEGIN
  PERFORM clan_empire_data_api.training_resolve(repeat('b',64),'00000000-0000-4000-8000-000000000003');
  RAISE EXCEPTION 'removed tester allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
ROLLBACK;
