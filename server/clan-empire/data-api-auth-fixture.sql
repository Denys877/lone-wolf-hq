-- Synthetic auth.uid() and fixture; exclusively disposable PostgreSQL.
-- Run before the draft. Do not copy this auth schema to Supabase.
BEGIN;
DO $$ BEGIN
 IF current_database() <> 'empire_ci' OR to_regnamespace('auth') IS NOT NULL THEN
   RAISE EXCEPTION 'disposable pristine auth fixture required';
 END IF;
END $$;
CREATE SCHEMA auth;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT (nullif(pg_catalog.current_setting('request.jwt.claims',true),'')::jsonb->>'sub')::uuid
$$;
REVOKE ALL ON FUNCTION auth.uid() FROM PUBLIC;
COMMIT;
