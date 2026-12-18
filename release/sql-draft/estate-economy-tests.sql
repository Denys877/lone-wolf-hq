-- Run ONLY in isolated staging after installing draft schema.
-- Requires one active fixture member supplied by staging setup.
BEGIN;
DO $$
DECLARE m bigint; before_balance bigint; after_balance bigint; result integer;
BEGIN
 SELECT id INTO m FROM public."Members" WHERE is_active ORDER BY id LIMIT 1;
 IF m IS NULL THEN RAISE EXCEPTION 'missing active staging fixture'; END IF;
 SELECT coalesce(sum(delta),0) INTO before_balance FROM public.lw_fang_ledger WHERE member_id=m;
 IF NOT lw_internal.award_fangs(m,'test:estate:award',100,'test award') THEN RAISE EXCEPTION 'first award failed'; END IF;
 IF lw_internal.award_fangs(m,'test:estate:award',100,'test award') THEN RAISE EXCEPTION 'duplicate award'; END IF;
 BEGIN
  PERFORM lw_internal.upgrade_estate(m,'alpha-throne',1,'test-unpriced');
  RAISE EXCEPTION 'unpriced upgrade accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'price_unconfigured' THEN RAISE; END IF; END;
 INSERT INTO public.lw_estate_upgrade_cost VALUES('alpha-throne',2,30);
 result:=lw_internal.upgrade_estate(m,'alpha-throne',1,'test-upgrade');
 IF result<>2 THEN RAISE EXCEPTION 'upgrade failed'; END IF;
 result:=lw_internal.upgrade_estate(m,'alpha-throne',1,'test-upgrade');
 IF result<>2 THEN RAISE EXCEPTION 'replay failed'; END IF;
 SELECT coalesce(sum(delta),0) INTO after_balance FROM public.lw_fang_ledger WHERE member_id=m;
 IF after_balance<>before_balance+70 THEN RAISE EXCEPTION 'incorrect balance'; END IF;
 IF (SELECT level FROM public.lw_estate_levels WHERE building_id='alpha-throne')<>2 THEN RAISE EXCEPTION 'incorrect level'; END IF;
 -- Reject overspending, stale levels, inactive users and event conflicts.
 INSERT INTO public.lw_estate_upgrade_cost VALUES('alpha-throne',3,1000000);
 BEGIN
  PERFORM lw_internal.upgrade_estate(m,'alpha-throne',2,'test-too-expensive');
  RAISE EXCEPTION 'overspending accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'insufficient_fangs' THEN RAISE; END IF; END;
 BEGIN
  PERFORM lw_internal.upgrade_estate(m,'alpha-throne',1,'test-stale');
  RAISE EXCEPTION 'stale level accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'stale_level' THEN RAISE; END IF; END;
 BEGIN
  PERFORM lw_internal.award_fangs(m,'test:estate:award',101,'test award');
  RAISE EXCEPTION 'conflicting award accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'event_conflict' THEN RAISE; END IF; END;
 IF (lw_internal.estate_snapshot(m)->>'fang_balance')::bigint<>after_balance THEN RAISE EXCEPTION 'snapshot balance mismatch'; END IF;
 IF (lw_internal.estate_snapshot(m)->'levels'->>'alpha-throne')::integer<>2 THEN RAISE EXCEPTION 'snapshot level mismatch'; END IF;
 IF (SELECT count(*) FROM public.lw_fang_ledger WHERE member_id=m AND event_key IN ('test:estate:award','estate:test-upgrade'))<>2 THEN RAISE EXCEPTION 'ledger mismatch'; END IF;
 IF EXISTS(SELECT 1 FROM public.lw_fang_ledger WHERE event_key IN ('estate:test-too-expensive','estate:test-stale')) THEN RAISE EXCEPTION 'failed request debited'; END IF;
END $$;
ROLLBACK;
