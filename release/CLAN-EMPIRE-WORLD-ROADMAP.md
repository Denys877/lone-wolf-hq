# LONE WOLF: CLAN EMPIRE — World strategy amendment (2026-12-22)

Additive specification; supersedes sequencing only. Keep existing repository, stack, HQ/MLBB data, roles, PTS, fangs, streak, existing assets and all prior code. No paid services without approval. No production changes without backup and verified restore.

## Audit baseline
Branch feature/clan-empire-v0.1, commit 51c6a2d9d8db021d7c099017af62eb63794f92a1. CI runs 51089328367 and 51089328300 succeeded; building upgrade draft not covered by those runs. Read-only staging inspection: clan_empire contains accounts, characters, identities, identity_link_events, link_challenges, rate_windows, rules, telegram_sessions, all RLS enabled. Zero accounts, characters, identities and active sessions. Wallet, hunt receipts, inventory and clan drafts not installed in that schema. Telegram HMAC verification and character persistence code exist; edge-alpha allows only character read/register and session login/logout. Live end-to-end authentication and hunt persistence not verified.

## Revised architecture
One account ID, one character, one personal fortress; separate clan citadel. Preserve black werewolf/silver she-wolf, 100 levels, five appearance stages. Five tabs: Home, Character, Battles, Clan, World. Personal fortress buildings: citadel, barracks, mine, sawmill, walls, warehouse, altar. Each has level, server price, construction duration and effect. Preserve eight existing clan buildings separately.
Extend existing gold/crystal wallet ledger for wood, stone, provisions without duplicate balances; atomic server-owned resource operations, replay receipts, capacity and nonnegative checks. Server-owned production timestamps and construction completion. No direct client writes.
2D world: indexed integer coordinates, unique occupancy, bounded viewport queries, player/clan fortresses, resource nodes, neutral enemies, bosses, territories and marches. Relocation checks occupancy, territory, active attacks, cooldown and optional item atomically.
Armies: units reserved on dispatch, server departure/arrival/return timestamps, durable march state and combat receipts. Bounded recoverable worker with transaction locks and idempotent resolution; no browser timers as authority. March types attack, reinforce, gather, boss, raid.
Raids: authorized leader, target, assembly deadline, capacity, reserved participant units, combined strength, server resolution and one reward per participant. PvP: walls, defenders, character and clan bonuses, newbie shields, repeated attack limits, bounded losses and loot, reports. Territories, diplomacy, wars and seasons later. Original medieval wolf world, no copied Mafia City/Tyuryaga assets or interface.

## Order
1. Finish RPG: staging backup and restore rehearsal; inspect migration dependencies and grants; deploy closed alpha only after gates; real Telegram login/register/reopen, web linking, persistence, energy and server hunt, replay/foreign account denial, iOS/Android. Extend routes only after relevant migrations and restricted roles are verified.
2. Personal fortress: idempotent one-per-account provisioning, seven building types, server costs/time/effects, resource production. Existing accounts backfilled safely, no map yet.
3. World: lightweight 2D viewport, occupancy, objects, relocation.
4. Armies: reserve units, marches, arrival/return, reports, restart recovery.
5. Clans and raids: integrate existing clan drafts, historical HQ preservation, clan citadels and collective raids.
6. Wars and territories: attacks, defense, shields, territory control, alliances, seasons.

## First implementation gate
Do not create map or new live tables now. Prepare a staging-only migration inventory and backup/restore evidence; confirm runtime roles, endpoint allowlist, environment and real client access without revealing secrets. Verify a disposable account can register and reread the same character after session renewal, then install reviewed hunt/wallet prerequisites and verify one hunt persists XP/energy/reward and duplicate request cannot credit twice. No production deployment. Existing clan building drafts retained; their missing tests remain backlog. Balance, map size, march speed, cooldowns and monetization require later decisions.
