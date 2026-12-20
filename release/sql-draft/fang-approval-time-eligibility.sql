-- Preserve the launch cutoff, but accept reports pending at launch and approved afterward.
-- Existing claims, balances, permissions and event keys are unchanged.
DO $patch$
DECLARE d text; n text;
BEGIN
 d:=pg_get_functiondef('lw_internal.confirm_review_fangs(bigint,text,uuid,text)'::regprocedure);
 n:=replace(d,'SELECT member_id,evidence_sha256,status,created_at INTO recipient,evidence,report_status,submitted_at FROM public.mlbb_battles','SELECT member_id,evidence_sha256,status,greatest(created_at,reviewed_at) INTO recipient,evidence,report_status,submitted_at FROM public.mlbb_battles');
 IF n=d THEN RAISE EXCEPTION 'single review patch mismatch'; END IF;
 d:=n;
 n:=replace(d,'SELECT member_id,evidence_sha256,status,created_at INTO recipient,evidence,report_status,submitted_at FROM public.mlbb_compact_report WHERE id=p_report FOR SHARE','SELECT r.member_id,r.evidence_sha256,r.status,greatest(r.created_at,(SELECT min(h.created_at) FROM public.points_history h WHERE h.member_id=r.member_id AND h.reason=''MLBB 5 matches: ''||r.id::text AND h.points=r.manual_points AND h.created_at>=r.created_at),(SELECT b.reviewed_at FROM public.mlbb_history_batch b WHERE b.id=r.legacy_batch_id AND b.member_id=r.member_id AND b.evidence_sha256=r.evidence_sha256 AND b.reviewed_at>=r.created_at)) INTO recipient,evidence,report_status,submitted_at FROM public.mlbb_compact_report r WHERE r.id=p_report FOR SHARE OF r');
 IF n=d THEN RAISE EXCEPTION 'compact review patch mismatch'; END IF;
 EXECUTE n;
 d:=pg_get_functiondef('public.lw_fang_queue_server(bigint)'::regprocedure);
 n:=replace(d,'FROM public.mlbb_battles WHERE status=''approved'' AND created_at>=start_time','FROM public.mlbb_battles WHERE status=''approved'' AND greatest(created_at,reviewed_at)>=start_time');
 IF n=d THEN RAISE EXCEPTION 'single queue patch mismatch'; END IF;
 d:=n;
 n:=replace(d,'FROM public.mlbb_compact_report WHERE status=''approved'' AND created_at>=start_time','FROM public.mlbb_compact_report r WHERE status=''approved'' AND greatest(r.created_at,(SELECT min(h.created_at) FROM public.points_history h WHERE h.member_id=r.member_id AND h.reason=''MLBB 5 matches: ''||r.id::text AND h.points=r.manual_points AND h.created_at>=r.created_at),(SELECT b.reviewed_at FROM public.mlbb_history_batch b WHERE b.id=r.legacy_batch_id AND b.member_id=r.member_id AND b.evidence_sha256=r.evidence_sha256 AND b.reviewed_at>=r.created_at))>=start_time');
 IF n=d THEN RAISE EXCEPTION 'compact queue patch mismatch'; END IF;
 EXECUTE n;
END
$patch$;