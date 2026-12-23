-- Preactivation assertion, intentionally rejects existing HQ and hosted net.
BEGIN READ ONLY;
DO $gate$
BEGIN
 IF current_database() <> 'empire_device_alpha' OR
    to_regnamespace('clan_empire') IS NULL OR
    to_regnamespace('net') IS NOT NULL OR
    EXISTS (SELECT 1 FROM pg_extension WHERE extname IN ('pg_net','http','postgres_fdw','dblink')) OR
    EXISTS (SELECT 1 FROM pg_namespace WHERE nspname NOT IN ('pg_catalog','information_schema','public','clan_empire') AND nspname NOT LIKE 'pg_toast%' AND nspname NOT LIKE 'pg_temp_%') OR
    EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p','f','v','m')) OR
    EXISTS (SELECT 1 FROM pg_roles WHERE rolname LIKE 'clan\_empire\_%' ESCAPE '\' AND (rolcanlogin OR rolsuper OR rolbypassrls OR rolcreaterole OR rolcreatedb OR rolreplication)) OR
    EXISTS (SELECT 1 FROM pg_auth_members m JOIN pg_roles r ON r.oid=m.roleid JOIN pg_roles g ON g.oid=m.member WHERE r.rolname LIKE 'clan\_empire\_%' ESCAPE '\' AND g.rolcanlogin AND NOT g.rolsuper) THEN
   RAISE EXCEPTION 'device alpha database isolation gate failed';
 END IF;
 IF NOT has_function_privilege('clan_empire_snapshot_v2_runtime','clan_empire.read_atomic_snapshot_v2(text,text)','EXECUTE') OR
    has_function_privilege('anon','clan_empire.read_atomic_snapshot_v2(text,text)','EXECUTE') OR
    has_function_privilege('authenticated','clan_empire.read_atomic_snapshot_v2(text,text)','EXECUTE') THEN
   RAISE EXCEPTION 'device alpha snapshot privilege gate failed';
 END IF;
END
$gate$;
ROLLBACK;
