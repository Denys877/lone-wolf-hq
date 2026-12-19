-- DRAFT ONLY: trusted server entrypoint. No client access.
-- Test policy: active ALPHA spends personal fangs on clan-wide estates.
BEGIN;
CREATE FUNCTION lw_internal.confirm_estate_upgrade(p_member bigint,p_building text,p_level integer,p_cost integer,p_event uuid)
RETURNS integer LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE actor_rank text; actual_level integer; actual_cost integer; prior public.lw_fang_ledger%ROWTYPE;
BEGIN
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
REVOKE ALL ON FUNCTION lw_internal.confirm_estate_upgrade(bigint,text,integer,integer,uuid) FROM PUBLIC,anon,authenticated;
-- A narrow private definer is used only for the trusted server's transactional
-- operation. The caller must independently verify Telegram and device session.
CREATE FUNCTION lw_internal.confirm_estate_upgrade_trusted(p_member bigint,p_building text,p_level integer,p_cost integer,p_event uuid)
RETURNS integer LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$
 SELECT lw_internal.confirm_estate_upgrade(p_member,p_building,p_level,p_cost,p_event);
$$;
REVOKE ALL ON FUNCTION lw_internal.confirm_estate_upgrade_trusted(bigint,text,integer,integer,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION lw_internal.confirm_estate_upgrade_trusted(bigint,text,integer,integer,uuid) TO service_role;
CREATE FUNCTION public.lw_estate_upgrade_server(p_member bigint,p_building text,p_level integer,p_cost integer,p_event uuid)
RETURNS integer LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$
 SELECT lw_internal.confirm_estate_upgrade_trusted(p_member,p_building,p_level,p_cost,p_event);
$$;
REVOKE ALL ON FUNCTION public.lw_estate_upgrade_server(bigint,text,integer,integer,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.lw_estate_upgrade_server(bigint,text,integer,integer,uuid) TO service_role;
ROLLBACK;
