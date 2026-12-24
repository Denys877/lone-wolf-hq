-- Review draft: same audited NOLOGIN runtime; no direct login, Auth or hosted changes.
BEGIN;
DO $$ BEGIN
 IF current_database() NOT IN ('empire_ci','empire_device_alpha') THEN RAISE EXCEPTION 'disposable database required'; END IF;
END $$;
CREATE TABLE clan_empire.data_api_testers (
 subject text PRIMARY KEY CHECK(subject ~ '^[1-9][0-9]{0,15})
);
ALTER TABLE clan_empire.data_api_testers ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON clan_empire.data_api_testers FROM PUBLIC,anon,authenticated,service_role;
GRANT SELECT(subject) ON clan_empire.data_api_testers TO clan_empire_runtime,clan_empire_data_snapshot_owner;
CREATE POLICY data_testers_read ON clan_empire.data_api_testers FOR SELECT TO clan_empire_runtime,clan_empire_data_snapshot_owner USING(true);
-- Gate shared by narrow RPCs only; caller cannot call it directly.
CREATE FUNCTION clan_empire.require_data_actor() RETURNS void
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT EXISTS (
   SELECT 1 FROM clan_empire.data_api_actor a WHERE a.actor_id=auth.uid()
 ) OR coalesce(nullif(pg_catalog.current_setting('request.jwt.claims',true),'')::jsonb->>'role','') <> 'authenticated' THEN
   RAISE EXCEPTION 'forbidden' USING ERRCODE='42501';
 END IF;
END $$;
REVOKE ALL ON FUNCTION clan_empire.require_data_actor() FROM PUBLIC,anon,authenticated,service_role;
ALTER FUNCTION clan_empire.require_data_actor() OWNER TO clan_empire_data_snapshot_owner;
GRANT EXECUTE ON FUNCTION clan_empire.require_data_actor() TO clan_empire_runtime;
-- Login proof is verified by the trusted backend before this narrow RPC.
CREATE FUNCTION clan_empire_data_api.issue_session(p_token_hash text,p_proof_hash text,p_subject text,p_auth_date bigint)
RETURNS timestamptz LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 PERFORM clan_empire.require_data_actor();
 IF NOT EXISTS(SELECT 1 FROM clan_empire.data_api_testers t WHERE t.subject=p_subject) THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 RETURN clan_empire.issue_telegram_session(p_token_hash,p_proof_hash,p_subject,p_auth_date);
END $$;
CREATE FUNCTION clan_empire_data_api.session_subject(p_token_hash text)
RETURNS text LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE s text;
BEGIN
 PERFORM clan_empire.require_data_actor();
 s:=clan_empire.read_telegram_session(p_token_hash);
 IF NOT EXISTS(SELECT 1 FROM clan_empire.data_api_testers t WHERE t.subject=s) THEN RETURN NULL; END IF;
 RETURN s;
END $$;
CREATE FUNCTION clan_empire_data_api.revoke_session(p_token_hash text)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 PERFORM clan_empire.require_data_actor();
 IF p_token_hash IS NULL OR p_token_hash !~ '^[0-9a-f]{64}$' THEN RAISE EXCEPTION 'invalid_request' USING ERRCODE='22023'; END IF;
 PERFORM clan_empire.revoke_telegram_session(p_token_hash);
 RETURN 'true'::jsonb;
END $$;
-- Account is always derived from the verified session, never supplied by caller.
CREATE FUNCTION clan_empire_data_api.character_read(p_token_hash text)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE s text;
BEGIN
 PERFORM clan_empire.require_data_actor();
 s:=clan_empire.read_telegram_session(p_token_hash);
 IF s IS NULL OR NOT EXISTS(SELECT 1 FROM clan_empire.data_api_testers t WHERE t.subject=s) THEN RAISE EXCEPTION 'invalid_credentials' USING ERRCODE='42501'; END IF;
 RETURN clan_empire.read_verified_character('telegram',s);
END $$;
CREATE FUNCTION clan_empire_data_api.character_register(p_token_hash text,p_nickname text,p_form text)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE s text;
BEGIN
 PERFORM clan_empire.require_data_actor();
 -- Lock session against concurrent logout during registration.
 SELECT t.subject INTO s FROM clan_empire.telegram_sessions t
 WHERE t.token_hash=p_token_hash AND t.revoked_at IS NULL AND t.expires_at>pg_catalog.clock_timestamp() FOR UPDATE;
 IF s IS NULL OR NOT EXISTS(SELECT 1 FROM clan_empire.data_api_testers t WHERE t.subject=s) THEN RAISE EXCEPTION 'invalid_credentials' USING ERRCODE='42501'; END IF;
 PERFORM clan_empire.register_verified_identity('telegram',s,p_nickname,p_form);
 RETURN clan_empire.read_verified_character('telegram',s);
END $$;
CREATE FUNCTION clan_empire_data_api.consume_limit(p_key text)
RETURNS boolean LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 PERFORM clan_empire.require_data_actor();
 RETURN clan_empire.consume_rate_limit(p_key);
END $$;
-- All new callable endpoints have existing runtime privilege, not postgres or service_role.
DO $$
DECLARE sig text;
BEGIN
 FOREACH sig IN ARRAY ARRAY['issue_session(text,text,text,bigint)','session_subject(text)','revoke_session(text)','character_read(text)','character_register(text,text,text)','consume_limit(text)'] LOOP
  EXECUTE 'REVOKE ALL ON FUNCTION clan_empire_data_api.'||sig||' FROM PUBLIC,anon,authenticated,service_role';
  EXECUTE 'ALTER FUNCTION clan_empire_data_api.'||sig||' OWNER TO clan_empire_runtime';
  EXECUTE 'GRANT EXECUTE ON FUNCTION clan_empire_data_api.'||sig||' TO authenticated';
 END LOOP;
END $$;
-- Snapshot also enforces current membership at the SQL boundary.
CREATE OR REPLACE FUNCTION clan_empire_data_api.snapshot_v2(p_token_hash text,p_subject text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 PERFORM clan_empire.require_data_actor();
 IF p_token_hash IS NULL OR p_token_hash !~ '^[0-9a-f]{64}$' OR p_subject IS NULL OR p_subject !~ '^[1-9][0-9]{0,15}$' THEN RAISE EXCEPTION 'invalid_request' USING ERRCODE='22023'; END IF;
 IF NOT EXISTS(SELECT 1 FROM clan_empire.data_api_testers t WHERE t.subject=p_subject) THEN RETURN NULL; END IF;
 RETURN clan_empire.read_atomic_snapshot_v2(p_token_hash,p_subject);
END $$;
COMMIT;
 AND CASE WHEN subject ~ '^[1-9][0-9]{0,15})
);
ALTER TABLE clan_empire.data_api_testers ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON clan_empire.data_api_testers FROM PUBLIC,anon,authenticated,service_role;
GRANT SELECT(subject) ON clan_empire.data_api_testers TO clan_empire_runtime,clan_empire_data_snapshot_owner;
CREATE POLICY data_testers_read ON clan_empire.data_api_testers FOR SELECT TO clan_empire_runtime,clan_empire_data_snapshot_owner USING(true);
-- Gate shared by narrow RPCs only; caller cannot call it directly.
CREATE FUNCTION clan_empire.require_data_actor() RETURNS void
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT EXISTS (
   SELECT 1 FROM clan_empire.data_api_actor a WHERE a.actor_id=auth.uid()
 ) OR coalesce(nullif(pg_catalog.current_setting('request.jwt.claims',true),'')::jsonb->>'role','') <> 'authenticated' THEN
   RAISE EXCEPTION 'forbidden' USING ERRCODE='42501';
 END IF;
END $$;
REVOKE ALL ON FUNCTION clan_empire.require_data_actor() FROM PUBLIC,anon,authenticated,service_role;
ALTER FUNCTION clan_empire.require_data_actor() OWNER TO clan_empire_data_snapshot_owner;
GRANT EXECUTE ON FUNCTION clan_empire.require_data_actor() TO clan_empire_runtime;
-- Login proof is verified by the trusted backend before this narrow RPC.
CREATE FUNCTION clan_empire_data_api.issue_session(p_token_hash text,p_proof_hash text,p_subject text,p_auth_date bigint)
RETURNS timestamptz LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 PERFORM clan_empire.require_data_actor();
 IF NOT EXISTS(SELECT 1 FROM clan_empire.data_api_testers t WHERE t.subject=p_subject) THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 RETURN clan_empire.issue_telegram_session(p_token_hash,p_proof_hash,p_subject,p_auth_date);
END $$;
CREATE FUNCTION clan_empire_data_api.session_subject(p_token_hash text)
RETURNS text LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE s text;
BEGIN
 PERFORM clan_empire.require_data_actor();
 s:=clan_empire.read_telegram_session(p_token_hash);
 IF NOT EXISTS(SELECT 1 FROM clan_empire.data_api_testers t WHERE t.subject=s) THEN RETURN NULL; END IF;
 RETURN s;
END $$;
CREATE FUNCTION clan_empire_data_api.revoke_session(p_token_hash text)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 PERFORM clan_empire.require_data_actor();
 IF p_token_hash IS NULL OR p_token_hash !~ '^[0-9a-f]{64}$' THEN RAISE EXCEPTION 'invalid_request' USING ERRCODE='22023'; END IF;
 PERFORM clan_empire.revoke_telegram_session(p_token_hash);
 RETURN 'true'::jsonb;
END $$;
-- Account is always derived from the verified session, never supplied by caller.
CREATE FUNCTION clan_empire_data_api.character_read(p_token_hash text)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE s text;
BEGIN
 PERFORM clan_empire.require_data_actor();
 s:=clan_empire.read_telegram_session(p_token_hash);
 IF s IS NULL OR NOT EXISTS(SELECT 1 FROM clan_empire.data_api_testers t WHERE t.subject=s) THEN RAISE EXCEPTION 'invalid_credentials' USING ERRCODE='42501'; END IF;
 RETURN clan_empire.read_verified_character('telegram',s);
END $$;
CREATE FUNCTION clan_empire_data_api.character_register(p_token_hash text,p_nickname text,p_form text)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE s text;
BEGIN
 PERFORM clan_empire.require_data_actor();
 -- Lock session against concurrent logout during registration.
 SELECT t.subject INTO s FROM clan_empire.telegram_sessions t
 WHERE t.token_hash=p_token_hash AND t.revoked_at IS NULL AND t.expires_at>pg_catalog.clock_timestamp() FOR UPDATE;
 IF s IS NULL OR NOT EXISTS(SELECT 1 FROM clan_empire.data_api_testers t WHERE t.subject=s) THEN RAISE EXCEPTION 'invalid_credentials' USING ERRCODE='42501'; END IF;
 PERFORM clan_empire.register_verified_identity('telegram',s,p_nickname,p_form);
 RETURN clan_empire.read_verified_character('telegram',s);
END $$;
CREATE FUNCTION clan_empire_data_api.consume_limit(p_key text)
RETURNS boolean LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 PERFORM clan_empire.require_data_actor();
 RETURN clan_empire.consume_rate_limit(p_key);
END $$;
-- All new callable endpoints have existing runtime privilege, not postgres or service_role.
DO $$
DECLARE sig text;
BEGIN
 FOREACH sig IN ARRAY ARRAY['issue_session(text,text,text,bigint)','session_subject(text)','revoke_session(text)','character_read(text)','character_register(text,text,text)','consume_limit(text)'] LOOP
  EXECUTE 'REVOKE ALL ON FUNCTION clan_empire_data_api.'||sig||' FROM PUBLIC,anon,authenticated,service_role';
  EXECUTE 'ALTER FUNCTION clan_empire_data_api.'||sig||' OWNER TO clan_empire_runtime';
  EXECUTE 'GRANT EXECUTE ON FUNCTION clan_empire_data_api.'||sig||' TO authenticated';
 END LOOP;
END $$;
-- Snapshot also enforces current membership at the SQL boundary.
CREATE OR REPLACE FUNCTION clan_empire_data_api.snapshot_v2(p_token_hash text,p_subject text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 PERFORM clan_empire.require_data_actor();
 IF p_token_hash IS NULL OR p_token_hash !~ '^[0-9a-f]{64}$' OR p_subject IS NULL OR p_subject !~ '^[1-9][0-9]{0,15}$' THEN RAISE EXCEPTION 'invalid_request' USING ERRCODE='22023'; END IF;
 IF NOT EXISTS(SELECT 1 FROM clan_empire.data_api_testers t WHERE t.subject=p_subject) THEN RETURN NULL; END IF;
 RETURN clan_empire.read_atomic_snapshot_v2(p_token_hash,p_subject);
END $$;
COMMIT;
 THEN subject::bigint<=4503599627370495 ELSE false END)
);
ALTER TABLE clan_empire.data_api_testers ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON clan_empire.data_api_testers FROM PUBLIC,anon,authenticated,service_role;
GRANT SELECT(subject) ON clan_empire.data_api_testers TO clan_empire_runtime,clan_empire_data_snapshot_owner;
CREATE POLICY data_testers_read ON clan_empire.data_api_testers FOR SELECT TO clan_empire_runtime,clan_empire_data_snapshot_owner USING(true);
-- Gate shared by narrow RPCs only; caller cannot call it directly.
CREATE FUNCTION clan_empire.require_data_actor() RETURNS void
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT EXISTS (
   SELECT 1 FROM clan_empire.data_api_actor a WHERE a.actor_id=auth.uid()
 ) OR coalesce(nullif(pg_catalog.current_setting('request.jwt.claims',true),'')::jsonb->>'role','') <> 'authenticated' THEN
   RAISE EXCEPTION 'forbidden' USING ERRCODE='42501';
 END IF;
