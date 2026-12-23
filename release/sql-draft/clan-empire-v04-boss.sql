-- Draft only; apply after materials and wallet migrations in disposable database.
begin;
create table clan_empire.boss_receipts(
 account_id uuid not null references clan_empire.characters(account_id),
 request_id uuid not null,
 boss_id text not null check(boss_id in ('forest_guardian','blood_fang','cursed_werewolf','ancient_alpha','dark_lord')),
 result jsonb not null check(jsonb_typeof(result)='object'),
 created_at timestamptz not null default clock_timestamp(),
 primary key(account_id,request_id)
);
alter table clan_empire.boss_receipts enable row level security;
revoke all on clan_empire.boss_receipts from public,anon,authenticated,service_role,clan_empire_runtime,clan_empire_hunt_runtime;
commit;
