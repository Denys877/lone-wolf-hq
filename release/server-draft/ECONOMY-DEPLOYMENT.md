# Economy release checklist (staging only)

Do not deploy to the live HQ from this branch yet. All UI write flags remain false.

## New Edge Function entrypoints
| Slug | Entry point | Local modules |
|---|---|---|
| estate-read | estate-read-index.ts | estate-read-handler.mjs, telegram-auth.ts |
| estate-treasury | estate-treasury-index.ts | estate-treasury-handler.mjs, estate-read-handler.mjs, telegram-auth.ts |
| profile-cosmetics | profile-cosmetics-index.ts | profile-cosmetics-handler.mjs, estate-read-handler.mjs, telegram-auth.ts |

Use the same existing server secrets (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, TELEGRAM_BOT_TOKEN). Never copy secrets to GitHub or the frontend. The browser sends signed Telegram initData and a device session token, not a Supabase user JWT. For these new functions only, configure verify_jwt=false **after** confirming the custom HMAC and session validation is included in the deployed bundle. Do not change any existing function configuration.

## Database
The SQL drafts intentionally roll back. CI installs them in disposable PostgreSQL 17 in workflow order. Do not apply a blanket rollback-to-commit substitution on production. Review a consolidated migration and actual default grants first. The new write RPCs are SECURITY INVOKER, restricted to service_role. That trusted role can insert ledger rows and mutate necessary new economy tables; no new Members write grant. Audit the earlier private definer wrappers for review rewards and personal upgrades separately before release.

## Acceptance gates
- Verify CI including competing purchase/donation and denied anonymous/authenticated RPC calls.
- Verify actual Edge Function bundles in an isolated Supabase environment, including CORS, invalid HMAC, expired Telegram data, revoked session, disabled policy, and wrong price.
- Verify Telegram WebView on iOS/Android, including offline recovery, restart recovery for uncertain treasury transactions, and profile translations.
- Agree final fang reward amounts and catalog/building prices; keep PTS and existing screenshots independent.
- Add recovery queue for approved match rewards, and verify all forty building assets before enabling the estate view.
- Enable read-only flags first; then explicitly approved write flags in stages. If any gate fails, leave flags disabled. Never change existing screenshot upload code or existing PTS balances.
