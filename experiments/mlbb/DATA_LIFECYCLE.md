# Data lifecycle and Storage Guardian

Proposed release requirements (not deployed).
- Delete evidence 72 hours after review; expire pending submissions after 7 days, then delete evidence. Use Storage API, retain hash and battle ID.
- Archive detailed matches older than 90 days transactionally into monthly/lifetime aggregates; preserve deduplication and award ledger. Resolve foreign keys before deletion.
- Check storage and database usage hourly against configurable safe budgets; initial evidence budget 500 MB, subject to verified project quota. Account for all project buckets and database overhead separately.
- Notify ALPHA privately via Telegram on threshold crossings 70%, 85%, 95%; persist alert state and retry failed delivery with backoff. Notify on recovery. Never include secrets.
- At 95% evidence budget, stop new evidence uploads; resume below 85%. Database pressure requires separate write-safety policy; preserve review and cleanup where safe.
- Enforce admission limits atomically; hourly monitoring alone cannot prevent bursts. Monitor cleanup failures and stale metrics; never delete pending evidence early to make room.
- Verify actual quota, usage measurement, cron, delivery and recovery in test project before production deployment.
