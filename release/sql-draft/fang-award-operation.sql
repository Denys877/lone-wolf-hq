-- DRAFT: requires fang-ledger schema and trusted review integration.
-- Not a public RPC. No production execution.
BEGIN;
CREATE SCHEMA IF NOT EXISTS lw_internal;
REVOKE ALL ON SCHEMA lw_internal FROM PUBLIC, anon, authenticated;
CREATE FUNCTION lw_internal.award_fangs(p_member bigint,p_event text,p_amount integer,p_reason text)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE inserted_id bigint;
BEGIN
 IF p_amount IS NULL OR p_amount<=0 OR p_event IS NULL OR length(p_event) NOT BETWEEN 1 AND 200 THEN
  RAISE EXCEPTION 'invalid_award';
 END IF;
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
ROLLBACK;
