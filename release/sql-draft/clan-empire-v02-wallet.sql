-- Disposable CI draft. No hosted deployment or runtime grants.
begin;
create table clan_empire.wallets(
 account_id uuid primary key references clan_empire.characters(account_id) on delete restrict,
 gold bigint not null default 0 check(gold between 0 and 9007199254740991),
 crystals bigint not null default 0 check(crystals between 0 and 9007199254740991)
);
create table clan_empire.wallet_events(
 account_id uuid not null references clan_empire.wallets(account_id) on delete restrict,
 event_key text not null check(char_length(event_key) between 1 and 128),
 gold_delta bigint not null check(gold_delta between -9007199254740991 and 9007199254740991),
 crystals_delta bigint not null check(crystals_delta between -9007199254740991 and 9007199254740991),
 gold_after bigint not null check(gold_after between 0 and 9007199254740991),
 crystals_after bigint not null check(crystals_after between 0 and 9007199254740991),
 created_at timestamptz not null default clock_timestamp(),
 primary key(account_id,event_key),
 check(gold_delta<>0 or crystals_delta<>0)
);
alter table clan_empire.wallets enable row level security;
alter table clan_empire.wallet_events enable row level security;
revoke all on clan_empire.wallets,clan_empire.wallet_events from public,anon,authenticated,service_role,clan_empire_runtime,clan_empire_hunt_runtime;
commit;
