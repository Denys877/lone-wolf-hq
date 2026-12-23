-- Private review draft; no hosted deployment or runtime grants.
begin;
create table clan_empire.character_chronicle(
 account_id uuid not null references clan_empire.characters(account_id) on delete cascade,
 event_key text not null check(char_length(event_key) between 1 and 128),
 event_type text not null check(event_type in ('hunt_win','hunt_loss','boss_win','boss_loss','level_up','title_unlock','craft','forge','achievement','quest_claim','daily_claim','equipment_equipped')),
 details jsonb not null default '{}'::jsonb check(jsonb_typeof(details)='object' and octet_length(details::text)<=4096),
 created_at timestamptz not null default clock_timestamp(),
 primary key(account_id,event_key)
);
create index character_chronicle_recent on clan_empire.character_chronicle(account_id,created_at desc,event_key desc);
alter table clan_empire.character_chronicle enable row level security;
revoke all on clan_empire.character_chronicle from public,anon,authenticated,service_role;
commit;
