-- End-to-end economy scenario using real RPCs, no synthetic wallet credit.
BEGIN;
UPDATE public.lw_fang_reward_policy SET enabled=true,starts_at=now()-interval '1 day',unique_amount=5,joint_amount=10;
UPDATE lw_internal.treasury_control SET enabled=true;
UPDATE lw_internal.cosmetic_control SET enabled=true;
UPDATE public."Members" SET points=1234 WHERE id=3;
INSERT INTO public.mlbb_battles(id,member_id,evidence_sha256,status,created_at)
 SELECT ('72000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,3,lpad(i::text,64,'a'),'approved',now()
 FROM generate_series(1,10) i;
INSERT INTO public.mlbb_compact_report(id,member_id,evidence_sha256,status,created_at)
 VALUES('72000000-0000-4000-8000-000000000011',3,lpad('1',64,'a'),'approved',now());
SET ROLE service_role;
DO $$
DECLARE i integer; report uuid; snapshot jsonb; q jsonb;
BEGIN
 q:=public.lw_fang_queue_server(1);
 IF jsonb_array_length(q->'reports')<>11 THEN RAISE EXCEPTION 'initial queue mismatch'; END IF;
 FOR i IN 1..10 LOOP
  report:=('72000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid;
  IF NOT public.lw_fang_review_server(1,'single',report,'unique') THEN RAISE EXCEPTION 'unique award failed'; END IF;
  IF NOT public.lw_fang_review_server(1,'single',report,'joint') THEN RAISE EXCEPTION 'joint award failed'; END IF;
 END LOOP;
 IF public.lw_fang_review_server(1,'compact','72000000-0000-4000-8000-000000000011','unique') THEN RAISE EXCEPTION 'duplicate award'; END IF;
 IF jsonb_array_length(public.lw_fang_queue_server(1)->'reports')<>0 THEN RAISE EXCEPTION 'queue not resolved'; END IF;
 IF (public.lw_estate_snapshot_server(3)->>'fang_balance')::int<>150 THEN RAISE EXCEPTION 'reward balance mismatch'; END IF;
 IF NOT public.lw_cosmetic_buy_server(3,'frame-bronze',25,'72000000-0000-4000-8000-000000000021') THEN RAISE EXCEPTION 'purchase failed'; END IF;
 IF public.lw_cosmetic_buy_server(3,'frame-bronze',25,'72000000-0000-4000-8000-000000000021') THEN RAISE EXCEPTION 'purchase replay'; END IF;
 PERFORM public.lw_cosmetic_equip_server(3,'frame','frame-bronze');
 IF NOT public.lw_treasury_contribute_server(3,125,'72000000-0000-4000-8000-000000000022') THEN RAISE EXCEPTION 'donation failed'; END IF;
 IF public.lw_treasury_contribute_server(3,125,'72000000-0000-4000-8000-000000000022') THEN RAISE EXCEPTION 'donation replay'; END IF;
 IF public.lw_treasury_upgrade_server(1,'alpha-throne',1,30,'72000000-0000-4000-8000-000000000023')<>2 THEN RAISE EXCEPTION 'upgrade II failed'; END IF;
 IF public.lw_treasury_upgrade_server(1,'alpha-throne',2,75,'72000000-0000-4000-8000-000000000024')<>3 THEN RAISE EXCEPTION 'upgrade III failed'; END IF;
 IF public.lw_treasury_upgrade_server(1,'alpha-throne',1,30,'72000000-0000-4000-8000-000000000023')<>2 THEN RAISE EXCEPTION 'upgrade replay failed'; END IF;
 snapshot:=public.lw_estate_snapshot_server(3);
 IF (snapshot->>'fang_balance')::int<>0 OR (snapshot->'treasury'->>'balance')::int<>20 OR (snapshot->'treasury'->>'contributed')::int<>125 OR (snapshot->'levels'->>'alpha-throne')::int<>3 OR snapshot->'cosmetics'->'equipped'->>'frame' IS DISTINCT FROM 'frame-bronze' THEN RAISE EXCEPTION 'final snapshot mismatch: %',snapshot; END IF;
 IF (SELECT points FROM public."Members" WHERE id=3)<>1234 THEN RAISE EXCEPTION 'PTS modified'; END IF;
END $$;
RESET ROLE;
DO $$ BEGIN
 IF (SELECT count(*) FROM public.lw_fang_ledger)<>22 OR (SELECT count(*) FROM lw_internal.treasury_ledger)<>3 OR (SELECT count(*) FROM public.lw_fang_review_claim)<>20 OR (SELECT count(*) FROM lw_internal.cosmetic_inventory)<>1 THEN RAISE EXCEPTION 'unexpected side effects'; END IF;
 IF (SELECT count(*) FROM public.mlbb_battles WHERE status='approved')<>10 OR (SELECT count(*) FROM public.mlbb_compact_report WHERE status='approved')<>1 THEN RAISE EXCEPTION 'existing report status changed'; END IF;
END $$;
ROLLBACK;
