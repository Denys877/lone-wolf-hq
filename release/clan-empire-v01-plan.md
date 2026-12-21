# Clan Empire 0.1 — architecture and integration plan
Audit baseline: main b652d607cb790e2c69f8bc1997ab3939089861f3 (Add estate development tree). Read-only audit; no production DB or deployed function changes.

## Verified
- Static HTML/CSS/JavaScript client: index.html loads js/core.js, js/main.js, js/profile.js, js/multi-session.js and estate modules. No root package.json. Preserve existing entrypoint.
- Supabase PostgreSQL 17 and Deno Edge Functions. mini-app-api v44 validates Telegram initData HMAC SHA-256 and auth_date (1 hour); looks up active Members by telegram_id. multi-session-api v2 also requires an active Member. Existing routes are not general game registration.
- Production Members: 23 rows, 21 active, 19 active linked to Telegram; unique telegram_id constraint; zero duplicate active Telegram groups. auth.users count 0. No automatic matching by nickname or MLBB ID.
- Existing MLBB identity (13 rows), points_history (222 rows), estate levels (8 rows), fang ledger, streak days and legacy rank constraints must remain unchanged.
- Separate lone-wolf-hq-test project exists; its schema and data differ from production. Do not treat it as a verified backup. No backup/restore test performed.

## Proposed integration
1. Keep the existing HQ as legacy module. Add an independent game account UUID, unique public game ID, and identity mapping. A verified Telegram identity and verified website identity can map to one game account; link only with proof of control of both identities and a transactional unique constraint. No automatic merging by name. Existing Member ID is an optional unique legacy link. Unlinked members require manual verification. Do not change legacy Members or MLBB records.
2. Before any DB migration: inventory grants/RLS and deployed function dependencies, create and verify backup/restore in isolated staging, check schema drift. Use additive versioned migrations, isolated tables, deny direct client writes to XP/energy/currencies, and server-side authorization. Confirm the web authentication and linking flow before deployment.
3. Build registration/profile endpoint with Telegram server verification and independent website sign-in (Supabase Auth candidate, not yet implemented). Use server-derived account identity, transactionally create one character, handle repeated and concurrent requests, and preserve legacy membership. Admin rights separate from game/clan ranks.
4. Persist XP, energy, energy timestamp and versioned rules. Apply XP and energy in transactions with row locking and unique operation IDs; use trusted server time and server-owned rewards. The pure rules module in this branch is a reference implementation, not a deployed API.
5. Add character UI behind a disabled-by-default feature flag, use existing visual assets and RU/UK/EN localization. Test browser and Telegram, mobile safe areas, refresh, account linking, invalid requests, concurrent writes, legacy regression and restore.
6. Only after 0.1 acceptance: hunting and quests (0.2); clans (0.3); fortress (0.4); PvP and wars (0.5); world map and seasons (1.0). Existing PTS/fangs remain distinct from new XP/gold/crystals until an explicit economic decision. Existing eight buildings remain; new building mappings require agreement.

## Rules prototype
Defaults: 100 energy, 1 per 5 minutes, hunt 10, PvP 15, training 5. Proposed, not approved balance: XP thresholds 100 * level * (level - 1) / 2, level cap 100, base HP 100 / strength 10 / defense 5 / endurance 10, increments 10/2/1/1. No offline energy banking at cap. No DB writes or API calls in this module.
Run: node --test server/clan-empire/rules.test.mjs
Do not expose grantExperience or spendEnergy as unauthenticated API methods. Rules and timestamps must never be accepted from the browser. Rule changes require explicit migration/version policy.
