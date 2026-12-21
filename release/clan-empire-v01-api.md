# Character API integration draft
- POST /v1/character/read and /v1/character/register, exact HTTPS origin allowlist, JSON only, 64 KiB body limit, no cookies or URL credentials, no-store, strict field allowlist, trusted rate-key and mandatory rate-limit adapter. No public endpoint deployed.
- Parameterized private SQL store calls existing register/read functions. The caller cannot select a subject or account ID. HTTP error responses do not leak credentials or SQL errors.
- Integration CI uses a disposable PostgreSQL 17 container, synthetic signed Telegram initData, and the real service/SQL functions. The psql transport is deliberately CI-only; production needs a parameterized driver, dedicated DB credentials, request timeouts, shared rate limiting and real session checks.
- No live web Auth, session issuance, cross-device pairing, browser client integration, or hosted migration. Do not copy Telegram proof or web tokens across devices. The UI remains explicitly demo-only. The backup gate remains.
- Test: node --test server/clan-empire/*.test.mjs; the integration runs in accounts-ci.sh after synthetic backup/restore assertions.
