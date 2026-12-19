BEGIN;
UPDATE public.lw_fang_reward_policy SET enabled=true,starts_at=now()-interval '1 day',unique_amount=5,joint_amount=10;
INSERT INTO public.mlbb_battles(id,member_id,evidence_sha256,status,created_at) VALUES
 ('71000000-0000-4000-8000-000000000001',3,repeat('a',64),'approved',now()),
 ('71000000-0000-4000-8000-000000000002',3,repeat('b',64),'pending',now()),
 ('71000000-0000-4000-8000-000000000003',1,repeat('c',64),'approved',now()),
 ('71000000-0000-4000-8000-000000000004',3,repeat('d',64),'approved',now()-interval '2 days');
INSERT INTO public.mlbb_compact_report(id,member_id,evidence_sha256,status,created_at) VALUES
 ('71000000-0000-4000-8000-000000000005',3,repeat('a',64),'approved',now());
SET ROLE service_role;
DO $$
DECLARE q jsonb; report uuid:='71000000-0000-4000-8000-000000000001'; duplicate_report uuid:='71000000-0000-4000-8000-000000000005';
BEGIN
 q:=public.lw_fang_queue_server(1);
 IF jsonb_array_length(q->'reports')<>2 OR (q->>'unique_amount')::int<>5 OR q::text LIKE '%'||repeat('a',64)||'%' THEN RAISE EXCEPTION 'queue mismatch'; END IF;
 IF jsonb_array_length(public.lw_fang_queue_server(4)->'reports')<>1 THEN RAISE EXCEPTION 'officer scope mismatch'; END IF;
 BEGIN
  PERFORM public.lw_fang_queue_server(3); RAISE EXCEPTION 'ordinary member queue accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'reward_denied' THEN RAISE; END IF; END;
 IF NOT public.lw_fang_review_server(1,'single',report,'unique') THEN RAISE EXCEPTION 'award failed'; END IF;
 q:=public.lw_fang_queue_server(1);
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(q->'reports') x WHERE x->>'unique_status'<>'awarded' OR x->>'joint_status'<>'pending') THEN RAISE EXCEPTION 'cross category award status mismatch'; END IF;
 IF NOT public.lw_fang_review_server(1,'compact',duplicate_report,'decline_joint') THEN RAISE EXCEPTION 'decline failed'; END IF;
 IF public.lw_fang_review_server(1,'single',report,'decline_joint') THEN RAISE EXCEPTION 'decline replay failed'; END IF;
 IF jsonb_array_length(public.lw_fang_queue_server(1)->'reports')<>0 THEN RAISE EXCEPTION 'resolved reports remain'; END IF;
 BEGIN
  PERFORM public.lw_fang_review_server(1,'single',report,'joint'); RAISE EXCEPTION 'declined reward accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'already_declined' THEN RAISE; END IF; END;
 BEGIN
  PERFORM public.lw_fang_review_server(1,'single',report,'decline_unique'); RAISE EXCEPTION 'awarded reward declined';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'already_awarded' THEN RAISE; END IF; END;
 IF (public.lw_estate_snapshot_server(3)->>'fang_balance')::int<>5 THEN RAISE EXCEPTION 'decline changed balance'; END IF;
 IF has_function_privilege('anon','public.lw_fang_queue_server(bigint)','EXECUTE') OR has_function_privilege('authenticated','public.lw_fang_queue_server(bigint)','EXECUTE') OR has_table_privilege('service_role','lw_internal.fang_review_decline','INSERT') THEN RAISE EXCEPTION 'queue permissions mismatch'; END IF;
END $$;
RESET ROLE;
ROLLBACK;
