-- Audit the complete installed economy, not just individual draft stages.
DO $$
DECLARE r record; role_name text; privilege_name text;
BEGIN
 FOR r IN SELECT n.nspname,c.relname,c.oid,c.relrowsecurity FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE c.relkind='r' AND (n.nspname='lw_internal' OR (n.nspname='public' AND c.relname LIKE 'lw\_%' ESCAPE '\')) LOOP
  IF NOT r.relrowsecurity THEN RAISE EXCEPTION 'RLS missing: %.%',r.nspname,r.relname; END IF;
  FOREACH role_name IN ARRAY ARRAY['anon','authenticated'] LOOP
   FOREACH privilege_name IN ARRAY ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER','MAINTAIN'] LOOP
    IF has_table_privilege(role_name,r.oid,privilege_name) THEN RAISE EXCEPTION 'unexpected % privilege % on %.%',role_name,privilege_name,r.nspname,r.relname; END IF;
   END LOOP;
  END LOOP;
 END LOOP;
 FOR r IN SELECT n.nspname,p.proname,p.oid,p.prosecdef,p.proconfig FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='lw_internal' OR (n.nspname='public' AND p.proname LIKE 'lw\_%' ESCAPE '\') LOOP
  IF has_function_privilege('anon',r.oid,'EXECUTE') OR has_function_privilege('authenticated',r.oid,'EXECUTE') THEN RAISE EXCEPTION 'client function exposed: %.%',r.nspname,r.proname; END IF;
  IF r.prosecdef AND r.nspname='public' THEN RAISE EXCEPTION 'public definer: %',r.proname; END IF;
  IF r.proconfig IS NULL OR NOT EXISTS(SELECT 1 FROM unnest(r.proconfig) x WHERE x IN ('search_path=""','search_path=')) THEN RAISE EXCEPTION 'unfixed search path: %.%',r.nspname,r.proname; END IF;
 END LOOP;
 IF has_table_privilege('service_role','public."Members"','UPDATE') OR has_table_privilege('service_role','public.lw_fang_ledger','UPDATE') OR has_table_privilege('service_role','public.lw_fang_ledger','DELETE') OR has_table_privilege('service_role','public.lw_fang_ledger','TRUNCATE') THEN RAISE EXCEPTION 'unsafe trusted role mutation'; END IF;
 IF has_function_privilege('service_role','lw_internal.award_fangs(bigint,text,integer,text)','EXECUTE') THEN RAISE EXCEPTION 'unrestricted award exposed'; END IF;
END $$;
