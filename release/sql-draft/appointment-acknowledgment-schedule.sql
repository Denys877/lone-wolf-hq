SELECT cron.schedule('lw-appointment-notices','* * * * *',$job$
 SELECT net.http_post(
 url:='https://ncbsueoengjrqeovushl.supabase.co/functions/v1/appointment-notice-worker',
 headers:=jsonb_build_object('Content-Type','application/json','x-broadcast-key',s.token),
 body:='{}'::jsonb,timeout_milliseconds:=45000)
 FROM public.broadcast_secret s WHERE s.id=1 AND (
 EXISTS(SELECT 1 FROM lw_internal.appointment_notice WHERE status='pending' OR (status='sending' AND claimed_at<now()-interval '10 minutes'))
 OR EXISTS(SELECT 1 FROM lw_internal.appointment_alpha_report WHERE status='pending' OR (status='sending' AND claimed_at<now()-interval '10 minutes')));
$job$);