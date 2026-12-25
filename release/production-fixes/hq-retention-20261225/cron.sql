-- Archived schedule. Do not execute on production without approval.
SELECT cron.schedule('mlbb-reviewed-evidence-hourly', '0 * * * *', 'select hq_retention.dispatch()');
-- To disable future dispatches (manual, authorized operation only):
-- SELECT cron.unschedule('mlbb-reviewed-evidence-hourly');
