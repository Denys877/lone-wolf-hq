-- DRAFT ONLY: depends on estate-levels, fang-ledger, and lw_internal schema.
-- Run together in isolated staging after replacing draft rollbacks.
BEGIN;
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
ROLLBACK;
