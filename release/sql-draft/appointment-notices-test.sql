BEGIN;
DO $$
DECLARE a jsonb; b jsonb; cnt integer;
BEGIN
 INSERT INTO public."Members"(id,name,rank,points,is_active,telegram_id) VALUES(99004001,'QA notice officer','RECRUE',10,true,99004001),(99004002,'QA notice secretary','RECRUE',10,true,99004002);
 UPDATE public."Members" SET rank='OFFICER' WHERE id IN (99004001,99004002);
 UPDATE public.mlbb_review_config SET secretary_id=99004002 WHERE id=1;
 UPDATE public.mlbb_review_config SET secretary_id=99004002 WHERE id=1;
 UPDATE public."Members" SET points=600 WHERE id=99004002;
 SELECT count(*) INTO cnt FROM lw_internal.appointment_notice WHERE member_id IN (99004001,99004002);
 IF cnt<>2 THEN RAISE EXCEPTION 'expected two notices, got %',cnt; END IF;
 a:=public.lw_claim_appointment_notice(); b:=public.lw_claim_appointment_notice();
 IF a->>'title'<>'OFFICER' OR b->>'title'<>'WOLF_SECRETARY' OR a->>'name'<>'QA notice officer' OR b->>'name'<>'QA notice secretary' THEN RAISE EXCEPTION 'wrong notice'; END IF;
 IF public.lw_claim_appointment_notice() IS NOT NULL THEN RAISE EXCEPTION 'duplicate claim'; END IF;
 IF NOT public.lw_finish_appointment_notice((a->>'id')::bigint,'sent') OR NOT public.lw_finish_appointment_notice((b->>'id')::bigint,'sent') THEN RAISE EXCEPTION 'finish failed'; END IF;
 IF public.lw_finish_appointment_notice((a->>'id')::bigint,'sent') THEN RAISE EXCEPTION 'duplicate finish'; END IF;
 IF has_function_privilege('anon','public.lw_claim_appointment_notice()','EXECUTE') OR has_function_privilege('authenticated','public.lw_claim_appointment_notice()','EXECUTE') OR has_function_privilege('anon','public.lw_finish_appointment_notice(bigint,text)','EXECUTE') THEN RAISE EXCEPTION 'public access'; END IF;
END $$;
SELECT 'PASS: officer and secretary distinct, duplicate assignment and PTS change silent, claim once, private RPC' result;
ROLLBACK;