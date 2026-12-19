# Manual PostgreSQL backup and restore gate

Status: **NOT SATISFIED**. This document is a procedure, not a backup or authorization to deploy.

## Safe execution
- Use a trusted local machine with Supabase CLI, Docker and PostgreSQL 17 client tools. Check `supabase --version`, `supabase db dump --help` and `psql --version`.
- Get the **production** session-pooler/direct connection from Supabase Dashboard > Connect. Use TLS and the existing database password; do not reset it merely for this rehearsal.
- Keep the URL/password in local secure input only. Never put credentials, dumps, logs containing data, or backup artifacts in GitHub, CI, Telegram, or chat. Do not enable a paid tier or create a billable project.
- Make the backup immediately before the eventual release, after the remaining tests pass. Coordinate a quiet write window so the separate schema/roles/data exports and verification inventory are consistent. If writes cannot be paused without authorization, use a documented consistent snapshot method instead. Do not change production data for the backup.
- Use a private, encrypted local directory outside the repository. Restrict permissions (`umask 077` on Unix).

## Export
Following the official Supabase CLI instructions, with the production connection URL supplied securely as a local variable:
```sh
supabase db dump --db-url "$SOURCE_DB_URL" -f roles.sql --role-only
supabase db dump --db-url "$SOURCE_DB_URL" -f schema.sql
supabase db dump --db-url "$SOURCE_DB_URL" -f data.sql --use-copy --data-only -x "storage.buckets_vectors" -x "storage.vector_indexes"
```
Review exclusions against the actual database before accepting the export; do not omit required application data. Stop on any command failure. Check all three files are present, nonempty, and compute SHA-256 checksums. Record timestamp, project identity, PostgreSQL and CLI versions, schema inventory, table counts and application invariants. Keep that evidence private.

## Restore rehearsal
Prepare a disposable local Supabase-compatible PostgreSQL 17 instance with matching extensions and Auth/Storage schemas. The destination must be a separate local instance, **never** the production project or the existing hosted staging database. Confirm its identity before restoring. Disable outbound network integrations and scheduled jobs in the isolated environment so restoring real data cannot send messages or trigger live services.

```sh
psql -X --single-transaction --variable ON_ERROR_STOP=1 \
  --file roles.sql --file schema.sql \
  --command 'SET session_replication_role = replica' \
  --file data.sql --dbname "$LOCAL_RESTORE_DB_URL"
```

If any restore error occurs, stop, diagnose, and repeat on a clean disposable instance. Do not silently drop tables, ignore errors, or change the original dump.

## Verification
- Verify checksums again; record successful restore exit status.
- Compare all relevant application tables, counts and key invariants against the source inventory taken at backup time. At minimum: Members (total/active and PTS totals), mlbb_battles, mlbb_compact_report, citadel_progress, existing wolf_build_* tables, device sessions, rank/award/streak and notification state.
- Compare functions, triggers, constraints, indexes, RLS and role grants. Check Auth and Storage metadata and extension versions. Verify app read operations against restored data without outbound calls.
- Storage object bytes, Edge Function bundles, project secrets and settings are not included in the PostgreSQL dump; maintain separate secure recovery copies if needed.
- Keep the verified encrypted backup off-site and do not upload it to the repository. Dispose of the local restore instance securely after validation.
- Only a successful actual production export **and** restore with matching checks can satisfy this gate. A synthetic CI dump, SQL row counts, or an empty staging export cannot substitute.

Official references:
- https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore
- https://supabase.com/docs/guides/self-hosting/restore-from-platform

## Remaining access limitation
The connected Supabase SQL tools do not expose a database dump or restore operation. The local execution environment has no Supabase CLI, PostgreSQL client or Docker. No production credentials are available through these tools. Do not bypass these constraints or change billing. Keep production unchanged until a verified backup is available.
