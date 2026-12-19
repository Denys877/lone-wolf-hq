-- Production only: existing server-side worker key is never returned.
SELECT cron.schedule('lw-appointment-notices','* * * * *',$job$
 SELECT net.http_post(
 url:='https://ncbsueoengjrqeovushl.supabase.co/functions/v1/appointment-notice-worker',
 headers:=jsonb_build_object('Content-Type','application/json','x-broadcast-key',s.token),
 body:='{}'::jsonb,timeout_milliseconds:=45000)
 FROM public.broadcast_secret s WHERE s.id=1 AND EXISTS(
 SELECT 1 FROM lw_internal.appointment_notice WHERE status='pending' OR (status='sending' AND claimed_at<now()-interval '10 minutes'));
$job$);
-- Explicit one-time congratulation requested by Alpha for the already appointed Tito.
DO $$
DECLARE target bigint;
BEGIN
 SELECT m.id INTO STRICT target FROM public.mlbb_review_config c JOIN public."Members" m ON m.id=c.secretary_id
 WHERE c.id=1 AND lower(m.name)='tito' AND m.is_active AND m.rank='OFFICER' AND m.telegram_id IS NOT NULL;
 INSERT INTO lw_internal.appointment_notice(event_key,member_id,title)
 VALUES('manual:tito:secretary:2026-12-20',target,'WOLF_SECRETARY') ON CONFLICT(event_key) DO NOTHING;
END $$;