-- Read-only gateway for trusted server, never browser credentials.
BEGIN;
GRANT USAGE ON SCHEMA lw_internal TO service_role;
GRANT SELECT ON public.lw_estate_upgrade_cost TO service_role;
GRANT SELECT ON public."Members" TO service_role;
GRANT EXECUTE ON FUNCTION lw_internal.estate_snapshot(bigint) TO service_role;
CREATE FUNCTION public.lw_estate_snapshot_server(p_member bigint)
RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$
 SELECT lw_internal.estate_snapshot(p_member);
$$;
REVOKE ALL ON FUNCTION public.lw_estate_snapshot_server(bigint) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.lw_estate_snapshot_server(bigint) TO service_role;
-- Only a trusted edge handler may derive p_member from verified Telegram identity.
-- No award or upgrade execution grants.
ROLLBACK;
