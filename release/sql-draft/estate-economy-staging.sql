-- Combined staging rehearsal only. Never apply to production.
BEGIN;
-- Draft, not applied. Clan-wide levels, no spending or awards.

CREATE TABLE public.lw_estate_levels (
 building_id text PRIMARY KEY CHECK (building_id IN ('alpha-throne','fang-barracks','hunters-den','pack-treasury','fang-forge','watchtower','wolf-supplies','brotherhood-hall')),
 level smallint NOT NULL DEFAULT 1 CHECK (level BETWEEN 1 AND 5),
 updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.lw_estate_levels ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lw_estate_levels FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.lw_estate_levels TO service_role;
INSERT INTO public.lw_estate_levels(building_id) VALUES
 ('alpha-throne'),('fang-barracks'),('hunters-den'),('pack-treasury'),
 ('fang-forge'),('watchtower'),('wolf-supplies'),('brotherhood-hall');
-- Future upgrades must use an authorized atomic server operation.
-- No client writes and no currency deductions in this draft.
SELECT count(*) AS buildings, min(level) AS min_level,max(level) AS max_level FROM public.lw_estate_levels;


-- DRAFT ONLY. Separate currency; no changes to PTS or existing uploads.

CREATE TABLE public.lw_fang_ledger (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 member_id bigint NOT NULL REFERENCES public."Members"(id),
 event_key text NOT NULL UNIQUE CHECK(length(event_key) BETWEEN 1 AND 200),
 delta integer NOT NULL CHECK(delta<>0),
 reason text NOT NULL CHECK(length(reason) BETWEEN 1 AND 200),
 created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.lw_fang_ledger ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lw_fang_ledger FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.lw_fang_ledger TO service_role;
CREATE INDEX lw_fang_ledger_member_idx ON public.lw_fang_ledger(member_id);
-- Read balance using SUM(delta) for authenticated member on trusted server.
-- Future spending RPC must serialize per member, check sufficient funds,
-- authorize actor, and atomically insert debit and update estate level.
-- Unique event_key prevents replay of the same award or debit.
-- No write grants until authorized server RPC and concurrency tests exist.


-- DRAFT: requires fang-ledger schema and trusted review integration.
-- Not a public RPC. No production execution.

CREATE SCHEMA IF NOT EXISTS lw_internal;
REVOKE ALL ON SCHEMA lw_internal FROM PUBLIC, anon, authenticated;
-- Shared transaction lock for all personal currency mutations, including trusted RPCs.
-- Does not require granting UPDATE on the existing Members table to service_role.
CREATE FUNCTION lw_internal.lock_wallet(p_member bigint)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
BEGIN
 IF p_member IS NULL OR p_member<=0 THEN RAISE EXCEPTION 'invalid_member'; END IF;
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('lone-wolf-wallet:'||p_member::text,0));
END $$;
REVOKE ALL ON FUNCTION lw_internal.lock_wallet(bigint) FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION lw_internal.award_fangs(p_member bigint,p_event text,p_amount integer,p_reason text)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE inserted_id bigint;
BEGIN
 IF p_amount IS NULL OR p_amount<=0 OR p_event IS NULL OR length(p_event) NOT BETWEEN 1 AND 200 THEN
  RAISE EXCEPTION 'invalid_award';
 END IF;
 PERFORM lw_internal.lock_wallet(p_member);
 PERFORM 1 FROM public."Members" WHERE id=p_member AND is_active FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'inactive_member'; END IF;
 INSERT INTO public.lw_fang_ledger(member_id,event_key,delta,reason)
 VALUES(p_member,p_event,p_amount,p_reason)
 ON CONFLICT(event_key) DO NOTHING RETURNING id INTO inserted_id;
 IF inserted_id IS NULL AND NOT EXISTS (
 SELECT 1 FROM public.lw_fang_ledger WHERE event_key=p_event AND member_id=p_member AND delta=p_amount AND reason=p_reason
 ) THEN RAISE EXCEPTION 'event_conflict'; END IF;
 RETURN inserted_id IS NOT NULL;
END;
$$;
REVOKE ALL ON FUNCTION lw_internal.award_fangs(bigint,text,integer,text) FROM PUBLIC,anon,authenticated;
-- No service grants until caller authorization and reward policy are integrated.


-- DRAFT ONLY: depends on estate-levels, fang-ledger, and lw_internal schema.
-- Run together in isolated staging after replacing draft rollbacks.

CREATE TABLE public.lw_estate_upgrade_cost (
 building_id text NOT NULL REFERENCES public.lw_estate_levels(building_id),
 target_level smallint NOT NULL CHECK(target_level BETWEEN 2 AND 5),
 cost integer NOT NULL CHECK(cost>0),
 PRIMARY KEY(building_id,target_level)
);
ALTER TABLE public.lw_estate_upgrade_cost ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lw_estate_upgrade_cost FROM PUBLIC,anon,authenticated;
-- No prices seeded: unconfigured upgrades fail closed.
CREATE FUNCTION lw_internal.upgrade_estate(p_member bigint,p_building text,p_expected_level integer,p_event text)
RETURNS integer LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE current_level integer; price integer; balance bigint; prior public.lw_fang_ledger%ROWTYPE; event_id text; event_reason text;
BEGIN
 IF p_event IS NULL OR length(p_event) NOT BETWEEN 1 AND 160 OR p_expected_level IS NULL OR p_expected_level NOT BETWEEN 1 AND 4 THEN RAISE EXCEPTION 'invalid_request'; END IF;
 event_id:='estate:'||p_event;
 event_reason:='upgrade:'||p_building||':'||(p_expected_level+1);
 PERFORM lw_internal.lock_wallet(p_member);
 PERFORM 1 FROM public."Members" WHERE id=p_member AND is_active FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'inactive_member'; END IF;
 SELECT * INTO prior FROM public.lw_fang_ledger WHERE event_key=event_id;
 IF FOUND THEN
  IF prior.member_id=p_member AND prior.reason=event_reason AND prior.delta<0 THEN RETURN p_expected_level+1; END IF;
  RAISE EXCEPTION 'event_conflict';
 END IF;
 SELECT level INTO current_level FROM public.lw_estate_levels WHERE building_id=p_building FOR UPDATE;
 IF NOT FOUND OR current_level<>p_expected_level THEN RAISE EXCEPTION 'stale_level'; END IF;
 SELECT cost INTO price FROM public.lw_estate_upgrade_cost WHERE building_id=p_building AND target_level=current_level+1;
 IF NOT FOUND THEN RAISE EXCEPTION 'price_unconfigured'; END IF;
 SELECT COALESCE(sum(delta),0) INTO balance FROM public.lw_fang_ledger WHERE member_id=p_member;
 IF balance<price THEN RAISE EXCEPTION 'insufficient_fangs'; END IF;
 INSERT INTO public.lw_fang_ledger(member_id,event_key,delta,reason) VALUES(p_member,event_id,-price,event_reason);
 UPDATE public.lw_estate_levels SET level=current_level+1,updated_at=now() WHERE building_id=p_building;
 RETURN current_level+1;
END;
$$;
REVOKE ALL ON FUNCTION lw_internal.upgrade_estate(bigint,text,integer,text) FROM PUBLIC,anon,authenticated;
-- No execution grants: trusted caller must verify Telegram identity and clan upgrade permissions.


-- Structural assertions before rollback.
DO $$ BEGIN
 IF (SELECT count(*) FROM public.lw_estate_levels)<>8 THEN RAISE EXCEPTION 'expected eight buildings'; END IF;
 IF EXISTS(SELECT 1 FROM public.lw_estate_levels WHERE level<>1) THEN RAISE EXCEPTION 'invalid initial level'; END IF;
 IF EXISTS(SELECT 1 FROM public.lw_estate_upgrade_cost) THEN RAISE EXCEPTION 'unexpected prices'; END IF;
 IF EXISTS(SELECT 1 FROM public.lw_fang_ledger) THEN RAISE EXCEPTION 'unexpected awards'; END IF;
END $$;
ROLLBACK;
