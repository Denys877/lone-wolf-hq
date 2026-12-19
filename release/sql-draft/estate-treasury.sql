-- Alternative funding model, isolated staging only. No public RPC.
BEGIN;
CREATE TABLE lw_internal.treasury_control (
 id boolean PRIMARY KEY DEFAULT true CHECK(id),
 enabled boolean NOT NULL DEFAULT false
);
INSERT INTO lw_internal.treasury_control DEFAULT VALUES;
CREATE TABLE lw_internal.treasury_ledger (
 event_id uuid PRIMARY KEY,
 actor_id bigint NOT NULL REFERENCES public."Members"(id),
 delta integer NOT NULL CHECK(delta<>0),
 building_id text REFERENCES public.lw_estate_levels(building_id),
 target_level smallint,
 created_at timestamptz NOT NULL DEFAULT now(),
 CHECK((delta>0 AND building_id IS NULL AND target_level IS NULL) OR
       (delta<0 AND building_id IS NOT NULL AND target_level IS NOT NULL AND target_level BETWEEN 2 AND 5))
);
ALTER TABLE lw_internal.treasury_control ENABLE ROW LEVEL SECURITY;
ALTER TABLE lw_internal.treasury_ledger ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON lw_internal.treasury_control,lw_internal.treasury_ledger FROM PUBLIC,anon,authenticated,service_role;

-- Serialize treasury operations on the singleton, then member, then building.
CREATE FUNCTION lw_internal.treasury_actor(p_actor bigint,p_alpha boolean)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE active_mode boolean; actor_rank text; locked boolean;
BEGIN
 SELECT enabled INTO active_mode FROM lw_internal.treasury_control WHERE id FOR UPDATE;
 IF active_mode IS DISTINCT FROM true THEN RAISE EXCEPTION 'treasury_disabled'; END IF;
 SELECT fortress_state.locked INTO locked FROM public.fortress_state WHERE id=1 FOR SHARE;
 IF locked IS DISTINCT FROM false THEN RAISE EXCEPTION 'locked'; END IF;
 PERFORM lw_internal.lock_wallet(p_actor);
 SELECT rank::text INTO actor_rank FROM public."Members" WHERE id=p_actor AND is_active AND telegram_id IS NOT NULL;
 IF NOT FOUND OR (p_alpha AND actor_rank IS DISTINCT FROM 'ALPHA') THEN RAISE EXCEPTION 'treasury_denied'; END IF;
 IF actor_rank IS DISTINCT FROM 'ALPHA' AND EXISTS(SELECT 1 FROM public.fortress_blocks WHERE member_id=p_actor AND until_at>now()) THEN RAISE EXCEPTION 'treasury_denied'; END IF;
