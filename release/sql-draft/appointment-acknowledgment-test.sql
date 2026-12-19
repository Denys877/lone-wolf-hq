BEGIN;
DO $$
DECLARE a jsonb; b jsonb; r jsonb; aid bigint; bid bigint; alpha_id bigint; n integer;
BEGIN
 SELECT min(telegram_id) INTO alpha_id FROM public."Members" WHERE rank='ALPHA' AND is_active AND telegram_id IS NOT NULL HAVING count(*)=1;
 IF alpha_id IS NULL THEN
  UPDATE public."Members" SET is_active=false WHERE rank='ALPHA' AND is_active;
  INSERT INTO public."Members"(id,name,rank,points,is_active,telegram_id) VALUES(99005000,'QA alpha','ALPHA',0,true,99005000);
  alpha_id:=99005000;
 END IF;
 INSERT INTO public."Members"(id,name,rank,points,is_active,telegram_id) VALUES(99005001,'QA officer','RECRUE',10,true,99005001),(99005002,'QA secretary','RECRUE',250,true,99005002);
 UPDATE public."Members" SET rank='OFFICER' WHERE id IN (99005001,99005002);
 UPDATE public.mlbb_review_config SET secretary_id=99005002 WHERE id=1;
 a:=public.lw_claim_appointment_delivery(); b:=public.lw_claim_appointment_delivery();
 aid:=(a->>'id')::bigint; bid:=(b->>'id')::bigint;
 IF a->>'title'<>'OFFICER' OR b->>'title'<>'WOLF_SECRETARY' THEN RAISE EXCEPTION 'wrong title'; END IF;
 IF public.lw_ack_appointment(aid,99005001,101)<>'pending' THEN RAISE EXCEPTION 'race'; END IF;
 IF NOT public.lw_finish_appointment_delivery(aid,'sent',101) OR NOT public.lw_finish_appointment_delivery(bid,'sent',102) THEN RAISE EXCEPTION 'finish'; END IF;
 IF public.lw_finish_appointment_delivery(aid,'sent',101) THEN RAISE EXCEPTION 'duplicate delivery'; END IF;
 IF public.lw_ack_appointment(aid,99005002,101)<>'denied' OR public.lw_ack_appointment(aid,99005001,102)<>'denied' THEN RAISE EXCEPTION 'wrong recipient or message'; END IF;
 IF public.lw_ack_appointment(aid,99005001,101)<>'acknowledged' OR public.lw_ack_appointment(aid,99005001,101)<>'already' OR public.lw_ack_appointment(bid,99005002,102)<>'acknowledged' THEN RAISE EXCEPTION 'ack'; END IF;
 UPDATE public."Members" SET points=600 WHERE id=99005002;
 IF NOT EXISTS(SELECT 1 FROM public."Members" WHERE id=99005002 AND rank='OFFICER' AND points=600) THEN RAISE EXCEPTION 'rank changed'; END IF;
 FOR n IN 1..4 LOOP
  r:=public.lw_claim_appointment_alpha_report();
  IF r IS NULL OR (r->>'telegram_id')::bigint<>alpha_id OR r->>'kind'<>(CASE WHEN n<=2 THEN 'sent' ELSE 'acknowledged' END) THEN RAISE EXCEPTION 'wrong alpha report'; END IF;
  IF NOT public.lw_finish_appointment_alpha_report((r->>'id')::bigint,'sent') OR public.lw_finish_appointment_alpha_report((r->>'id')::bigint,'sent') THEN RAISE EXCEPTION 'report finish'; END IF;
 END LOOP;
 IF public.lw_claim_appointment_alpha_report() IS NOT NULL OR public.lw_claim_appointment_delivery() IS NOT NULL THEN RAISE EXCEPTION 'duplicate queue'; END IF;
 IF has_function_privilege('anon','public.lw_ack_appointment(bigint,bigint,bigint)','EXECUTE') OR has_function_privilege('authenticated','public.lw_claim_appointment_alpha_report()','EXECUTE') THEN RAISE EXCEPTION 'public access'; END IF;
END $$;
SELECT 'PASS: both roles, two reports each, actor and message binding, duplicate rejection, PTS preservation' result;
ROLLBACK;