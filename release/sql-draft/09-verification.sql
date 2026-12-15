-- DRAFT ONLY. Run after complete rehearsal; no mutations.
DO $$
DECLARE n integer;
BEGIN
 SELECT count(*) INTO n FROM pg_class c JOIN pg_namespace s ON s.oid=c.relnamespace WHERE s.nspname IN ('public','private') AND c.relkind='r' AND c.relname LIKE 'mlbb_%' AND c.relname<>'mlbb_identity' AND c.relrowsecurity;
 IF n<>9 THEN RAISE EXCEPTION 'Expected nine protected MLBB tables, found %',n; END IF;
 IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace s ON s.oid=c.relnamespace CROSS JOIN (VALUES ('anon'),('authenticated')) r(role_name) CROSS JOIN (VALUES ('SELECT'),('INSERT'),('UPDATE'),('DELETE'),('TRUNCATE'),('REFERENCES'),('TRIGGER')) v(priv) WHERE s.nspname IN ('public','private') AND c.relkind='r' AND c.relname LIKE 'mlbb_%' AND c.relname<>'mlbb_identity' AND has_table_privilege(r.role_name,c.oid,v.priv)) THEN RAISE EXCEPTION 'Unexpected client table privilege'; END IF;
 IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace s ON s.oid=p.pronamespace WHERE s.nspname='public' AND p.proname LIKE 'mlbb_%' AND (has_function_privilege('anon',p.oid,'EXECUTE') OR has_function_privilege('authenticated',p.oid,'EXECUTE'))) THEN RAISE EXCEPTION 'Unexpected client function privilege'; END IF;
 IF NOT EXISTS (SELECT 1 FROM public.mlbb_guardian_state WHERE id=1 AND budget_bytes>0) THEN RAISE EXCEPTION 'Guardian configuration missing'; END IF;
END $$;
-- Inspect runtime state without exposing credentials.
SELECT public.mlbb_storage_measure();
SELECT count(*) AS reservations FROM public.mlbb_upload_reservations;
SELECT count(*) AS unfinished FROM private.mlbb_upload_operations WHERE state NOT IN ('COMPLETED','FAILED');
-- Additional release gates: trigger installation, exact grants, storage policies,
-- real authenticated upload, recovery, archive, notification, backup and restore.
