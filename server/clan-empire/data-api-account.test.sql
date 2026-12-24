-- Empty by default. Disposable database only, rollback all test writes.
BEGIN;
DO $$ DECLARE sig text; BEGIN
 IF current_database()<>'empire_ci' OR EXISTS(SELECT 1 FROM clan_empire.data_api_testers) OR EXISTS(SELECT 1 FROM clan_empire.data_api_actor) THEN RAISE EXCEPTION 'expected empty isolated gates'; END IF;
 IF has_any_column_privilege('authenticated','clan_empire.data_api_testers','SELECT,INSERT,UPDATE') OR
    has_table_privilege('authenticated','clan_empire.data_api_testers','DELETE') OR
    has_function_privilege('authenticated','clan_empire.require_data_actor()','EXECUTE') OR
    has_function_privilege('authenticated','clan_empire.issue_telegram_session(text,text,text,bigint)','EXECUTE') OR
    pg_has_role('authenticated','clan_empire_runtime','MEMBER') OR
    EXISTS(SELECT 1 FROM pg_roles WHERE rolname IN ('clan_empire_runtime','clan_empire_data_snapshot_owner') AND (rolcanlogin OR rolsuper OR rolbypassrls OR rolcreaterole OR rolcreatedb)) THEN
     RAISE EXCEPTION 'unsafe account RPC privileges';
 END IF;
 FOREACH sig IN ARRAY ARRAY['issue_session(text,text,text,bigint)','session_subject(text)','revoke_session(text)','character_read(text)','character_register(text,text,text)','consume_limit(text)'] LOOP
  IF has_function_privilege('anon','clan_empire_data_api.'||sig,'EXECUTE') OR
     has_function_privilege('service_role','clan_empire_data_api.'||sig,'EXECUTE') OR
     NOT has_function_privilege('authenticated','clan_empire_data_api.'||sig,'EXECUTE') THEN RAISE EXCEPTION 'unexpected RPC ACL'; END IF;
 END LOOP;
END $$;
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims='{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}';
DO $$ BEGIN
 BEGIN PERFORM clan_empire_data_api.consume_limit(repeat('9',64)); RAISE EXCEPTION 'empty actor gate allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
INSERT INTO clan_empire.data_api_actor(actor_id) VALUES('10000000-0000-4000-8000-000000000001');
SET LOCAL ROLE authenticated;
DO $$ BEGIN
 BEGIN PERFORM clan_empire_data_api.issue_session(repeat('9',64),repeat('8',64),'990093000001',extract(epoch from clock_timestamp())::bigint); RAISE EXCEPTION 'empty subject gate allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
ROLLBACK;
