-- REVIEW / disposable CI only. No hosted grants, exposed-schema setting or Auth account.
-- Requires v04 snapshot v2 and the synthetic auth.uid() fixture in CI.
BEGIN;
DO $$ BEGIN
 IF current_database() NOT IN ('empire_ci','empire_device_alpha') THEN
   RAISE EXCEPTION 'disposable database required';
 END IF;
END $$;
CREATE ROLE clan_empire_data_snapshot_owner NOLOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
CREATE SCHEMA clan_empire_data_api;
REVOKE ALL ON SCHEMA clan_empire_data_api FROM PUBLIC,anon,authenticated,service_role;
GRANT USAGE ON SCHEMA clan_empire_data_api TO authenticated;
GRANT USAGE ON SCHEMA clan_empire,auth TO clan_empire_data_snapshot_owner;
GRANT EXECUTE ON FUNCTION auth.uid() TO clan_empire_data_snapshot_owner;
GRANT EXECUTE ON FUNCTION clan_empire.read_atomic_snapshot_v2(text,text) TO clan_empire_data_snapshot_owner;
-- Exactly one server-side Supabase Auth actor may be enabled. Empty by default.
CREATE TABLE clan_empire.data_api_actor (
 singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
 actor_id uuid NOT NULL UNIQUE
);
ALTER TABLE clan_empire.data_api_actor ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON clan_empire.data_api_actor FROM PUBLIC,anon,authenticated,service_role;
GRANT SELECT(actor_id) ON clan_empire.data_api_actor TO clan_empire_data_snapshot_owner;
CREATE POLICY data_snapshot_actor_read ON clan_empire.data_api_actor FOR SELECT TO clan_empire_data_snapshot_owner USING(true);
CREATE FUNCTION clan_empire_data_api.snapshot_v2(p_token_hash text,p_subject text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT EXISTS (
   SELECT 1 FROM clan_empire.data_api_actor a WHERE a.actor_id=auth.uid()
 ) OR coalesce(nullif(pg_catalog.current_setting('request.jwt.claims',true),'')::jsonb->>'role','') <> 'authenticated' THEN
   RAISE EXCEPTION 'forbidden' USING ERRCODE='42501';
 END IF;
 IF p_token_hash IS NULL OR p_token_hash !~ '^[0-9a-f]{64}$' OR p_subject IS NULL OR p_subject !~ '^[1-9][0-9]{0,15}$' THEN
   RAISE EXCEPTION 'invalid_request' USING ERRCODE='22023';
 END IF;
 RETURN clan_empire.read_atomic_snapshot_v2(p_token_hash,p_subject);
END $$;
REVOKE ALL ON FUNCTION clan_empire_data_api.snapshot_v2(text,text) FROM PUBLIC,anon,authenticated,service_role;
ALTER FUNCTION clan_empire_data_api.snapshot_v2(text,text) OWNER TO clan_empire_data_snapshot_owner;
GRANT EXECUTE ON FUNCTION clan_empire_data_api.snapshot_v2(text,text) TO authenticated;
COMMIT;
