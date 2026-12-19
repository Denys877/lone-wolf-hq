ALTER TABLE lw_internal.appointment_notice
 ADD COLUMN recipient_telegram_id bigint,
 ADD COLUMN telegram_message_id bigint,
 ADD COLUMN acknowledged_at timestamptz;
CREATE TABLE lw_internal.appointment_alpha_report(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 appointment_id bigint NOT NULL REFERENCES lw_internal.appointment_notice(id),
 kind text NOT NULL CHECK(kind IN ('sent','acknowledged')),
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','sending','sent','failed','uncertain')),
 claimed_at timestamptz,
 finished_at timestamptz,
 UNIQUE(appointment_id,kind)
);
ALTER TABLE lw_internal.appointment_alpha_report ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON lw_internal.appointment_alpha_report FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION public.lw_claim_appointment_delivery() RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE item jsonb;
BEGIN
 item:=public.lw_claim_appointment_notice();
 IF item IS NULL THEN RETURN NULL; END IF;
 UPDATE lw_internal.appointment_notice SET recipient_telegram_id=(item->>'telegram_id')::bigint WHERE id=(item->>'id')::bigint AND status='sending';
 IF NOT FOUND THEN RAISE EXCEPTION 'claim lost'; END IF;
 RETURN item;
END $$;
CREATE FUNCTION public.lw_finish_appointment_delivery(p_id bigint,p_status text,p_message_id bigint) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF p_status='sent' AND (p_message_id IS NULL OR p_message_id<=0) THEN RAISE EXCEPTION 'invalid message'; END IF;
 IF NOT public.lw_finish_appointment_notice(p_id,p_status) THEN RETURN false; END IF;
 IF p_status='sent' THEN
  UPDATE lw_internal.appointment_notice SET telegram_message_id=p_message_id WHERE id=p_id AND recipient_telegram_id IS NOT NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'missing recipient'; END IF;
  INSERT INTO lw_internal.appointment_alpha_report(appointment_id,kind) VALUES(p_id,'sent') ON CONFLICT DO NOTHING;
 END IF;
 RETURN true;
END $$;
CREATE FUNCTION public.lw_ack_appointment(p_id bigint,p_actor bigint,p_message_id bigint) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE item lw_internal.appointment_notice%ROWTYPE; secretary bigint;
BEGIN
 SELECT * INTO item FROM lw_internal.appointment_notice WHERE id=p_id FOR UPDATE;
 IF NOT FOUND OR p_actor IS NULL OR item.recipient_telegram_id IS DISTINCT FROM p_actor THEN RETURN 'denied'; END IF;
 IF item.status='sending' THEN RETURN 'pending'; END IF;
 IF item.status<>'sent' OR p_message_id IS NULL OR item.telegram_message_id IS DISTINCT FROM p_message_id THEN RETURN 'denied'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public."Members" WHERE id=item.member_id AND telegram_id=p_actor AND is_active AND rank='OFFICER') THEN RETURN 'denied'; END IF;
 SELECT secretary_id INTO secretary FROM public.mlbb_review_config WHERE id=1;
 IF (item.title='WOLF_SECRETARY' AND secretary IS DISTINCT FROM item.member_id) OR (item.title='OFFICER' AND secretary IS NOT DISTINCT FROM item.member_id) THEN RETURN 'denied'; END IF;
 IF item.acknowledged_at IS NOT NULL THEN RETURN 'already'; END IF;
 UPDATE lw_internal.appointment_notice SET acknowledged_at=now() WHERE id=p_id;
 INSERT INTO lw_internal.appointment_alpha_report(appointment_id,kind) VALUES(p_id,'acknowledged') ON CONFLICT DO NOTHING;
 RETURN 'acknowledged';
END $$;
CREATE FUNCTION public.lw_claim_appointment_alpha_report() RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE item lw_internal.appointment_alpha_report%ROWTYPE; notice lw_internal.appointment_notice%ROWTYPE; alpha bigint; player text;
BEGIN
 UPDATE lw_internal.appointment_alpha_report SET status='uncertain',finished_at=now() WHERE status='sending' AND claimed_at<now()-interval '10 minutes';
 SELECT min(telegram_id) INTO alpha FROM public."Members" WHERE rank='ALPHA' AND is_active AND telegram_id IS NOT NULL HAVING count(*)=1;
 IF alpha IS NULL THEN RETURN NULL; END IF;
 SELECT * INTO item FROM lw_internal.appointment_alpha_report WHERE status='pending' ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED;
 IF NOT FOUND THEN RETURN NULL; END IF;
 SELECT * INTO STRICT notice FROM lw_internal.appointment_notice WHERE id=item.appointment_id;
 SELECT name INTO player FROM public."Members" WHERE id=notice.member_id;
 UPDATE lw_internal.appointment_alpha_report SET status='sending',claimed_at=now() WHERE id=item.id;
 RETURN jsonb_build_object('id',item.id,'kind',item.kind,'name',coalesce(player,'#'||notice.member_id::text),'title',notice.title,'telegram_id',alpha);
END $$;
CREATE FUNCTION public.lw_finish_appointment_alpha_report(p_id bigint,p_status text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF p_status IS NULL OR p_status NOT IN ('sent','failed','uncertain') THEN RAISE EXCEPTION 'invalid status'; END IF;
 UPDATE lw_internal.appointment_alpha_report SET status=p_status,finished_at=now() WHERE id=p_id AND status='sending';
 RETURN FOUND;
END $$;
REVOKE ALL ON FUNCTION public.lw_claim_appointment_delivery(),public.lw_finish_appointment_delivery(bigint,text,bigint),public.lw_ack_appointment(bigint,bigint,bigint),public.lw_claim_appointment_alpha_report(),public.lw_finish_appointment_alpha_report(bigint,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.lw_claim_appointment_delivery(),public.lw_finish_appointment_delivery(bigint,text,bigint),public.lw_ack_appointment(bigint,bigint,bigint),public.lw_claim_appointment_alpha_report(),public.lw_finish_appointment_alpha_report(bigint,text) TO service_role;