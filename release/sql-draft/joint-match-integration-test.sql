BEGIN;
DO $$
DECLARE i integer; op uuid; ticket uuid; path text; m uuid; flag boolean; replay uuid; q jsonb; blocked boolean;
BEGIN
 INSERT INTO public."Members"(id,name,rank,points,is_active,telegram_id) VALUES (99001901,'QA joint member','RECRUE',1234,true,99001901),(99001902,'QA joint alpha','ALPHA',0,true,99001902);
 UPDATE public.lw_fang_reward_policy SET enabled=true,starts_at=now()-interval '1 minute',unique_amount=5,joint_amount=10 WHERE id;
 FOR i IN 1..4 LOOP
  flag:=CASE i WHEN 1 THEN true WHEN 2 THEN false ELSE NULL END;
  op:=gen_random_uuid();ticket:=gen_random_uuid();path:='99001901/'||op::text;
  INSERT INTO public.mlbb_upload_reservations(id,member_id,bytes) VALUES(ticket,99001901,100);
  INSERT INTO private.mlbb_upload_operations(id,member_id,reservation_id,object_path,state) VALUES(op,99001901,ticket,path,'STORED');
  -- Simulated storage metadata, only within this rolled-back staging transaction.
  INSERT INTO storage.objects(bucket_id,name,metadata) VALUES('mlbb-evidence',path,'{"size":100}'::jsonb);
  IF i=4 THEN
   m:=public.mlbb_finalize_upload(99001901,op,(99001900+i)::text,'QA',1,2,3,true,false,lpad(i::text,64,'a'));
  ELSE
   m:=public.mlbb_finalize_upload_joint(99001901,op,(99001900+i)::text,'QA',1,2,3,true,false,lpad(i::text,64,'a'),flag);
   replay:=public.mlbb_finalize_upload_joint(99001901,op,(99001900+i)::text,'QA',1,2,3,true,false,lpad(i::text,64,'a'),flag);
   IF replay<>m THEN RAISE EXCEPTION 'replay_changed'; END IF;
   blocked:=false;
   BEGIN
    PERFORM public.mlbb_finalize_upload_joint(99001901,op,(99001900+i)::text,'QA',1,2,3,true,false,lpad(i::text,64,'a'),CASE WHEN flag=true THEN false ELSE true END);
   EXCEPTION WHEN OTHERS THEN IF SQLERRM='declaration_conflict' THEN blocked:=true; ELSE RAISE; END IF; END;
   IF NOT blocked THEN RAISE EXCEPTION 'conflicting_replay_accepted'; END IF;
  END IF;
  IF NOT EXISTS(SELECT 1 FROM public.mlbb_battles WHERE id=m AND member_id=99001901 AND joint_match_declared IS NOT DISTINCT FROM flag AND status='pending')
  OR EXISTS(SELECT 1 FROM public.mlbb_upload_reservations WHERE id=ticket)
  OR NOT EXISTS(SELECT 1 FROM private.mlbb_upload_operations WHERE id=op AND state='COMPLETED' AND match_id=m)
  THEN RAISE EXCEPTION 'finalization_failed'; END IF;
  UPDATE public.mlbb_battles SET status='approved',reviewed_at=now(),reviewer_id=99001902 WHERE id=m;
 END LOOP;
 INSERT INTO public.mlbb_compact_report(member_id,evidence_sha256,wins,mvp,joint_match_declared,status) VALUES
 (99001901,repeat('b',64),3,0,true,'approved'),(99001901,repeat('c',64),2,0,false,'approved'),(99001901,repeat('d',64),5,0,NULL,'approved');
 q:=public.lw_fang_queue_server(99001902);
 IF (SELECT count(*) FROM jsonb_array_elements(q->'reports') r WHERE r->>'member_name'='QA joint member')<>7
 OR (SELECT count(*) FROM jsonb_array_elements(q->'reports') r WHERE r->>'member_name'='QA joint member' AND r->'joint_match_declared'='true'::jsonb)<>2
 OR (SELECT count(*) FROM jsonb_array_elements(q->'reports') r WHERE r->>'member_name'='QA joint member' AND r->'joint_match_declared'='false'::jsonb)<>2
 OR (SELECT count(*) FROM jsonb_array_elements(q->'reports') r WHERE r->>'member_name'='QA joint member' AND r->'joint_match_declared'='null'::jsonb)<>3
 OR EXISTS(SELECT 1 FROM public.lw_fang_ledger WHERE member_id=99001901)
 OR (SELECT points FROM public."Members" WHERE id=99001901)<>1234
 THEN RAISE EXCEPTION 'queue_or_reward_failed'; END IF;
 blocked:=false;
 BEGIN PERFORM public.lw_fang_queue_server(99001901); EXCEPTION WHEN OTHERS THEN IF SQLERRM='reward_denied' THEN blocked:=true; ELSE RAISE; END IF; END;
 IF NOT blocked THEN RAISE EXCEPTION 'member_queue_allowed'; END IF;
END $$;
SELECT 'PASS: four single finalizations, three compact declarations, seven queue entries, replay conflict, no automatic reward, PTS unchanged' AS result;
ROLLBACK;