# Hosted staging acceptance — 2026-12-19

Tested source: 45eef332caf8aa1f0f1623bea4ae42a52dffa8b1. GitHub Actions run 50513489184 completed successfully. Production was inspected read-only; no main merge, live migration, feature activation, billing change, or backup was performed.

## Hosted staging installation
- Existing separate `lone-wolf-hq-test` project, not a billable branch.
- Installed the 13 SQL drafts in workflow order as one migration, with empty-schema guard, access audit, and disabled-policy assertions. Migration: `estate_economy_isolated_staging_45eef33`.
- Staging parity: `estate_staging_fortress_lock_privilege` grants UPDATE(id) on fortress_state only to service_role (production already had UPDATE); `estate_staging_session_parity` creates the missing rollout table and multi_session_check with enforcement enabled and service-role-only access. These two parity migrations are staging-only, not production migrations.
- Five new functions deployed to staging, version 1: estate-read, estate-upgrade, estate-treasury, profile-cosmetics, fang-review. Custom Telegram HMAC and session validation present in each bundle. No existing function replaced.

## Verified
- Eight buildings at level I; 32 price entries. All economy flags disabled at rest.
- Hosted SQL integrated transaction using synthetic members and ten approved single reports: 150 fangs (10 × (5 unique + 10 joint)); duplicate same report and cross-format evidence rejected; purchase 25, donation 125, two upgrades costing 30 and 75, remaining treasury 20, personal balance 0. Repeat donation, purchase, and upgrade idempotent. Ordinary member cannot approve or upgrade; inactive member denied; insufficient balance and wrong price rejected. PTS remained 1234. Rollback left zero fixture members and ledger entries.
- Hosted persistence test: committed synthetic award 100, contribution 80, upgrade 30; separate SQL request confirmed personal 20, treasury 50, building level II, PTS 1234. Treasury disabled before commit. Scoped cleanup verified zero synthetic members/ledger entries and all eight buildings at level I. This tests durability across database requests, not a server restart.
- Session SQL: valid session accepted, wrong account/hash and revoked session denied; rolled back.
- Actual HTTP probes from staging: all five endpoints returned 405 for GET, 403 for foreign origin; four write endpoints returned 401 for invalid Telegram data; read endpoint returned 400 for invalid body before auth. CORS response restricted to configured GitHub Pages origin. Positive signed Telegram HTTP and OPTIONS preflight remain unverified on hosted runtime.
- Scoped security audit passed. Supabase advisor reports informational RLS enabled/no policy (intentional service-role-only access); no new client access granted.

## Release blockers
- No verified PostgreSQL dump or restore test. Connected Supabase tools do not expose pg_dump or backup export; local execution environment has no network connection to project. Do not treat SQL row counts as a backup. Use Supabase CLI logical dump and verify restore separately; Storage files are not included in database backup.
- Actual Telegram iOS/Android WebView and signed hosted HTTP tests remain open. The feature branch client still targets production endpoints; do not enable flags or use it as an isolated staging frontend until a separately configured test client is available.
- Final production migration review, staged activation and production economy policy approval remain open. Test amounts/prices are not a production activation. Artwork explicitly deferred.

## Additional hosted staging checks
- Full progression: synthetic 4,440 fangs donated in one operation; all 32 upgrades across eight buildings reached level V. Replayed all 32 upgrade events and the donation; changed donation payload with same event ID rejected. Final personal and treasury balances zero, 33 treasury ledger entries and two personal ledger entries. Rollback verified all eight buildings at level I and empty ledger.
- Officer queue: designated officer could approve unique and decline joint rewards for the same evidence across single/compact reports. Duplicate decline was idempotent, awarding a declined reward and declining an awarded reward were rejected. Resolved reports removed from queue; blocked officer denied. Rollback verified empty ledger and decline table.
- Standalone staging UI generator: only test project endpoints, separate session/recovery storage namespaces, strict CSP, no full HQ scripts or production deployment. First CI build succeeded (17 files); existing mobile layout matrix passed 24 cases, economy job passed. New staging browser test failed because Playwright waitForFunction internally uses eval prohibited by CSP. Test polling corrected in c5960ce without relaxing CSP; rerun required.
- Manual backup/restore procedure recorded in MANUAL-BACKUP-GATE.md; no real dump created. Production inspected read-only and new economy remains absent.
