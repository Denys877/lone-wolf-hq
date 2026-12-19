BEGIN;
DO $$
DECLARE a uuid:='30000000-0000-4000-8000-000000000001'; b uuid:='30000000-0000-4000-8000-000000000002'; c uuid:='30000000-0000-4000-8000-000000000003';
BEGIN
 PERFORM lw_internal.award_fangs(3,'cosmetic-fixture',100,'test');
 BEGIN
  PERFORM lw_internal.buy_cosmetic(3,'frame-bronze',25,a); RAISE EXCEPTION 'disabled accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'cosmetics_disabled' THEN RAISE; END IF; END;
 UPDATE lw_internal.cosmetic_control SET enabled=true;
 BEGIN
  PERFORM lw_internal.buy_cosmetic(3,'frame-bronze',1,a); RAISE EXCEPTION 'forged price accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'price_changed' THEN RAISE; END IF; END;
 IF NOT lw_internal.buy_cosmetic(3,'frame-bronze',25,a) THEN RAISE EXCEPTION 'purchase failed'; END IF;
 IF lw_internal.buy_cosmetic(3,'frame-bronze',25,a) THEN RAISE EXCEPTION 'duplicate debit'; END IF;
 BEGIN
  PERFORM lw_internal.buy_cosmetic(3,'frame-bronze',25,b); RAISE EXCEPTION 'duplicate item accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'already_owned' THEN RAISE; END IF; END;
 BEGIN
  PERFORM lw_internal.buy_cosmetic(3,'frame-silver',60,a); RAISE EXCEPTION 'changed replay accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'event_conflict' THEN RAISE; END IF; END;
 BEGIN
  PERFORM lw_internal.buy_cosmetic(3,'frame-gold',120,b); RAISE EXCEPTION 'overspend accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'insufficient_fangs' THEN RAISE; END IF; END;
 BEGIN
  PERFORM lw_internal.buy_cosmetic(3,'rank-alpha',1,b); RAISE EXCEPTION 'rank purchasable';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'item_unavailable' THEN RAISE; END IF; END;
 BEGIN
  PERFORM lw_internal.equip_cosmetic(1,'frame','frame-bronze'); RAISE EXCEPTION 'other member item accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'not_owned' THEN RAISE; END IF; END;
 PERFORM lw_internal.equip_cosmetic(3,'frame','frame-bronze');
 IF NOT lw_internal.buy_cosmetic(3,'frame-silver',60,b) THEN RAISE EXCEPTION 'second purchase failed'; END IF;
 PERFORM lw_internal.equip_cosmetic(3,'frame','frame-silver');
 IF (SELECT item_id FROM lw_internal.cosmetic_equipped WHERE member_id=3 AND category='frame') IS DISTINCT FROM 'frame-silver' THEN RAISE EXCEPTION 'equip failed'; END IF;
 PERFORM lw_internal.equip_cosmetic(3,'frame',NULL);
 IF EXISTS(SELECT 1 FROM lw_internal.cosmetic_equipped) THEN RAISE EXCEPTION 'unequip failed'; END IF;
 IF (SELECT sum(delta) FROM public.lw_fang_ledger WHERE member_id=3)<>15 OR (SELECT count(*) FROM lw_internal.cosmetic_inventory)<>2 THEN RAISE EXCEPTION 'balance or inventory mismatch'; END IF;
 UPDATE lw_internal.treasury_control SET enabled=true;
 IF NOT lw_internal.contribute_fangs(3,15,c) THEN RAISE EXCEPTION 'remaining balance donation failed'; END IF;
 IF (SELECT sum(delta) FROM public.lw_fang_ledger WHERE member_id=3)<>0 OR (SELECT count(*) FROM lw_internal.cosmetic_inventory)<>2 THEN RAISE EXCEPTION 'donation changed inventory'; END IF;
 IF has_function_privilege('service_role','lw_internal.buy_cosmetic(bigint,text,integer,uuid)','EXECUTE') OR has_table_privilege('authenticated','lw_internal.cosmetic_inventory','INSERT') THEN RAISE EXCEPTION 'unexpected access'; END IF;
END $$;
ROLLBACK;