END $$;
REVOKE ALL ON FUNCTION clan_empire.require_data_actor() FROM PUBLIC,anon,authenticated,service_role;
ALTER FUNCTION clan_empire.require_data_actor() OWNER TO clan_empire_data_snapshot_owner;
GRANT EXECUTE ON FUNCTION clan_empire.require_data_actor() TO clan_empire_runtime;
-- Login proof is verified by the trusted backend before this narrow RPC.
CREATE FUNCTION clan_empire_data_api.issue_session(p_token_hash text,p_proof_hash text,p_subject text,p_auth_date bigint)
RETURNS timestamptz LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 PERFORM clan_empire.require_data_actor();
 IF NOT EXISTS(SELECT 1 FROM clan_empire.data_api_testers t WHERE t.subject=p_subject) THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 RETURN clan_empire.issue_telegram_session(p_token_hash,p_proof_hash,p_subject,p_auth_date);
END $$;
CREATE FUNCTION clan_empire_data_api.session_subject(p_token_hash text)
RETURNS text LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE s text;
BEGIN
 PERFORM clan_empire.require_data_actor();
 s:=clan_empire.read_telegram_session(p_token_hash);
 IF NOT EXISTS(SELECT 1 FROM clan_empire.data_api_testers t WHERE t.subject=s) THEN RETURN NULL; END IF;
 RETURN s;
