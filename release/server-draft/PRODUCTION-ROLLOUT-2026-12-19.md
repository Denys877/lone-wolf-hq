# Production rollout — 2026-12-19

Owner explicitly waived the verified PostgreSQL dump requirement. No full backup or restore test exists. No paid plan change. Artwork deferred.

## Installed
- Migration `estate_economy_production_disabled_18625ac`, additive, transaction with preflight and access audit. No existing PTS, upload or member rows modified.
- Five new Edge Functions version 1: estate-read, estate-upgrade, estate-treasury, profile-cosmetics, fang-review. Existing functions unchanged.
- Frontend read-only preview merged in PR #5, commit 7b0f21335216ace84e540c5fa7899f7c04813b83. Production Pages HTTP 200 confirmed new markup; all seven new JS/CSS assets HTTP 200.
- CI 50521358026: economy and mobile-layout both successful.
- Production service_role read test: 21/21 active member snapshots valid, 8 buildings at level I, 32 prices, zero personal ledger. Existing total PTS 2205, 23 members (21 active), 108 single and 41 compact reports unchanged across installation.
- Production invalid requests rejected; all five GET 405, invalid write POST 401, read POST with nonempty body 400. Public CORS/asset smoke workflow added, run 50522298189.
- Positive signed Telegram HTTP/device test not yet observed. Keep all write policies and frontend write flags disabled until this check succeeds. Never bypass Telegram HMAC or session verification.

## Activation procedure (NOT EXECUTED)
After positive signed estate-read HTTP and device check, review the initial price policy (30/75/150/300 per building, six cosmetic items 25–120) and the approved reward values (unique 5, joint 10). Set an explicit activation timestamp; no retroactive awards. Use a single transaction for policy enablement, verify the rows, then publish the frontend flags for treasury, cosmetics and fang review. Keep personal estate upgrade disabled: shared treasury is the sole funding route. No changes to existing PTS, ranks or reports. Do not insert synthetic awards into production.

```sql
-- Reference only. Execute only after the remaining gate is satisfied.
BEGIN;
UPDATE public.lw_fang_reward_policy
SET enabled=true, starts_at=now(), unique_amount=5, joint_amount=10
WHERE id AND NOT enabled AND starts_at IS NULL;
UPDATE lw_internal.treasury_control SET enabled=true WHERE id;
UPDATE lw_internal.cosmetic_control SET enabled=true WHERE id;
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM public.lw_fang_reward_policy WHERE id AND enabled AND starts_at IS NOT NULL AND unique_amount=5 AND joint_amount=10)
 OR NOT EXISTS (SELECT 1 FROM lw_internal.treasury_control WHERE id AND enabled)
 OR NOT EXISTS (SELECT 1 FROM lw_internal.cosmetic_control WHERE id AND enabled)
 THEN RAISE EXCEPTION 'activation_failed'; END IF;
END $$;
COMMIT;
```

Emergency pause: set all three server enabled columns false in one transaction (retain starts_at, prices, balances and ledger), then disable frontend write flags. Never delete ledger or reset building levels as a rollback. A pause is not a full database backup or restore.

## Activation executed
- Three signed estate-read POST requests returned HTTP 200 at 18:40 UTC. No 503 observed. Public smoke 50522298189 passed.
- Migration estate_economy_activate_treasury_only_20261219 committed at 18:49:14 UTC. Reward policy 5 unique / 10 joint, treasury and cosmetics enabled. Direct personal upgrade RPC execution revoked from service_role; treasury upgrade remains available. Staging privilege check passed before production.
- Production verified 21/21 initial snapshots and 2/2 command queues under service_role. 21 active members, 2205 PTS, 8 buildings level I, zero personal and treasury ledger entries at activation.
- Frontend activation commit 5d38e8f6d7d941bb3872cf724b4c772e70b7b226 enables treasury writes, cosmetic writes, command reward queue. Direct personal upgrades remain disabled.
- Existing report upload has no dedicated joint-match flag in its database schema; command can manually confirm joint match from evidence. This input enhancement is a separate follow-up, not part of this activation.
- No full backup, no paid plan, no synthetic production awards. First real reward/contribution/upgrade still needs observation.

## Reward recovery incident
- Report suffix f6582819 was approved, submitted 18:40:43 UTC, before original activation 18:49:14 UTC. Repeated POST returned 409. No claim existed.
- Guarded migration estate_reward_launch_boundary_single_report moved starts_at to that report's exact creation timestamp; interval contained only that compact report and zero single reports. No automatic award, no changes to PTS. Verified both authorized command queues contain pending unique reward.
- PR #6 merged f563de4440f3bacbef3690f9bfb43c186ff6fff9 after CI 50527499292 success. Client clears local recovery on definitive ineligible/already-awarded/already-declined conflicts, retains it on unknown/temporary/network failures. Actual retry remains to be verified by command.

- Production follow-up: published recovery cache version confirmed HTTP 200. At 19:37:09 UTC a real authorized POST succeeded; exactly one claim and one ledger credit of +5 for the affected report, recipient matched. 21 active members, 2250 total PTS. Incident resolved; no manual credit.
