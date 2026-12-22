-- Run before activation; no shared grants modified.
BEGIN READ ONLY;
DO $gate$
DECLARE r record;
BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='clan_empire_runtime') THEN
   RAISE EXCEPTION 'Missing base runtime role';
 END IF;
 FOR r IN SELECT oid,rolname,rolcanlogin,rolsuper,rolbypassrls FROM pg_roles WHERE rolname LIKE 'clan\_empire\_%' ESCAPE '\' LOOP
   IF r.rolcanlogin OR r.rolsuper OR r.rolbypassrls THEN
     RAISE EXCEPTION 'Unsafe preactivation role: %',r.rolname;
   END IF;
   IF EXISTS (SELECT 1 FROM pg_namespace n JOIN pg_proc p ON p.pronamespace=n.oid WHERE n.nspname='net' AND has_schema_privilege(r.oid,n.oid,'USAGE') AND has_function_privilege(r.oid,p.oid,'EXECUTE')) THEN
     RAISE EXCEPTION 'Network function access: %',r.rolname;
   END IF;
   IF EXISTS (SELECT 1 FROM pg_namespace n JOIN pg_class c ON c.relnamespace=n.oid WHERE n.nspname='net' AND has_schema_privilege(r.oid,n.oid,'USAGE') AND CASE WHEN c.relkind='S' THEN has_sequence_privilege(r.oid,c.oid,'USAGE,SELECT,UPDATE') WHEN c.relkind IN ('r','p','v','m','f') THEN has_table_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') OR has_any_column_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE,REFERENCES') ELSE false END) THEN
     RAISE EXCEPTION 'Network relation access: %',r.rolname;
   END IF;
 END LOOP;
END
$gate$;
ROLLBACK;
