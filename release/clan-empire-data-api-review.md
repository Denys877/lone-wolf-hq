# Clan Empire — Data API feasibility, 24.12.2026

**Disabled design / local proof of concept only.** No deployment, no Auth user,
no database credentials, no changes to exposed schemas or projects.

Supabase [pg_net guidance](https://supabase.com/kb/troubleshooting/revoking-access-to-pg_net-objects-has-no-effect-0bbc16)
recommends Data API rather than adding direct-login roles. Existing test project
contains pg_net and two active network cron jobs; never disable them.
Read-only audit 24 Dec: 34 public HQ tables, no direct authenticated grants on
these tables, no authenticated/anon executable public SECURITY DEFINER functions,
no authenticated executable public functions. This is not a full hosted audit:
other schemas, Storage, auth, default privileges, API settings and new credentials
still require review. No HQ rows or network payloads inspected.

## Candidate architecture
Bot @LoneWolfClanEmpireTestBot -> separate Edge function (disabled) -> verified
Telegram session -> narrow Data API RPC. Use a single dedicated Supabase Auth
service identity with a regular scoped session, never project JWT signing keys,
postgres credentials, service_role or secret API key. Its access token stays
in the trusted backend. Do not expose the private clan_empire or net schema.
A separate RPC schema contains no tables; an RPC's non-login/non-bypass owner
can call existing snapshot v2 and read a private singleton allowed actor UUID.
The actor table starts empty; check auth.uid() against its UUID and authenticated
claim before calling the snapshot. Input is bound to the existing session hash
and Telegram subject; v2 function enforces revocation/account binding.

The draft is deliberately limited to read-only snapshot v2. SQL refuses any
database name other than disposable names. Local fixture uses synthetic
request.jwt.claims to simulate PostgREST identity, **not actual JWT verification**.
Transport adapter validates shape, disallows arbitrary queries, project,
service-role/secret key, rejects redirects, bounds response, no error leakage,
and refuses unapproved initialization. Unit tests use fake signed-looking
tokens and mocked HTTP; only a real Data API gateway can verify a signature.
No live token acquisition or endpoint exists.

## Next gates
1. Prove dedicated Auth actor can access only desired RPC using real gateway/RLS;
   test wrong JWT signatures, wrong audience, claims, expiry, revoked actor,
   session and account isolation. Deny direct table/network/HQ access. Verify
   no accidental public schema/default grants, service actor's Storage access,
   and no exposed net schema. No arbitrary SQL RPC, no global auth hook or
   token-signing credentials.
2. Design separate rate-limited transactional RPCs for login/register/revoke,
   training, shop, hunt, equipment, daily, craft and other mutations. Make all
   sensitive operations bound to verified session, use audited per-operation
   role, deny unauthorized actors, test concurrent retries. Do not use owner
   runtime for mutations; no fallback to direct DB or legacy endpoints.
3. Before any remote changes, obtain owner approval for exact test-only
   migrations/Auth identity/exposed RPC schema + Edge function and rollback,
   verify backup and actual privilege gates. No production config/bot, paid
   resources or HQ changes. Stage A remains OPEN.
4. Only after hosted synthetic tests and security audit, issue restricted
   Telegram HTTPS link and run physical iPhone/Android tests.

If the regular Auth actor's effective privileges or remote deployment model
cannot be made appropriately narrow without impacting HQ, abandon this
approach and use a separate PostgreSQL host.

## Real local gateway integration (CI queued)

Added a local PostgREST v14.17 container on the disposable GitHub Actions
network, bound only to loopback. Synthetic disposable authenticator and JWT
signing key; actual JWT signature, wrong audience/expiration, unauthorized
actor, session/account isolation, revoked session, and rejection of other
schemas tested by local HTTP requests. This is not Supabase's hosted gateway
or compatible with real secrets. All resources are ephemeral. Wait for CI.

## Closed account path (local draft, 24 Dec)

Previous CI [51477036570](https://github.com/Denys877/lone-wolf-hq/actions/runs/51477036570)
completed all three jobs successfully; account logs confirm both SQL snapshot
gate and actual local gateway denial checks. No hosted verification.

The new disposable SQL adds a second empty allowlist of Telegram tester IDs.
The trusted backend still must verify Telegram HMAC, and the dedicated Auth
actor is trusted to assert only verified allowed subjects. This is not a
per-player Supabase Auth identity. The runtime adapter is disabled by default,
has an explicit origin and subject gate, no login credentials for PostgreSQL,
and a fixed RPC set (login, session lookup, logout, register, read, limiter,
snapshot v2). Existing NOLOGIN runtime and snapshot owner retain limited
permissions. Registration locks its session and rechecks the allowed subject;
a separate session can read the same character. No game mutations are enabled.
Revoking the server actor or tester must deny subsequent calls; an in-flight
transaction may complete before revocation. Keep credentials server-only.
The mock transport tests and local subset passed 43/43; new SQL and real
gateway tests are queued, not verified until completed CI. Hosted actor
credential lifecycle, effective grants, Storage, ACL, HTTPS and mobile tests
are outstanding. No remote changes authorized or performed.

## Training — isolated opt-in draft

The account CI [51548311848](https://github.com/Denys877/lone-wolf-hq/actions/runs/51548311848) completed all three jobs. Logs confirm actual local PostgREST account registration, allowlists, independent sessions, replay and revocation tests. 486 rules tests passed. No hosted verification.

The new transaction uses `clan_empire_training_runtime` (NOLOGIN) and a private session-lock helper under the existing account role. The authenticated server actor is checked in SQL; the tester subject is derived from the session, and no account ID, XP, cost, clock or energy can be supplied. The session lock prevents logout from racing the transaction, and the character lock serializes independent sessions. XP, energy, request receipt and level/title achievements/chronicle records are committed together. Existing title thresholds and time-based energy restoration are reproduced in SQL; parity, low energy, rollback, replay, and restricted grants are covered by new CI fixtures, not yet verified by completed CI. The trusted actor is responsible for normal API rate limiting; no client holds its JWT. Training is separately opt-in and not connected to any endpoint/host. Other mutations remain disabled. Local Node subset 44/44, targeted Data API 7/7.

## Hunt calculation parity — private, no mutation

Training CI [51550479204](https://github.com/Denys877/lone-wolf-hq/actions/runs/51550479204) passed all three jobs. Completed logs confirm transactional training role, energy recovery, title/achievement, replay/rollback and actual PostgREST concurrent replay from two sessions, another account, revoked/wrong actor and malformed UUID denial. 487/487 rules; clan-sql also passed.

The next isolated draft is an internal immutable, invoker-rights hunt calculation helper, executable only by the existing restricted hunt role. It has no exposed route and no table writes. Compare the output, including rounds, energy/health clocks, XP, gold and materials, against the existing authoritative JS implementation across 407 deterministic inputs (181 outcomes, 226 expected denials). The JS fixture test passed; actual PostgreSQL parity awaits CI. A separate mutation transaction must load and lock trusted state, calculate equipment/forge bonuses, apply existing wallet/material and loot logic plus chronicle/achievement records, persist one immutable receipt, and commit atomically. Never expose a caller-controlled plan or skip rewards/loot to enable an incomplete hunt. No hosted change.