END $$;
CREATE FUNCTION clan_empire_data_api.revoke_session(p_token_hash text)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 PERFORM clan_empire.require_data_actor();
 IF p_token_hash IS NULL OR p_token_hash !~ '^[0-9a-f]{64}$' THEN RAISE EXCEPTION 'invalid_request' USING ERRCODE='22023'; END IF;
 PERFORM clan_empire.revoke_telegram_session(p_token_hash);
 RETURN 'true'::jsonb;
END $$;
-- Account is always derived from the verified session, never supplied by caller.
CREATE FUNCTION clan_empire_data_api.character_read(p_token_hash text)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE s text;
BEGIN
 PERFORM clan_empire.require_data_actor();
 s:=clan_empire.read_telegram_session(p_token_hash);
 IF s IS NULL OR NOT EXISTS(SELECT 1 FROM clan_empire.data_api_testers t WHERE t.subject=s) THEN RAISE EXCEPTION 'invalid_credentials' USING ERRCODE='42501'; END IF;
 RETURN clan_empire.read_verified_character('telegram',s);
END $$;
CREATE FUNCTION clan_empire_data_api.character_register(p_token_hash text,p_nickname text,p_form text)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE s text;
BEGIN
 PERFORM clan_empire.require_data_actor();
 -- Lock session against concurrent logout during registration.
 SELECT t.subject INTO s FROM clan_empire.telegram_sessions t
 WHERE t.token_hash=p_token_hash AND t.revoked_at IS NULL AND t.expires_at>pg_catalog.clock_timestamp() FOR UPDATE;
 IF s IS NULL OR NOT EXISTS(SELECT 1 FROM clan_empire.data_api_testers t WHERE t.subject=s) THEN RAISE EXCEPTION 'invalid_credentials' USING ERRCODE='42501'; END IF;
 PERFORM clan_empire.register_verified_identity('telegram',s,p_nickname,p_form);
 RETURN clan_empire.read_verified_character('telegram',s);
