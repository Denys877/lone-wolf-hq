BEGIN;
DO $$
DECLARE r uuid; self_report uuid; ordinary_report uuid; denied boolean;
BEGIN
 INSERT INTO public."Members"(id,name,rank,points,is_active,telegram_id) VALUES(99003001,'QA officer','OFFICER',15,true,99003001),(99003002,'QA secretary','OFFICER',250,true,99003002),(99003003,'QA recruit','RECRUE',10,true,99003003);
 UPDATE public.mlbb_review_config SET officer_id=99003001,secretary_id=99003002 WHERE id=1;
 UPDATE public.lw_fang_reward_policy SET enabled=true,starts_at=now()-interval '1 minute',unique_amount=5,joint_amount=10 WHERE id;
 INSERT INTO public.mlbb_battles(member_id,battle_id,hero,kills,deaths,assists,win,mvp,evidence_sha256) VALUES(99003001,'990030010000001','QA',1,1,1,true,false,repeat('a',64)) RETURNING id INTO r;
 PERFORM public.mlbb_review_match(99003002,r,'approved');
 IF (SELECT points FROM public."Members" WHERE id=99003001)<>25 THEN RAISE EXCEPTION 'wrong PTS'; END IF;
 IF NOT EXISTS(SELECT 1 FROM jsonb_array_elements(public.lw_fang_queue_server(99003002)->'reports') j WHERE j->>'report'=r::text) THEN RAISE EXCEPTION 'queue missing'; END IF;
 IF NOT public.lw_fang_review_server(99003002,'single',r,'unique') OR public.lw_fang_review_server(99003002,'single',r,'unique') THEN RAISE EXCEPTION 'reward replay'; END IF;
 INSERT INTO public.mlbb_battles(member_id,battle_id,hero,kills,deaths,assists,win,mvp,evidence_sha256) VALUES(99003002,'990030020000001','QA',1,1,1,true,false,repeat('b',64)) RETURNING id INTO self_report;
 denied:=false; BEGIN PERFORM public.mlbb_review_match(99003002,self_report,'approved'); EXCEPTION WHEN OTHERS THEN IF SQLERRM='invalid match' THEN denied:=true; ELSE RAISE; END IF; END; IF NOT denied THEN RAISE EXCEPTION 'self review allowed'; END IF;
 denied:=false; BEGIN PERFORM public.mlbb_review_match(99003001,self_report,'approved'); EXCEPTION WHEN OTHERS THEN IF SQLERRM='forbidden' THEN denied:=true; ELSE RAISE; END IF; END; IF NOT denied THEN RAISE EXCEPTION 'officer permission broadened'; END IF;
 INSERT INTO public.mlbb_battles(member_id,battle_id,hero,kills,deaths,assists,win,mvp,evidence_sha256) VALUES(99003003,'990030030000001','QA',1,1,1,true,false,repeat('c',64)) RETURNING id INTO ordinary_report;
 PERFORM public.mlbb_review_match(99003002,ordinary_report,'approved');
 IF (SELECT points FROM public."Members" WHERE id=99003003)<>20 THEN RAISE EXCEPTION 'ordinary review failed'; END IF;
END $$;
SELECT 'PASS: secretary approves officer and recruit, queue, unique reward once, self denied, original officer unchanged' result;
ROLLBACK;