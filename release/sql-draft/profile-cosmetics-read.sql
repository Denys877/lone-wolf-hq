-- DRAFT ONLY. Requires installed estate and fang ledger schemas in staging.
BEGIN;
GRANT SELECT ON lw_internal.cosmetic_control,lw_internal.cosmetic_catalog,lw_internal.cosmetic_inventory,lw_internal.cosmetic_equipped TO service_role;
-- Trusted server read-only access; no browser access or write privileges.
GRANT SELECT ON lw_internal.treasury_control,lw_internal.treasury_ledger TO service_role;
CREATE OR REPLACE FUNCTION lw_internal.estate_snapshot(p_member bigint)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE result jsonb;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public."Members" WHERE id=p_member AND is_active) THEN
  RAISE EXCEPTION 'inactive_member';
 END IF;
 SELECT jsonb_build_object(
 'fang_balance',(SELECT coalesce(sum(delta),0) FROM public.lw_fang_ledger WHERE member_id=p_member),
 'treasury',(SELECT CASE WHEN enabled THEN jsonb_build_object('enabled',true,'balance',(SELECT coalesce(sum(delta),0) FROM lw_internal.treasury_ledger),'contributed',(SELECT coalesce(sum(delta),0) FROM lw_internal.treasury_ledger WHERE actor_id=p_member AND delta>0)) ELSE jsonb_build_object('enabled',false) END FROM lw_internal.treasury_control WHERE id),
 'cosmetics',(SELECT CASE WHEN enabled THEN jsonb_build_object('enabled',true,
 'catalog',(SELECT coalesce(jsonb_agg(jsonb_build_object('item_id',c.item_id,'category',c.category,'cost',c.cost,'available',c.enabled) ORDER BY c.category,c.cost),'[]'::jsonb) FROM lw_internal.cosmetic_catalog c WHERE c.enabled OR EXISTS(SELECT 1 FROM lw_internal.cosmetic_inventory i WHERE i.member_id=p_member AND i.item_id=c.item_id)),
 'owned',(SELECT coalesce(jsonb_agg(item_id ORDER BY item_id),'[]'::jsonb) FROM lw_internal.cosmetic_inventory WHERE member_id=p_member),
 'equipped',(SELECT coalesce(jsonb_object_agg(category,item_id),'{}'::jsonb) FROM lw_internal.cosmetic_equipped WHERE member_id=p_member))
 ELSE jsonb_build_object('enabled',false) END FROM lw_internal.cosmetic_control WHERE id),
 'levels',(SELECT coalesce(jsonb_object_agg(building_id,level),'{}'::jsonb) FROM public.lw_estate_levels),
 'costs',(SELECT coalesce(jsonb_agg(jsonb_build_object('building_id',building_id,'target_level',target_level,'cost',cost)),'[]'::jsonb) FROM public.lw_estate_upgrade_cost)
 ) INTO result;
 RETURN result;
END;
$$;
REVOKE ALL ON FUNCTION lw_internal.estate_snapshot(bigint) FROM PUBLIC,anon,authenticated;
-- Trusted server must derive p_member from verified Telegram identity, never request body.
-- No execute grant or public API exposure until integration authorization is tested.
ROLLBACK;
