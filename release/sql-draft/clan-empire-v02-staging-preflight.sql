-- Read-only preflight. Run only on the confirmed staging project.
BEGIN READ ONLY;
DO $gate$
DECLARE missing text;
BEGIN
 SELECT string_agg(t,', ') INTO missing FROM unnest(ARRAY['accounts','characters','identities','rules','telegram_sessions','link_challenges','identity_link_events','rate_windows']) t WHERE to_regclass('clan_empire.'||t) IS NULL;
 IF missing IS NOT NULL THEN RAISE EXCEPTION 'missing base tables: %',missing; END IF;
 IF EXISTS(SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='clan_empire' AND c.relkind='r' AND NOT c.relrowsecurity) THEN RAISE EXCEPTION 'RLS missing'; END IF;
 IF EXISTS(SELECT 1 FROM clan_empire.accounts) OR EXISTS(SELECT 1 FROM clan_empire.characters) OR EXISTS(SELECT 1 FROM clan_empire.identities) THEN RAISE EXCEPTION 'nonempty RPG: stop and review'; END IF;
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname LIKE 'clan_empire%' AND (rolsuper OR rolbypassrls)) THEN RAISE EXCEPTION 'unsafe role'; END IF;
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='clan_empire_hunt_runtime') THEN RAISE EXCEPTION 'hunt role already exists: review'; END IF;
 IF EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema='clan_empire' AND table_name='characters' AND column_name='health_at') OR to_regclass('clan_empire.hunt_receipts') IS NOT NULL OR to_regclass('clan_empire.wallets') IS NOT NULL THEN RAISE EXCEPTION 'partial install: review'; END IF;
END;$gate$;
SELECT 'base schema preflight passed; deployment authorization and runtime setup still required' AS status;
ROLLBACK;
