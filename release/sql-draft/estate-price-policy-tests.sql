-- Disposable CI only, after all previous rollback tests.
BEGIN;
DO $$
DECLARE b record; p record; n integer:=0; e uuid; actual integer;
BEGIN
 PERFORM lw_internal.award_fangs(1,'price-policy-fixture',4440,'test');
 FOR b IN SELECT building_id FROM public.lw_estate_levels ORDER BY building_id LOOP
  FOR p IN SELECT target_level,cost FROM public.lw_estate_upgrade_cost WHERE building_id=b.building_id ORDER BY target_level LOOP
   n:=n+1;
   e:=('00000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid;
   actual:=public.lw_estate_upgrade_server(1,b.building_id,p.target_level-1,p.cost,e);
   IF actual<>p.target_level THEN RAISE EXCEPTION 'incorrect upgrade'; END IF;
   IF public.lw_estate_upgrade_server(1,b.building_id,p.target_level-1,p.cost,e)<>actual THEN RAISE EXCEPTION 'replay mismatch'; END IF;
  END LOOP;
 END LOOP;
 IF n<>32 OR EXISTS(SELECT 1 FROM public.lw_estate_levels WHERE level<>5) THEN RAISE EXCEPTION 'not all buildings maxed'; END IF;
 IF (SELECT sum(delta) FROM public.lw_fang_ledger WHERE member_id=1)<>0 THEN RAISE EXCEPTION 'incorrect final balance'; END IF;
 IF (SELECT count(*) FROM public.lw_fang_ledger WHERE delta<0)<>32 THEN RAISE EXCEPTION 'duplicate debit'; END IF;
END $$;
ROLLBACK;
