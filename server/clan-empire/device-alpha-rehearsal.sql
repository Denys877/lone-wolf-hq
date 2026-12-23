-- Synthetic accounts and proofs are rolled back; never run against HQ.
BEGIN;
SET LOCAL ROLE clan_empire_runtime;
SELECT clan_empire.register_verified_identity('telegram','990000000001','Test Black','black');
SELECT clan_empire.register_verified_identity('telegram','990000000002','Test Silver','silver');
DO $$
BEGIN
 IF clan_empire.issue_telegram_session(repeat('a',64),repeat('1',64),'990000000001',extract(epoch from clock_timestamp())::bigint) IS NULL OR
    clan_empire.issue_telegram_session(repeat('b',64),repeat('2',64),'990000000001',extract(epoch from clock_timestamp())::bigint) IS NULL OR
    clan_empire.issue_telegram_session(repeat('c',64),repeat('3',64),'990000000002',extract(epoch from clock_timestamp())::bigint) IS NULL THEN
   RAISE EXCEPTION 'synthetic sessions unavailable';
 END IF;
END $$;
RESET ROLE;
SET LOCAL ROLE clan_empire_snapshot_v2_runtime;
DO $$
DECLARE one jsonb; two jsonb; foreign_account jsonb;
BEGIN
 one := clan_empire.read_atomic_snapshot_v2(repeat('a',64),'990000000001');
 two := clan_empire.read_atomic_snapshot_v2(repeat('b',64),'990000000001');
 foreign_account := clan_empire.read_atomic_snapshot_v2(repeat('c',64),'990000000002');
 IF one IS NULL OR two IS NULL OR foreign_account IS NULL OR
    one->'character'->>'gameId' IS DISTINCT FROM two->'character'->>'gameId' OR
    one->'character'->>'gameId' IS NOT DISTINCT FROM foreign_account->'character'->>'gameId' OR
    clan_empire.read_atomic_snapshot_v2(repeat('a',64),'990000000002') IS NOT NULL THEN
   RAISE EXCEPTION 'account isolation failed';
 END IF;
END $$;
RESET ROLE;
SET LOCAL ROLE clan_empire_runtime;
SELECT clan_empire.revoke_telegram_session(repeat('a',64));
RESET ROLE;
SET LOCAL ROLE clan_empire_snapshot_v2_runtime;
DO $$ BEGIN
 IF clan_empire.read_atomic_snapshot_v2(repeat('a',64),'990000000001') IS NOT NULL OR
    clan_empire.read_atomic_snapshot_v2(repeat('b',64),'990000000001') IS NULL THEN
   RAISE EXCEPTION 'session revocation isolation failed';
 END IF;
END $$;
ROLLBACK;
