-- Staging only. Invoker RPCs, restricted to the trusted Edge Function role.
-- No new write grants on existing Members, fortress_state or MLBB tables.
BEGIN;
REVOKE ALL ON public.lw_fang_ledger,public.lw_estate_levels,public.lw_estate_upgrade_cost FROM service_role;
GRANT SELECT ON public.lw_fang_ledger,public.lw_estate_levels,public.lw_estate_upgrade_cost TO service_role;
GRANT INSERT(member_id,event_key,delta,reason) ON public.lw_fang_ledger TO service_role;
GRANT USAGE ON SEQUENCE public.lw_fang_ledger_id_seq TO service_role;
GRANT UPDATE(level,updated_at) ON public.lw_estate_levels TO service_role;
-- PostgreSQL requires UPDATE on at least one column for row locking.
GRANT UPDATE(building_id) ON public.lw_estate_upgrade_cost TO service_role;
GRANT UPDATE(id) ON lw_internal.treasury_control,lw_internal.cosmetic_control TO service_role;
GRANT UPDATE(item_id) ON lw_internal.cosmetic_catalog TO service_role;
GRANT INSERT(event_id,actor_id,delta,building_id,target_level) ON lw_internal.treasury_ledger TO service_role;
GRANT INSERT(member_id,item_id,purchase_event) ON lw_internal.cosmetic_inventory TO service_role;
GRANT INSERT(member_id,category,item_id),UPDATE(item_id),DELETE ON lw_internal.cosmetic_equipped TO service_role;
GRANT EXECUTE ON FUNCTION lw_internal.lock_wallet(bigint),lw_internal.treasury_actor(bigint,boolean),lw_internal.contribute_fangs(bigint,integer,uuid),lw_internal.upgrade_from_treasury(bigint,text,integer,integer,uuid),lw_internal.cosmetic_actor(bigint),lw_internal.buy_cosmetic(bigint,text,integer,uuid),lw_internal.equip_cosmetic(bigint,text,text) TO service_role;

CREATE FUNCTION public.lw_treasury_contribute_server(p_member bigint,p_amount integer,p_event uuid)
RETURNS boolean LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$
 SELECT lw_internal.contribute_fangs(p_member,p_amount,p_event);
$$;
CREATE FUNCTION public.lw_treasury_upgrade_server(p_member bigint,p_building text,p_level integer,p_cost integer,p_event uuid)
RETURNS integer LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$
 SELECT lw_internal.upgrade_from_treasury(p_member,p_building,p_level,p_cost,p_event);
$$;
CREATE FUNCTION public.lw_cosmetic_buy_server(p_member bigint,p_item text,p_cost integer,p_event uuid)
RETURNS boolean LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$
 SELECT lw_internal.buy_cosmetic(p_member,p_item,p_cost,p_event);
$$;
CREATE FUNCTION public.lw_cosmetic_equip_server(p_member bigint,p_category text,p_item text)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
BEGIN
 PERFORM lw_internal.equip_cosmetic(p_member,p_category,p_item);
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.lw_treasury_contribute_server(bigint,integer,uuid),public.lw_treasury_upgrade_server(bigint,text,integer,integer,uuid),public.lw_cosmetic_buy_server(bigint,text,integer,uuid),public.lw_cosmetic_equip_server(bigint,text,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.lw_treasury_contribute_server(bigint,integer,uuid),public.lw_treasury_upgrade_server(bigint,text,integer,integer,uuid),public.lw_cosmetic_buy_server(bigint,text,integer,uuid),public.lw_cosmetic_equip_server(bigint,text,text) TO service_role;
-- service_role is a trusted backend, not a user role. It can insert ledger rows,
-- but cannot edit or delete historical entries. Never expose its key.
ROLLBACK;
