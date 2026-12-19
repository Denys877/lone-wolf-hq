BEGIN;
INSERT INTO public.mlbb_battles VALUES
 ('00000000-0000-4000-8000-000000000001',3,repeat('a',64),'approved',now()),
 ('00000000-0000-4000-8000-000000000002',3,repeat('b',64),'pending',now()),
 ('00000000-0000-4000-8000-000000000003',3,repeat('c',64),'approved',now()-interval '2 days'),
 ('00000000-0000-4000-8000-000000000004',1,repeat('d',64),'approved',now());
INSERT INTO public.mlbb_compact_report VALUES ('00000000-0000-4000-8000-000000000005',3,repeat('a',64),'approved',now());
DO $$ BEGIN
 BEGIN
  PERFORM lw_internal.confirm_review_fangs(1,'single','00000000-0000-4000-8000-000000000001','unique');
  RAISE EXCEPTION 'disabled rewards accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'rewards_disabled' THEN RAISE; END IF; END;
 UPDATE public.lw_fang_reward_policy SET enabled=true,starts_at=now()-interval '1 day',unique_amount=5,joint_amount=10 WHERE id;
 BEGIN
  PERFORM lw_internal.confirm_review_fangs(3,'single','00000000-0000-4000-8000-000000000001','unique');
  RAISE EXCEPTION 'unauthorized reward';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'reward_denied' THEN RAISE; END IF; END;
 BEGIN
  PERFORM lw_internal.confirm_review_fangs(1,'single','00000000-0000-4000-8000-000000000004','unique');
  RAISE EXCEPTION 'self reward accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'reward_denied' THEN RAISE; END IF; END;
 FOR i IN 2..3 LOOP
  BEGIN
   PERFORM lw_internal.confirm_review_fangs(1,'single',('00000000-0000-4000-8000-00000000000'||i)::uuid,'unique');
   RAISE EXCEPTION 'ineligible reward accepted';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'ineligible_report' THEN RAISE; END IF; END;
 END LOOP;
 IF NOT lw_internal.confirm_review_fangs(1,'single','00000000-0000-4000-8000-000000000001','unique') THEN RAISE EXCEPTION 'first reward failed'; END IF;
 IF lw_internal.confirm_review_fangs(1,'compact','00000000-0000-4000-8000-000000000005','unique') THEN RAISE EXCEPTION 'cross-category duplicate rewarded'; END IF;
 IF NOT lw_internal.confirm_review_fangs(1,'compact','00000000-0000-4000-8000-000000000005','joint') THEN RAISE EXCEPTION 'joint reward failed'; END IF;
 IF lw_internal.confirm_review_fangs(1,'single','00000000-0000-4000-8000-000000000001','joint') THEN RAISE EXCEPTION 'joint duplicate rewarded'; END IF;
 IF (SELECT sum(delta) FROM public.lw_fang_ledger WHERE member_id=3)<>15 OR (SELECT count(*) FROM public.lw_fang_review_claim)<>2 THEN RAISE EXCEPTION 'reward audit mismatch'; END IF;
 -- A designated officer may review the Alpha, but cannot reward himself.
 INSERT INTO public.mlbb_compact_report VALUES ('00000000-0000-4000-8000-000000000006',1,repeat('e',64),'approved',now());
 BEGIN
  PERFORM lw_internal.confirm_review_fangs(4,'compact','00000000-0000-4000-8000-000000000006','unique');
  RAISE EXCEPTION 'undesignated officer allowed';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'reward_denied' THEN RAISE; END IF; END;
 UPDATE public.mlbb_review_config SET officer_id=4 WHERE id=1;
 INSERT INTO public.fortress_blocks VALUES(4,now()+interval '1 hour');
 BEGIN
  PERFORM lw_internal.confirm_review_fangs(4,'compact','00000000-0000-4000-8000-000000000006','unique');
  RAISE EXCEPTION 'blocked officer allowed';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'reward_denied' THEN RAISE; END IF; END;
 DELETE FROM public.fortress_blocks WHERE member_id=4;
 UPDATE public.fortress_state SET locked=true WHERE id=1;
 BEGIN
  PERFORM lw_internal.confirm_review_fangs(4,'compact','00000000-0000-4000-8000-000000000006','unique');
  RAISE EXCEPTION 'locked fortress allowed';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'locked' THEN RAISE; END IF; END;
 UPDATE public.fortress_state SET locked=false WHERE id=1;
 IF NOT lw_internal.confirm_review_fangs(4,'compact','00000000-0000-4000-8000-000000000006','unique') THEN RAISE EXCEPTION 'designated officer denied'; END IF;
 IF (SELECT sum(delta) FROM public.lw_fang_ledger WHERE member_id=1)<>5 THEN RAISE EXCEPTION 'officer reward mismatch'; END IF;
 IF has_function_privilege('service_role','lw_internal.confirm_review_fangs(bigint,text,uuid,text)','EXECUTE') OR has_function_privilege('anon','lw_internal.confirm_review_fangs(bigint,text,uuid,text)','EXECUTE') THEN RAISE EXCEPTION 'reward exposed'; END IF;
END $$;
ROLLBACK;
