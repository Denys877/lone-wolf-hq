BEGIN;
INSERT INTO public.lw_estate_upgrade_cost(building_id,target_level,cost) VALUES ('alpha-throne',2,30),('alpha-throne',3,50);
SELECT lw_internal.award_fangs(1,'gateway-alpha-fixture',100,'test');
SELECT lw_internal.award_fangs(3,'gateway-member-fixture',100,'test');
SET ROLE service_role;
DO $$ BEGIN
 IF has_function_privilege('anon','public.lw_estate_upgrade_server(bigint,text,integer,integer,uuid)','EXECUTE') OR has_function_privilege('authenticated','public.lw_estate_upgrade_server(bigint,text,integer,integer,uuid)','EXECUTE') THEN RAISE EXCEPTION 'upgrade exposed'; END IF;
 IF has_function_privilege('service_role','lw_internal.upgrade_estate(bigint,text,integer,text)','EXECUTE') OR has_table_privilege('service_role','public.lw_fang_ledger','INSERT') THEN RAISE EXCEPTION 'raw spending exposed'; END IF;
 BEGIN
  PERFORM public.lw_estate_upgrade_server(3,'alpha-throne',1,30,'00000000-0000-4000-8000-000000000001');
  RAISE EXCEPTION 'member allowed';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'upgrade_denied' THEN RAISE; END IF; END;
 BEGIN
  PERFORM public.lw_estate_upgrade_server(2,'alpha-throne',1,30,'00000000-0000-4000-8000-000000000001');
  RAISE EXCEPTION 'inactive allowed';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'upgrade_denied' THEN RAISE; END IF; END;
 BEGIN
  PERFORM public.lw_estate_upgrade_server(1,'alpha-throne',1,29,'00000000-0000-4000-8000-000000000001');
  RAISE EXCEPTION 'wrong price allowed';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'price_changed' THEN RAISE; END IF; END;
 IF public.lw_estate_upgrade_server(1,'alpha-throne',1,30,'00000000-0000-4000-8000-000000000001')<>2 THEN RAISE EXCEPTION 'upgrade failed'; END IF;
 IF public.lw_estate_upgrade_server(1,'alpha-throne',1,30,'00000000-0000-4000-8000-000000000001')<>2 THEN RAISE EXCEPTION 'replay failed'; END IF;
 BEGIN
  PERFORM public.lw_estate_upgrade_server(1,'alpha-throne',1,31,'00000000-0000-4000-8000-000000000001');
  RAISE EXCEPTION 'conflicting replay allowed';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'event_conflict' THEN RAISE; END IF; END;
 BEGIN
  PERFORM public.lw_estate_upgrade_server(1,'alpha-throne',1,30,'00000000-0000-4000-8000-000000000002');
  RAISE EXCEPTION 'stale level allowed';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'stale_level' THEN RAISE; END IF; END;
 IF (public.lw_estate_snapshot_server(1)->>'fang_balance')::bigint<>70 THEN RAISE EXCEPTION 'double debit'; END IF;
 IF (public.lw_estate_snapshot_server(3)->>'fang_balance')::bigint<>100 THEN RAISE EXCEPTION 'other member debited'; END IF;
END $$;
RESET ROLE;
ROLLBACK;
