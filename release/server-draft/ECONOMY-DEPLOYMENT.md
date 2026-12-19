# Economy release checklist (staging only)

Do not deploy to the live HQ from this branch yet. All UI write flags remain false.

## New Edge Function entrypoints
| Slug | Entry point | Local modules |
|---|---|---|
| estate-read | estate-read-index.ts | estate-read-handler.mjs, telegram-auth.ts |
| estate-upgrade | estate-upgrade-index.ts | estate-upgrade-handler.mjs, estate-read-handler.mjs, telegram-auth.ts |
| fang-review | fang-review-index.ts | fang-review-handler.mjs, estate-read-handler.mjs, telegram-auth.ts |
| estate-treasury | estate-treasury-index.ts | estate-treasury-handler.mjs, estate-read-handler.mjs, telegram-auth.ts |
| profile-cosmetics | profile-cosmetics-index.ts | profile-cosmetics-handler.mjs, estate-read-handler.mjs, telegram-auth.ts |

Use the same existing server secrets (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, TELEGRAM_BOT_TOKEN). Never copy secrets to GitHub or the frontend. The browser sends signed Telegram initData and a device session token, not a Supabase user JWT. For these new functions only, configure verify_jwt=false **after** confirming the custom HMAC and session validation is included in the deployed bundle. Do not change any existing function configuration.

## Database
The SQL drafts intentionally roll back. CI installs them in disposable PostgreSQL 17 in workflow order. Do not apply a blanket rollback-to-commit substitution on production. Review a consolidated migration and actual default grants first. The new write RPCs are SECURITY INVOKER, restricted to service_role. That trusted role can insert ledger rows and mutate necessary new economy tables; no new Members write grant. Audit the earlier private definer wrappers for review rewards and personal upgrades separately before release. Their current private, service-role-only design uses custom Telegram identity rather than Supabase Auth; do not expose them to browser roles. The trusted role still has direct insert access to the new ledger; document and review this before activation.

## Acceptance gates
- Verify CI including competing purchase/donation, full award-to-shop-to-treasury lifecycle, actual HMAC tests, all five Deno entrypoints, and denied anonymous/authenticated RPC calls.
- Production postgres default public table ACLs include TRUNCATE, REFERENCES, TRIGGER and MAINTAIN for API roles. CI now reproduces these and audits all new tables/functions. No changes to production defaults.
- Verify actual Edge Function bundles in an isolated Supabase environment, including CORS, invalid HMAC, expired Telegram data, revoked session, disabled policy, and wrong price.
- Verify Telegram WebView on iOS/Android, including offline recovery, restart recovery for uncertain treasury transactions, and profile translations.
- Agree final fang reward amounts and catalog/building prices; keep PTS and existing screenshots independent.
- Command reward queue implemented; verify its behavior on a real Telegram device, including explicit irreversible declines and recovery after lost responses. Queue shows oldest 50 pending reports; resolving them reveals the next page.
- Artwork is optional for the first release by owner decision (2026-12-19); localized placeholders are acceptable. Require the complete inventory before declaring the art stage complete.
- Enable read-only flags first; then explicitly approved write flags in stages. If any gate fails, leave flags disabled. Never change existing screenshot upload code or existing PTS balances.

## Disposable installation package
Run `node release/build-estate-rehearsal.mjs <new-output-directory>` to assemble the thirteen ordered SQL drafts into one guarded transaction and copy the five Edge Function bundles with a SHA-256 manifest. This is a rehearsal package, not a production migration. It refuses databases other than `estate_release_test` and refuses reinstalling over an existing economy. CI creates a fresh disposable database, injects a failure before commit to check rollback, installs successfully, repeats the integrated lifecycle, and type-checks the packaged entrypoints. No production credentials are needed or included.

A separate Supabase development branch was not available at the time of this check. Do not create a billable branch or deploy to the live project just to run these tests. Actual Supabase Edge Runtime and Telegram device tests remain release gates. The final economy policy is outstanding. The 40 illustrations may be added after launch.

## Building illustrations
Use the 40 stable WebP paths from `js/estate-catalog.js`. Artwork is selected only by the validated server level. A missing file shows a localized placeholder, not a lower-level illustration. Recommended original art format: 4:3 landscape, 800×600 or larger, maximum 1 MiB per file. Run `node release/check-estate-art.mjs --require-all` before declaring the artwork complete; ordinary development CI allows missing files but rejects duplicate bytes, malformed containers and oversized files. Visually inspect all illustrations and confirm browser decoding on actual assets before replacing the placeholders.

## Production preflight (2026-12-19)
Read-only inspection: PostgreSQL 17.12, 21 active members, no existing lw_internal schema or fang ledger, required source table columns match the draft. The production database already contains unrelated lw_* tables and RPCs; scope the economy access audit to the five new public tables, eight new public RPC names, and the new private schema. Do not modify legacy grants. No separate Supabase development branch or verified database backup was available through the connected tools. Do not treat successful disposable CI as a verified live backup or Telegram device test. The owner waived only the artwork gate, not the remaining deployment checks.
