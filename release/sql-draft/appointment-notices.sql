CREATE TABLE lw_internal.appointment_notice (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 event_key text NOT NULL UNIQUE,
 member_id bigint NOT NULL,
 title text NOT NULL CHECK(title IN ('OFFICER','WOLF_SECRETARY')),
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','sending','sent','failed','uncertain','cancelled')),
 created_at timestamptz NOT NULL DEFAULT now(),
 claimed_at timestamptz,
 finished_at timestamptz
);
ALTER TABLE lw_internal.appointment_notice ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON lw_internal.appointment_notice FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION lw_internal.queue_appointment_notice() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE target bigint; title_name text;
BEGIN
 IF TG_TABLE_NAME='Members' THEN
  IF NEW.rank IS DISTINCT FROM 'OFFICER' OR OLD.rank IS NOT DISTINCT FROM 'OFFICER' OR NEW.is_active IS DISTINCT FROM true THEN RETURN NEW; END IF;
  target:=NEW.id; title_name:='OFFICER';
 ELSE
  IF NEW.secretary_id IS NULL OR NEW.secretary_id IS NOT DISTINCT FROM OLD.secretary_id THEN RETURN NEW; END IF;
  target:=NEW.secretary_id; title_name:='WOLF_SECRETARY';
 END IF;
 INSERT INTO lw_internal.appointment_notice(event_key,member_id,title)
 VALUES('tx:'||txid_current()::text||':'||target::text,target,title_name)
 ON CONFLICT(event_key) DO UPDATE SET title=CASE WHEN excluded.title='WOLF_SECRETARY' THEN excluded.title ELSE lw_internal.appointment_notice.title END;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION lw_internal.queue_appointment_notice() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER lw_appointment_officer_notice AFTER UPDATE OF rank ON public."Members" FOR EACH ROW EXECUTE FUNCTION lw_internal.queue_appointment_notice();
CREATE TRIGGER lw_appointment_secretary_notice AFTER UPDATE OF secretary_id ON public.mlbb_review_config FOR EACH ROW EXECUTE FUNCTION lw_internal.queue_appointment_notice();
CREATE FUNCTION public.lw_claim_appointment_notice() RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE item lw_internal.appointment_notice%ROWTYPE; member public."Members"%ROWTYPE; secretary bigint;
BEGIN
 -- A worker crash after Telegram accepts a message is ambiguous; never auto-resend.
 UPDATE lw_internal.appointment_notice SET status='uncertain',finished_at=now() WHERE status='sending' AND claimed_at<now()-interval '10 minutes';
 LOOP
  SELECT * INTO item FROM lw_internal.appointment_notice WHERE status='pending' ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED;
  IF NOT FOUND THEN RETURN NULL; END IF;
  SELECT * INTO member FROM public."Members" WHERE id=item.member_id AND is_active AND rank='OFFICER' AND telegram_id IS NOT NULL;
  IF NOT FOUND THEN
   UPDATE lw_internal.appointment_notice SET status='cancelled',finished_at=now() WHERE id=item.id; CONTINUE;
  END IF;
  SELECT secretary_id INTO secretary FROM public.mlbb_review_config WHERE id=1;
  IF (item.title='WOLF_SECRETARY' AND secretary IS DISTINCT FROM member.id) OR (item.title='OFFICER' AND secretary IS NOT DISTINCT FROM member.id) THEN
   UPDATE lw_internal.appointment_notice SET status='cancelled',finished_at=now() WHERE id=item.id; CONTINUE;
  END IF;
  UPDATE lw_internal.appointment_notice SET status='sending',claimed_at=now() WHERE id=item.id;
  RETURN jsonb_build_object('id',item.id,'name',member.name,'telegram_id',member.telegram_id,'title',item.title);
 END LOOP;
END $$;
REVOKE ALL ON FUNCTION public.lw_claim_appointment_notice() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.lw_claim_appointment_notice() TO service_role;
CREATE FUNCTION public.lw_finish_appointment_notice(p_id bigint,p_status text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF p_status IS NULL OR p_status NOT IN ('sent','failed','uncertain') THEN RAISE EXCEPTION 'invalid status'; END IF;
 UPDATE lw_internal.appointment_notice SET status=p_status,finished_at=now() WHERE id=p_id AND status='sending';
 RETURN FOUND;
END $$;
REVOKE ALL ON FUNCTION public.lw_finish_appointment_notice(bigint,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.lw_finish_appointment_notice(bigint,text) TO service_role;