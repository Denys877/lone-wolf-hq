# 0.1 account storage draft
This is not a hosted migration. Do not execute it against either Supabase project yet.

## Design
- Separate private schema clan_empire: accounts (internal UUID, unique public game UUID), identities (unique verified provider/subject), characters (one per account), versioned rules.
- Registration is atomic, serializes duplicate requests by identity, and returns the original account on retry. Nicknames are not identity proofs. Web subject is a canonical verified Supabase Auth UUID, not email; Telegram subject is the verified numeric Telegram user ID.
- No automatic merging across providers. Cross-provider linking requires a separate authenticated proof-of-control protocol and conflict handling; do not enable public registration before that flow is reviewed. Legacy Members/MLBB mappings are deferred until verification; no changes to legacy tables.
- Private schema with explicit grants, RLS on all tables, no browser access, service_role only for trusted server registration. No public RPC or Edge Function deployed. Future API must validate identity, use rate limits, and never accept arbitrary provider subject, XP, energy or reward from the browser. Level/stat derivation uses the versioned rules; health cap enforcement and XP/energy transactional writes are next.
- Default rule version 1 matches rules.mjs; balance is provisional. Changes to active version require a deliberate character migration policy; do not edit existing rules in place.
- CI uses synthetic fixtures and a disposable Postgres 17 container, not production or hosted test.

## Backup gate
Read-only production inspection confirmed PostgreSQL 17.12, schema clan_empire absent, service_role bypasses RLS, browser roles do not. Existing test project is not a verified backup.
1. In Supabase Dashboard Database > Backups check actual backup availability. No connector operation to list/create/download a backup is available here.
2. If no suitable backup, use Supabase CLI logical export following current docs (https://supabase.com/docs/guides/platform/backups). Keep credentials out of Git and chat. Preserve database schema/data/roles, Auth, Storage objects separately, and deployed function source/config; preserve secrets securely outside the repo.
3. Restore to a new isolated local/staging environment, not production; verify row counts, foreign keys, existing login/MLBB/PTS/fangs and storage objects. Never restore over the running HQ.
4. Only after a verified backup, generate a proper versioned migration and apply to isolated staging. Review RLS, grants, exposed schemas, auth and legacy regression before any production change.
The CI backup/restore test covers only synthetic records and does not satisfy this gate.
