BEGIN;
DO $$
DECLARE a uuid:='10000000-0000-4000-8000-000000000001'; b uuid:='10000000-0000-4000-8000-000000000002'; c uuid:='10000000-0000-4000-8000-000000000003'; d uuid:='10000000-0000-4000-8000-000000000004';
BEGIN
 PERFORM lw_internal.award_fangs(3,'treasury-test-member',100,'test');
 PERFORM lw_internal.award_fangs(1,'treasury-test-alpha',100,'test');
 BEGIN
  PERFORM lw_internal.contribute_fangs(3,60,a);
  RAISE EXCEPTION 'disabled accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'treasury_disabled' THEN RAISE; END IF; END;
 UPDATE lw_internal.treasury_control SET enabled=true WHERE id;
 BEGIN
  PERFORM public.lw_estate_upgrade_server(1,'alpha-throne',1,30,d);
  RAISE EXCEPTION 'personal path still enabled';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'treasury_funding_required' THEN RAISE; END IF; END;
 IF NOT lw_internal.contribute_fangs(3,60,a) THEN RAISE EXCEPTION 'contribution failed'; END IF;
 IF lw_internal.contribute_fangs(3,60,a) THEN RAISE EXCEPTION 'duplicate contribution'; END IF;
 BEGIN
  PERFORM lw_internal.contribute_fangs(3,61,a);
  RAISE EXCEPTION 'changed replay accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'event_conflict' THEN RAISE; END IF; END;
 BEGIN
  PERFORM lw_internal.contribute_fangs(3,41,b);
  RAISE EXCEPTION 'overspend accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'insufficient_fangs' THEN RAISE; END IF; END;
 BEGIN
  PERFORM lw_internal.contribute_fangs(2,1,b);
  RAISE EXCEPTION 'inactive accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'treasury_denied' THEN RAISE; END IF; END;
 INSERT INTO public.fortress_blocks VALUES(3,now()+interval '1 hour');
 BEGIN
  PERFORM lw_internal.contribute_fangs(3,1,b);
  RAISE EXCEPTION 'blocked accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'treasury_denied' THEN RAISE; END IF; END;
 DELETE FROM public.fortress_blocks WHERE member_id=3;
 IF NOT lw_internal.contribute_fangs(1,20,b) THEN RAISE EXCEPTION 'alpha contribution failed'; END IF;
 BEGIN
  PERFORM lw_internal.upgrade_from_treasury(3,'alpha-throne',1,30,c);
  RAISE EXCEPTION 'regular member spent treasury';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'treasury_denied' THEN RAISE; END IF; END;
 BEGIN
  PERFORM lw_internal.upgrade_from_treasury(1,'alpha-throne',1,1,c);
  RAISE EXCEPTION 'forged price accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'price_changed' THEN RAISE; END IF; END;
 IF lw_internal.upgrade_from_treasury(1,'alpha-throne',1,30,c)<>2 THEN RAISE EXCEPTION 'upgrade failed'; END IF;
 IF lw_internal.upgrade_from_treasury(1,'alpha-throne',1,30,c)<>2 THEN RAISE EXCEPTION 'upgrade replay failed'; END IF;
 BEGIN
  PERFORM lw_internal.upgrade_from_treasury(1,'alpha-throne',2,75,d);
  RAISE EXCEPTION 'treasury overspend accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'insufficient_treasury' THEN RAISE; END IF; END;
 IF (SELECT sum(delta) FROM lw_internal.treasury_ledger)<>50 OR (SELECT count(*) FROM lw_internal.treasury_ledger)<>3 THEN RAISE EXCEPTION 'treasury balance mismatch'; END IF;
 IF (SELECT sum(delta) FROM public.lw_fang_ledger WHERE member_id=3)<>40 OR (SELECT sum(delta) FROM public.lw_fang_ledger WHERE member_id=1)<>80 THEN RAISE EXCEPTION 'personal balance mismatch'; END IF;
 IF (SELECT level FROM public.lw_estate_levels WHERE building_id='alpha-throne')<>2 THEN RAISE EXCEPTION 'level mismatch'; END IF;
 IF has_function_privilege('service_role','lw_internal.contribute_fangs(bigint,integer,uuid)','EXECUTE') OR has_function_privilege('authenticated','lw_internal.upgrade_from_treasury(bigint,text,integer,integer,uuid)','EXECUTE') OR has_table_privilege('anon','lw_internal.treasury_ledger','SELECT') THEN RAISE EXCEPTION 'treasury exposed'; END IF;
END $$;
ROLLBACK;
