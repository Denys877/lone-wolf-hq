-- Fixture is rollback-only; no real user, token or API exposure.
BEGIN;
DO $$ BEGIN
 IF current_database() <> 'empire_ci' THEN RAISE EXCEPTION 'disposable only'; END IF;
 IF has_schema_privilege('anon','clan_empire_data_api','USAGE') OR
    has_function_privilege('anon','clan_empire_data_api.snapshot_v2(text,text)','EXECUTE') OR
    has_function_privilege('service_role','clan_empire_data_api.snapshot_v2(text,text)','EXECUTE') OR
    has_function_privilege('authenticated','clan_empire.read_atomic_snapshot_v2(text,text)','EXECUTE') OR
    has_table_privilege('authenticated','clan_empire.data_api_actor','SELECT,INSERT,UPDATE,DELETE') OR
    has_any_column_privilege('authenticated','clan_empire.data_api_actor','SELECT') OR
    has_any_column_privilege('clan_empire_data_snapshot_owner','clan_empire.characters','SELECT,UPDATE') OR
    has_table_privilege('clan_empire_data_snapshot_owner','public."Members"','SELECT,INSERT,UPDATE,DELETE') OR
    EXISTS(SELECT 1 FROM pg_roles WHERE rolname='clan_empire_data_snapshot_owner' AND (rolcanlogin OR rolsuper OR rolbypassrls OR rolcreaterole OR rolcreatedb)) THEN
     RAISE EXCEPTION 'unsafe data API role';
 END IF;
END $$;
SET LOCAL ROLE clan_empire_runtime;
SELECT clan_empire.register_verified_identity('telegram','990091000001','API Test One','black');
SELECT clan_empire.register_verified_identity('telegram','990091000002','API Test Two','silver');
SELECT clan_empire.issue_telegram_session(repeat('a',64),repeat('1',64),'990091000001',extract(epoch from clock_timestamp())::bigint);
SELECT clan_empire.issue_telegram_session(repeat('b',64),repeat('2',64),'990091000001',extract(epoch from clock_timestamp())::bigint);
SELECT clan_empire.issue_telegram_session(repeat('c',64),repeat('3',64),'990091000002',extract(epoch from clock_timestamp())::bigint);
RESET ROLE;
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims='{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}';
DO $$ BEGIN
 BEGIN
   PERFORM clan_empire_data_api.snapshot_v2(repeat('a',64),'990091000001');
   RAISE EXCEPTION 'empty gate allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
INSERT INTO clan_empire.data_api_actor(actor_id) VALUES('10000000-0000-4000-8000-000000000001');
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims='{"sub":"10000000-0000-4000-8000-000000000002","role":"authenticated"}';
DO $$ BEGIN
 BEGIN
   PERFORM clan_empire_data_api.snapshot_v2(repeat('a',64),'990091000001');
   RAISE EXCEPTION 'foreign API actor allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
SET LOCAL request.jwt.claims='{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}';
DO $$ DECLARE a jsonb; b jsonb; c jsonb;
BEGIN
 a:=clan_empire_data_api.snapshot_v2(repeat('a',64),'990091000001');
 b:=clan_empire_data_api.snapshot_v2(repeat('b',64),'990091000001');
 c:=clan_empire_data_api.snapshot_v2(repeat('c',64),'990091000002');
 IF a IS NULL OR b IS NULL OR c IS NULL OR
    a->'character'->>'gameId' IS DISTINCT FROM b->'character'->>'gameId' OR
    a->'character'->>'gameId' IS NOT DISTINCT FROM c->'character'->>'gameId' OR
    clan_empire_data_api.snapshot_v2(repeat('a',64),'990091000002') IS NOT NULL THEN
   RAISE EXCEPTION 'session/account isolation failed';
 END IF;
END $$;
RESET ROLE;
SET LOCAL ROLE clan_empire_runtime;
SELECT clan_empire.revoke_telegram_session(repeat('a',64));
RESET ROLE;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
 IF clan_empire_data_api.snapshot_v2(repeat('a',64),'990091000001') IS NOT NULL OR
    clan_empire_data_api.snapshot_v2(repeat('b',64),'990091000001') IS NULL THEN
   RAISE EXCEPTION 'revocation failure';
 END IF;
END $$;
ROLLBACK;