END $$;
CREATE FUNCTION clan_empire_data_api.consume_limit(p_key text)
RETURNS boolean LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 PERFORM clan_empire.require_data_actor();
 RETURN clan_empire.consume_rate_limit(p_key);
END $$;
-- All new callable endpoints have existing runtime privilege, not postgres or service_role.
DO $$
DECLARE sig text;
BEGIN
 FOREACH sig IN ARRAY ARRAY['issue_session(text,text,text,bigint)','session_subject(text)','revoke_session(text)','character_read(text)','character_register(text,text,text)','consume_limit(text)'] LOOP
  EXECUTE 'REVOKE ALL ON FUNCTION clan_empire_data_api.'||sig||' FROM PUBLIC,anon,authenticated,service_role';
  EXECUTE 'ALTER FUNCTION clan_empire_data_api.'||sig||' OWNER TO clan_empire_runtime';
  EXECUTE 'GRANT EXECUTE ON FUNCTION clan_empire_data_api.'||sig||' TO authenticated';
 END LOOP;
END $$;
-- Snapshot also enforces current membership at the SQL boundary.
CREATE OR REPLACE FUNCTION clan_empire_data_api.snapshot_v2(p_token_hash text,p_subject text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 PERFORM clan_empire.require_data_actor();
 IF p_token_hash IS NULL OR p_token_hash !~ '^[0-9a-f]{64}$' OR p_subject IS NULL OR p_subject !~ '^[1-9][0-9]{0,15}$' THEN RAISE EXCEPTION 'invalid_request' USING ERRCODE='22023'; END IF;
 IF NOT EXISTS(SELECT 1 FROM clan_empire.data_api_testers t WHERE t.subject=p_subject) THEN RETURN NULL; END IF;
 RETURN clan_empire.read_atomic_snapshot_v2(p_token_hash,p_subject);
END $$;
COMMIT;
