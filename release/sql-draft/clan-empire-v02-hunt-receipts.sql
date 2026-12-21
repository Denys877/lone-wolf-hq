-- Disposable database review draft only. No runtime grants until adapter audit.
begin;
create table clan_empire.hunt_receipts (
 account_id uuid not null references clan_empire.characters(account_id) on delete restrict,
 request_id uuid not null,
 enemy_id text not null check(enemy_id in ('forest_beast','wild_wolf','dark_hunter','pack_leader','ancient_predator')),
 result jsonb not null check(jsonb_typeof(result)='object' and octet_length(result::text)<=65536 and result->>'enemyId' is not null and result->>'enemyId'=enemy_id),
 created_at timestamptz not null default clock_timestamp(),
 primary key(account_id,request_id)
);
alter table clan_empire.hunt_receipts enable row level security;
revoke all on clan_empire.hunt_receipts from public,anon,authenticated,service_role,clan_empire_runtime;
commit;