END $$;
CREATE FUNCTION lw_internal.contribute_fangs(p_actor bigint,p_amount integer,p_event uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE prior lw_internal.treasury_ledger%ROWTYPE; balance bigint;
BEGIN
 IF p_amount IS NULL OR p_amount<=0 OR p_event IS NULL THEN RAISE EXCEPTION 'invalid_request'; END IF;
 PERFORM lw_internal.treasury_actor(p_actor,false);
 SELECT * INTO prior FROM lw_internal.treasury_ledger WHERE event_id=p_event;
 IF FOUND THEN
  IF prior.actor_id=p_actor AND prior.delta=p_amount AND prior.building_id IS NULL THEN RETURN false; END IF;
  RAISE EXCEPTION 'event_conflict';
 END IF;
 SELECT COALESCE(sum(delta),0) INTO balance FROM public.lw_fang_ledger WHERE member_id=p_actor;
 IF balance<p_amount THEN RAISE EXCEPTION 'insufficient_fangs'; END IF;
 INSERT INTO public.lw_fang_ledger(member_id,event_key,delta,reason) VALUES(p_actor,'treasury:'||p_event::text,-p_amount,'treasury_contribution');
 INSERT INTO lw_internal.treasury_ledger(event_id,actor_id,delta) VALUES(p_event,p_actor,p_amount);
 RETURN true;
END $$;
CREATE FUNCTION lw_internal.upgrade_from_treasury(p_actor bigint,p_building text,p_level integer,p_cost integer,p_event uuid)
RETURNS integer LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE prior lw_internal.treasury_ledger%ROWTYPE; actual_level integer; actual_cost integer; balance bigint;
BEGIN
 IF p_event IS NULL OR p_building IS NULL OR p_level IS NULL OR p_level NOT BETWEEN 1 AND 4 OR p_cost IS NULL OR p_cost<=0 THEN RAISE EXCEPTION 'invalid_request'; END IF;
 PERFORM lw_internal.treasury_actor(p_actor,true);
 SELECT * INTO prior FROM lw_internal.treasury_ledger WHERE event_id=p_event;
 IF FOUND THEN
  IF prior.actor_id=p_actor AND prior.delta=-p_cost AND prior.building_id=p_building AND prior.target_level=p_level+1 THEN RETURN p_level+1; END IF;
  RAISE EXCEPTION 'event_conflict';
 END IF;
 SELECT level INTO actual_level FROM public.lw_estate_levels WHERE building_id=p_building FOR UPDATE;
 IF actual_level IS DISTINCT FROM p_level THEN RAISE EXCEPTION 'stale_level'; END IF;
 SELECT cost INTO actual_cost FROM public.lw_estate_upgrade_cost WHERE building_id=p_building AND target_level=p_level+1 FOR SHARE;
 IF actual_cost IS NULL THEN RAISE EXCEPTION 'price_unconfigured'; END IF;
 IF actual_cost<>p_cost THEN RAISE EXCEPTION 'price_changed'; END IF;
 SELECT COALESCE(sum(delta),0) INTO balance FROM lw_internal.treasury_ledger;
 IF balance<p_cost THEN RAISE EXCEPTION 'insufficient_treasury'; END IF;
 INSERT INTO lw_internal.treasury_ledger(event_id,actor_id,delta,building_id,target_level) VALUES(p_event,p_actor,-p_cost,p_building,p_level+1);
 UPDATE public.lw_estate_levels SET level=p_level+1,updated_at=now() WHERE building_id=p_building;
 RETURN p_level+1;
END $$;
REVOKE ALL ON FUNCTION lw_internal.treasury_actor(bigint,boolean),lw_internal.contribute_fangs(bigint,integer,uuid),lw_internal.upgrade_from_treasury(bigint,text,integer,integer,uuid) FROM PUBLIC,anon,authenticated,service_role;
-- Do not wire either function to a client before the funding model is approved.
CREATE OR REPLACE FUNCTION lw_internal.confirm_estate_upgrade(p_member bigint,p_building text,p_level integer,p_cost integer,p_event uuid)
RETURNS integer LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE actor_rank text; actual_level integer; actual_cost integer; prior public.lw_fang_ledger%ROWTYPE;
BEGIN
 -- Mutually exclusive funding modes; lock before member/building.
 PERFORM 1 FROM lw_internal.treasury_control WHERE id AND NOT enabled FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'treasury_funding_required'; END IF;
 IF p_event IS NULL OR p_building IS NULL OR p_level IS NULL OR p_level NOT BETWEEN 1 AND 4 OR p_cost IS NULL OR p_cost<=0 THEN RAISE EXCEPTION 'invalid_request'; END IF;
 PERFORM lw_internal.lock_wallet(p_member);
 SELECT rank::text INTO actor_rank FROM public."Members" WHERE id=p_member AND is_active FOR UPDATE;
 IF NOT FOUND OR actor_rank IS DISTINCT FROM 'ALPHA' THEN RAISE EXCEPTION 'upgrade_denied'; END IF;
 SELECT * INTO prior FROM public.lw_fang_ledger WHERE event_key='estate:'||p_event::text;
 IF FOUND THEN
  IF prior.member_id=p_member AND prior.reason='upgrade:'||p_building||':'||(p_level+1) AND prior.delta=-p_cost THEN RETURN p_level+1; END IF;
  RAISE EXCEPTION 'event_conflict';
 END IF;
 SELECT level INTO actual_level FROM public.lw_estate_levels WHERE building_id=p_building FOR UPDATE;
 IF NOT FOUND OR actual_level<>p_level THEN RAISE EXCEPTION 'stale_level'; END IF;
 SELECT cost INTO actual_cost FROM public.lw_estate_upgrade_cost WHERE building_id=p_building AND target_level=p_level+1 FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'price_unconfigured'; END IF;
 IF actual_cost<>p_cost THEN RAISE EXCEPTION 'price_changed'; END IF;
 RETURN lw_internal.upgrade_estate(p_member,p_building,p_level,p_event::text);
END;
$$;
ROLLBACK;
