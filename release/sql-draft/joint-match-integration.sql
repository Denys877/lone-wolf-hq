BEGIN;
SET LOCAL lock_timeout='3s';
ALTER TABLE public.mlbb_battles ADD COLUMN joint_match_declared boolean;
ALTER TABLE public.mlbb_compact_report ADD COLUMN joint_match_declared boolean;
-- Keep original finalize RPC for older clients. The new trusted RPC uses the same
-- guardian -> operation lock order and calls original finalization atomically.
CREATE FUNCTION public.mlbb_finalize_upload_joint(p_member bigint,p_operation uuid,p_battle_id text,p_hero text,p_kills integer,p_deaths integer,p_assists integer,p_win boolean,p_mvp boolean,p_hash text,p_joint boolean)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE o private.mlbb_upload_operations%ROWTYPE; m uuid; prior boolean;
BEGIN
 PERFORM 1 FROM public.mlbb_guardian_state WHERE id=1 FOR UPDATE;
 SELECT * INTO o FROM private.mlbb_upload_operations WHERE id=p_operation AND member_id=p_member FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'invalid_operation'; END IF;
 IF o.state='COMPLETED' THEN
  SELECT joint_match_declared INTO prior FROM public.mlbb_battles WHERE id=o.match_id AND member_id=p_member;
  IF NOT FOUND THEN RAISE EXCEPTION 'invalid_operation'; END IF;
  IF p_joint IS NOT NULL AND prior IS DISTINCT FROM p_joint THEN RAISE EXCEPTION 'declaration_conflict'; END IF;
  RETURN o.match_id;
 END IF;
 m:=public.mlbb_finalize_upload(p_member,p_operation,p_battle_id,p_hero,p_kills,p_deaths,p_assists,p_win,p_mvp,p_hash);
 UPDATE public.mlbb_battles SET joint_match_declared=p_joint WHERE id=m AND member_id=p_member;
 IF NOT FOUND THEN RAISE EXCEPTION 'declaration_failed'; END IF;
 RETURN m;
END $$;
REVOKE ALL ON FUNCTION public.mlbb_finalize_upload_joint(bigint,uuid,text,text,integer,integer,integer,boolean,boolean,text,boolean) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.mlbb_finalize_upload_joint(bigint,uuid,text,text,integer,integer,integer,boolean,boolean,text,boolean) TO service_role;
GRANT SELECT(joint_match_declared) ON public.mlbb_battles,public.mlbb_compact_report TO service_role;
CREATE OR REPLACE FUNCTION public.lw_fang_queue_server(p_actor bigint)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE actor_rank text; designated bigint; start_time timestamptz; unique_price integer; joint_price integer; result jsonb;
BEGIN
 SELECT rank INTO actor_rank FROM public."Members" WHERE id=p_actor AND is_active AND telegram_id IS NOT NULL;
 IF NOT FOUND OR actor_rank NOT IN ('ALPHA','OFFICER') THEN RAISE EXCEPTION 'reward_denied'; END IF;
 IF (SELECT locked FROM public.fortress_state WHERE id=1) IS DISTINCT FROM false THEN RAISE EXCEPTION 'locked'; END IF;
 IF actor_rank='OFFICER' AND EXISTS(SELECT 1 FROM public.fortress_blocks WHERE member_id=p_actor AND until_at>now()) THEN RAISE EXCEPTION 'reward_denied'; END IF;
 SELECT starts_at,unique_amount,joint_amount INTO start_time,unique_price,joint_price FROM public.lw_fang_reward_policy WHERE id AND enabled;
 IF NOT FOUND THEN RAISE EXCEPTION 'rewards_disabled'; END IF;
 SELECT officer_id INTO designated FROM public.mlbb_review_config WHERE id=1;
 WITH reports AS (
 SELECT 'single'::text AS source,id,member_id,evidence_sha256,created_at,joint_match_declared FROM public.mlbb_battles WHERE status='approved' AND created_at>=start_time
 UNION ALL
 SELECT 'compact'::text,id,member_id,evidence_sha256,created_at,joint_match_declared FROM public.mlbb_compact_report WHERE status='approved' AND created_at>=start_time
 ), eligible AS (
 SELECT r.*,m.name AS member_name,'review:'||r.member_id||':'||r.evidence_sha256||':' AS prefix
 FROM reports r JOIN public."Members" m ON m.id=r.member_id AND m.is_active
 WHERE r.member_id<>p_actor AND r.evidence_sha256 ~ '^[0-9a-f]{64}$'
 AND (actor_rank='ALPHA' OR (r.source='compact' AND designated=p_actor) OR (r.source='single' AND m.rank IN ('ALPHA','ELITA','VÉTÉRAN','RECRUE') AND (m.rank<>'ALPHA' OR designated=p_actor)))
 ), decisions AS (
 SELECT e.source,e.id AS report,e.member_name,e.created_at,e.joint_match_declared,
 CASE WHEN u.event_key IS NOT NULL THEN 'awarded' WHEN du.event_key IS NOT NULL THEN 'declined' ELSE 'pending' END AS unique_status,
 CASE WHEN j.event_key IS NOT NULL THEN 'awarded' WHEN dj.event_key IS NOT NULL THEN 'declined' ELSE 'pending' END AS joint_status
 FROM eligible e
 LEFT JOIN public.lw_fang_review_claim u ON u.event_key=e.prefix||'unique'
 LEFT JOIN public.lw_fang_review_claim j ON j.event_key=e.prefix||'joint'
 LEFT JOIN lw_internal.fang_review_decline du ON du.event_key=e.prefix||'unique'
 LEFT JOIN lw_internal.fang_review_decline dj ON dj.event_key=e.prefix||'joint'
 ), page AS (
 SELECT * FROM decisions WHERE unique_status='pending' OR joint_status='pending' ORDER BY created_at,source,report LIMIT 51
 ), first_page AS (
 SELECT * FROM page ORDER BY created_at,source,report LIMIT 50
 )
 SELECT jsonb_build_object('unique_amount',unique_price,'joint_amount',joint_price,'has_more',(SELECT count(*)>50 FROM page),'reports',COALESCE((SELECT jsonb_agg(to_jsonb(f) ORDER BY f.created_at,f.source,f.report) FROM first_page f),'[]'::jsonb)) INTO result;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.lw_fang_queue_server(bigint) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.lw_fang_queue_server(bigint) TO service_role;

DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM public.mlbb_battles WHERE joint_match_declared IS NOT NULL)
 OR EXISTS(SELECT 1 FROM public.mlbb_compact_report WHERE joint_match_declared IS NOT NULL)
 OR has_column_privilege('anon','public.mlbb_battles','joint_match_declared','UPDATE')
 OR has_column_privilege('authenticated','public.mlbb_battles','joint_match_declared','UPDATE')
 OR has_column_privilege('anon','public.mlbb_compact_report','joint_match_declared','UPDATE')
 OR has_column_privilege('authenticated','public.mlbb_compact_report','joint_match_declared','UPDATE')
 OR has_function_privilege('anon','public.mlbb_finalize_upload_joint(bigint,uuid,text,text,integer,integer,integer,boolean,boolean,text,boolean)','EXECUTE')
 OR has_function_privilege('authenticated','public.mlbb_finalize_upload_joint(bigint,uuid,text,text,integer,integer,integer,boolean,boolean,text,boolean)','EXECUTE')
 THEN RAISE EXCEPTION 'declaration_access_audit_failed'; END IF;
END $$;
COMMIT;
