BEGIN READ ONLY;
SELECT current_user, n.nspowner::regrole AS owner,
 has_schema_privilege(current_user,n.oid,'USAGE WITH GRANT OPTION') AS grant_option,
 pg_has_role(current_user,n.nspowner,'USAGE') AS owner_member
FROM pg_namespace n WHERE n.nspname='net';
SELECT r.rolname,r.rolcanlogin,r.rolsuper,r.rolbypassrls,
 has_schema_privilege(r.oid,n.oid,'USAGE') AS schema_usage,
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace=n.oid AND has_function_privilege(r.oid,p.oid,'EXECUTE')) AS executable_functions,
 (SELECT count(*) FROM pg_class c WHERE c.relnamespace=n.oid AND c.relkind IN ('r','p','v','m','f') AND CASE WHEN c.relkind IN ('r','p','v','m','f') THEN (has_table_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') OR has_any_column_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE,REFERENCES')) ELSE false END) AS accessible_relations,
 (SELECT count(*) FROM pg_class c WHERE c.relnamespace=n.oid AND c.relkind='S' AND CASE WHEN c.relkind='S' THEN has_sequence_privilege(r.oid,c.oid,'USAGE,SELECT,UPDATE') ELSE false END) AS accessible_sequences
FROM pg_roles r CROSS JOIN pg_namespace n WHERE n.nspname='net' AND left(r.rolname,12)='clan_empire_' ORDER BY r.rolname;
ROLLBACK;
