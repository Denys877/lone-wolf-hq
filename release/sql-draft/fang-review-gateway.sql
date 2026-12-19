-- Staging only. No public client access and no arbitrary award amounts.
BEGIN;
CREATE FUNCTION lw_internal.confirm_review_fangs_trusted(p_actor bigint,p_source text,p_report uuid,p_kind text)
RETURNS boolean LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$
 SELECT lw_internal.confirm_review_fangs(p_actor,p_source,p_report,p_kind);
$$;
REVOKE ALL ON FUNCTION lw_internal.confirm_review_fangs_trusted(bigint,text,uuid,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION lw_internal.confirm_review_fangs_trusted(bigint,text,uuid,text) TO service_role;
CREATE FUNCTION public.lw_fang_review_server(p_actor bigint,p_source text,p_report uuid,p_kind text)
RETURNS boolean LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$
 SELECT lw_internal.confirm_review_fangs_trusted(p_actor,p_source,p_report,p_kind);
$$;
REVOKE ALL ON FUNCTION public.lw_fang_review_server(bigint,text,uuid,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.lw_fang_review_server(bigint,text,uuid,text) TO service_role;
ROLLBACK;
