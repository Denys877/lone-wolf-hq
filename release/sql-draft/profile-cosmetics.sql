-- Draft personal cosmetic shop. No production deployment or API grants.
BEGIN;
CREATE TABLE lw_internal.cosmetic_control(id boolean PRIMARY KEY CHECK(id),enabled boolean NOT NULL DEFAULT false);
INSERT INTO lw_internal.cosmetic_control(id) VALUES(true);
CREATE TABLE lw_internal.cosmetic_catalog(
 item_id text PRIMARY KEY, category text NOT NULL CHECK(category IN ('frame','crest','ornament')),
 cost integer NOT NULL CHECK(cost>0), enabled boolean NOT NULL DEFAULT true,
 UNIQUE(item_id,category)
);
INSERT INTO lw_internal.cosmetic_catalog(item_id,category,cost) VALUES
 ('frame-bronze','frame',25),('frame-silver','frame',60),('frame-gold','frame',120),
 ('crest-moon','crest',40),('crest-forest','crest',80),('ornament-rune','ornament',100);
CREATE TABLE lw_internal.cosmetic_inventory(
 member_id bigint NOT NULL REFERENCES public."Members"(id),
 item_id text NOT NULL REFERENCES lw_internal.cosmetic_catalog(item_id),
 purchase_event text NOT NULL UNIQUE REFERENCES public.lw_fang_ledger(event_key),
 purchased_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(member_id,item_id)
);
CREATE TABLE lw_internal.cosmetic_equipped(
 member_id bigint NOT NULL, category text NOT NULL, item_id text NOT NULL,
 PRIMARY KEY(member_id,category),
 FOREIGN KEY(member_id,item_id) REFERENCES lw_internal.cosmetic_inventory(member_id,item_id),
 FOREIGN KEY(item_id,category) REFERENCES lw_internal.cosmetic_catalog(item_id,category)
);
ALTER TABLE lw_internal.cosmetic_control ENABLE ROW LEVEL SECURITY;
ALTER TABLE lw_internal.cosmetic_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE lw_internal.cosmetic_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE lw_internal.cosmetic_equipped ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON lw_internal.cosmetic_control,lw_internal.cosmetic_catalog,lw_internal.cosmetic_inventory,lw_internal.cosmetic_equipped FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION lw_internal.cosmetic_actor(p_member bigint)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE mode boolean; locked boolean; actor_rank text;
BEGIN
 SELECT enabled INTO mode FROM lw_internal.cosmetic_control WHERE id FOR SHARE;
 IF mode IS DISTINCT FROM true THEN RAISE EXCEPTION 'cosmetics_disabled'; END IF;
 SELECT fortress_state.locked INTO locked FROM public.fortress_state WHERE id=1 FOR SHARE;
 IF locked IS DISTINCT FROM false THEN RAISE EXCEPTION 'locked'; END IF;
 PERFORM lw_internal.lock_wallet(p_member);
 SELECT rank::text INTO actor_rank FROM public."Members" WHERE id=p_member AND is_active AND telegram_id IS NOT NULL;
 IF NOT FOUND OR (actor_rank IS DISTINCT FROM 'ALPHA' AND EXISTS(SELECT 1 FROM public.fortress_blocks WHERE member_id=p_member AND until_at>now())) THEN RAISE EXCEPTION 'cosmetic_denied'; END IF;
END $$;
CREATE FUNCTION lw_internal.buy_cosmetic(p_member bigint,p_item text,p_cost integer,p_event uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE event_id text; prior public.lw_fang_ledger%ROWTYPE; price integer; balance bigint;
BEGIN
 IF p_item IS NULL OR p_cost IS NULL OR p_cost<=0 OR p_event IS NULL THEN RAISE EXCEPTION 'invalid_request'; END IF;
 PERFORM lw_internal.cosmetic_actor(p_member);
 event_id:='cosmetic:'||p_event::text;
 SELECT * INTO prior FROM public.lw_fang_ledger WHERE event_key=event_id;
 IF FOUND THEN
  IF prior.member_id=p_member AND prior.delta=-p_cost AND prior.reason='cosmetic:'||p_item AND EXISTS(SELECT 1 FROM lw_internal.cosmetic_inventory WHERE member_id=p_member AND item_id=p_item AND purchase_event=event_id) THEN RETURN false; END IF;
  RAISE EXCEPTION 'event_conflict';
 END IF;
 SELECT cost INTO price FROM lw_internal.cosmetic_catalog WHERE item_id=p_item AND enabled FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'item_unavailable'; END IF;
 IF price<>p_cost THEN RAISE EXCEPTION 'price_changed'; END IF;
 IF EXISTS(SELECT 1 FROM lw_internal.cosmetic_inventory WHERE member_id=p_member AND item_id=p_item) THEN RAISE EXCEPTION 'already_owned'; END IF;
 SELECT coalesce(sum(delta),0) INTO balance FROM public.lw_fang_ledger WHERE member_id=p_member;
 IF balance<price THEN RAISE EXCEPTION 'insufficient_fangs'; END IF;
 INSERT INTO public.lw_fang_ledger(member_id,event_key,delta,reason) VALUES(p_member,event_id,-price,'cosmetic:'||p_item);
 INSERT INTO lw_internal.cosmetic_inventory(member_id,item_id,purchase_event) VALUES(p_member,p_item,event_id);
 RETURN true;
END $$;
CREATE FUNCTION lw_internal.equip_cosmetic(p_member bigint,p_category text,p_item text)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
BEGIN
 IF p_category IS NULL OR p_category NOT IN ('frame','crest','ornament') THEN RAISE EXCEPTION 'invalid_category'; END IF;
 PERFORM lw_internal.cosmetic_actor(p_member);
 IF p_item IS NULL THEN DELETE FROM lw_internal.cosmetic_equipped WHERE member_id=p_member AND category=p_category; RETURN; END IF;
 IF NOT EXISTS(SELECT 1 FROM lw_internal.cosmetic_inventory i JOIN lw_internal.cosmetic_catalog c USING(item_id) WHERE i.member_id=p_member AND i.item_id=p_item AND c.category=p_category) THEN RAISE EXCEPTION 'not_owned'; END IF;
 INSERT INTO lw_internal.cosmetic_equipped(member_id,category,item_id) VALUES(p_member,p_category,p_item)
 ON CONFLICT(member_id,category) DO UPDATE SET item_id=excluded.item_id;
END $$;
REVOKE ALL ON FUNCTION lw_internal.cosmetic_actor(bigint),lw_internal.buy_cosmetic(bigint,text,integer,uuid),lw_internal.equip_cosmetic(bigint,text,text) FROM PUBLIC,anon,authenticated,service_role;
ROLLBACK;
