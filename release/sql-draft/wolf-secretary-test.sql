BEGIN;
DO $$
DECLARE r uuid; a boolean; n integer;
BEGIN
 INSERT INTO public."Members"(id,name,rank,points,is_active,telegram_id) VALUES(99002001,'QA officer','OFFICER',15,true,99002001),(99002002,'QA secretary','OFFICER',250,true,99002002),(99002003,'QA recruit','RECRUE',10,true,99002003);
 UPDATE public.mlbb_review_config SET officer_id=99002001,secretary_id=99002002 WHERE id=1;
 UPDATE public.lw_fang_reward_policy SET enabled=true,starts_at=now()-interval '1 minute',unique_amount=5,joint_amount=10 WHERE id;
 INSERT INTO public.mlbb_compact_report(member_id,evidence_sha256,wins,mvp,status) VALUES(99002003,repeat('7',64),3,0,'approved') RETURNING id INTO r;
 IF NOT EXISTS(SELECT 1 FROM jsonb_array_elements(public.lw_fang_queue_server(99002001)->'reports') j WHERE j->>'report'=r::text) OR NOT EXISTS(SELECT 1 FROM jsonb_array_elements(public.lw_fang_queue_server(99002002)->'reports') j WHERE j->>'report'=r::text) THEN RAISE EXCEPTION 'delegate_queue_failed'; END IF;
 IF NOT public.lw_fang_review_server(99002002,'compact',r,'unique') THEN RAISE EXCEPTION 'secretary_award_failed'; END IF;
 IF public.lw_fang_review_server(99002001,'compact',r,'unique') THEN RAISE EXCEPTION 'duplicate_award'; END IF;
 IF (SELECT sum(delta) FROM public.lw_fang_ledger WHERE member_id=99002003)<>5 THEN RAISE EXCEPTION 'wrong_balance'; END IF;
 a:=false; BEGIN PERFORM public.lw_fang_review_server(99002003,'compact',r,'joint'); EXCEPTION WHEN OTHERS THEN IF SQLERRM='reward_denied' THEN a:=true; ELSE RAISE; END IF; END; IF NOT a THEN RAISE EXCEPTION 'ordinary_member_allowed'; END IF;
 -- Permanent appointment is independent of PTS and season rollover.
 FOREACH n IN ARRAY ARRAY[600,1000,100,0,250] LOOP
  UPDATE public."Members" SET points=n WHERE id=99002002;
  IF NOT EXISTS(SELECT 1 FROM public."Members" WHERE id=99002002 AND rank='OFFICER' AND points=n) OR NOT EXISTS(SELECT 1 FROM public.mlbb_review_config WHERE id=1 AND secretary_id=99002002) THEN RAISE EXCEPTION 'secretary_rank_lost'; END IF;
 END LOOP;
 UPDATE public."Members" SET points=600 WHERE id=99002003;
 IF NOT EXISTS(SELECT 1 FROM public."Members" WHERE id=99002003 AND rank='ELITA') THEN RAISE EXCEPTION 'normal_promotion_broken'; END IF;
 -- Same UPDATE expression as production lw_season_reset; staging lacks the full RPC.
 UPDATE public."Members" SET points=0,rank=CASE WHEN rank IN ('ALPHA','OFFICER') THEN rank ELSE 'RECRUE' END WHERE id IN (99002001,99002002,99002003);
 IF NOT EXISTS(SELECT 1 FROM public."Members" WHERE id=99002002 AND rank='OFFICER' AND points=0) OR NOT EXISTS(SELECT 1 FROM public.mlbb_review_config WHERE id=1 AND secretary_id=99002002) OR NOT EXISTS(SELECT 1 FROM public."Members" WHERE id=99002003 AND rank='RECRUE') THEN RAISE EXCEPTION 'season_reset_failed'; END IF;
 UPDATE public."Members" SET rank='VÉTÉRAN' WHERE id=99002002;
 IF EXISTS(SELECT 1 FROM public.mlbb_review_config WHERE secretary_id IS NOT NULL) THEN RAISE EXCEPTION 'revocation_failed'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.mlbb_review_config WHERE officer_id=99002001) THEN RAISE EXCEPTION 'officer_lost'; END IF;
END $$;
SELECT 'PASS: both delegates, secretary award, duplicate rejection, ordinary member denied, automatic revocation, original officer retained' result;
ROLLBACK;