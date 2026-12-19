BEGIN;
UPDATE lw_internal.treasury_control SET enabled=true;
UPDATE lw_internal.cosmetic_control SET enabled=true;
SELECT lw_internal.award_fangs(3,'gateway-fixture',100,'test');
SET ROLE service_role;
DO $$
DECLARE donation uuid:='50000000-0000-4000-8000-000000000001'; purchase uuid:='50000000-0000-4000-8000-000000000002'; upgrade uuid:='50000000-0000-4000-8000-000000000003';
BEGIN
 IF NOT public.lw_treasury_contribute_server(3,40,donation) THEN RAISE EXCEPTION 'donation failed'; END IF;
 IF public.lw_treasury_contribute_server(3,40,donation) THEN RAISE EXCEPTION 'donation replay failed'; END IF;
 IF NOT public.lw_cosmetic_buy_server(3,'frame-bronze',25,purchase) THEN RAISE EXCEPTION 'purchase failed'; END IF;
 IF public.lw_cosmetic_buy_server(3,'frame-bronze',25,purchase) THEN RAISE EXCEPTION 'purchase replay failed'; END IF;
 IF NOT public.lw_cosmetic_equip_server(3,'frame','frame-bronze') THEN RAISE EXCEPTION 'equip failed'; END IF;
 BEGIN
  PERFORM public.lw_cosmetic_equip_server(1,'frame','frame-bronze'); RAISE EXCEPTION 'foreign item accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'not_owned' THEN RAISE; END IF; END;
 BEGIN
  PERFORM public.lw_treasury_upgrade_server(3,'alpha-throne',1,30,upgrade); RAISE EXCEPTION 'ordinary member upgraded';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'treasury_denied' THEN RAISE; END IF; END;
 IF public.lw_treasury_upgrade_server(1,'alpha-throne',1,30,upgrade)<>2 THEN RAISE EXCEPTION 'upgrade failed'; END IF;
 IF public.lw_treasury_upgrade_server(1,'alpha-throne',1,30,upgrade)<>2 THEN RAISE EXCEPTION 'upgrade replay failed'; END IF;
 IF (public.lw_estate_snapshot_server(3)->>'fang_balance')::int<>35 OR (public.lw_estate_snapshot_server(3)->'treasury'->>'balance')::int<>10 OR public.lw_estate_snapshot_server(3)->'cosmetics'->'equipped' IS DISTINCT FROM '{"frame":"frame-bronze"}'::jsonb THEN RAISE EXCEPTION 'snapshot mismatch'; END IF;
 IF NOT public.lw_cosmetic_equip_server(3,'frame',NULL) THEN RAISE EXCEPTION 'unequip failed'; END IF;
 IF has_any_column_privilege('service_role','public."Members"','UPDATE') OR has_any_column_privilege('service_role','public.lw_fang_ledger','UPDATE') OR has_table_privilege('service_role','public.lw_fang_ledger','DELETE') THEN RAISE EXCEPTION 'unexpected write privilege'; END IF;
 IF has_function_privilege('service_role','lw_internal.award_fangs(bigint,text,integer,text)','EXECUTE') THEN RAISE EXCEPTION 'arbitrary reward exposed'; END IF;
END $$;
RESET ROLE;
DO $$
DECLARE role_name text; signature text;
BEGIN
 FOREACH role_name IN ARRAY ARRAY['anon','authenticated'] LOOP
  FOREACH signature IN ARRAY ARRAY['public.lw_treasury_contribute_server(bigint,integer,uuid)','public.lw_treasury_upgrade_server(bigint,text,integer,integer,uuid)','public.lw_cosmetic_buy_server(bigint,text,integer,uuid)','public.lw_cosmetic_equip_server(bigint,text,text)'] LOOP
   IF has_function_privilege(role_name,signature,'EXECUTE') THEN RAISE EXCEPTION 'client gateway exposed'; END IF;
  END LOOP;
  IF has_any_column_privilege(role_name,'public.lw_fang_ledger','INSERT') OR has_any_column_privilege(role_name,'lw_internal.cosmetic_inventory','INSERT') OR has_any_column_privilege(role_name,'lw_internal.treasury_ledger','INSERT') THEN RAISE EXCEPTION 'client write exposed'; END IF;
 END LOOP;
END $$;
ROLLBACK;
