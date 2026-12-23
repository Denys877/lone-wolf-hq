-- Private draft. No runtime grants or hosted deployment.
begin;
create table clan_empire.character_achievement_events(
 account_id uuid not null references clan_empire.characters(account_id) on delete cascade,
 event_key text not null check(char_length(event_key) between 1 and 128),
 event_type text not null check(event_type in ('hunt_win','hunt_loss','equipment_equipped')),
 created_at timestamptz not null default now(),
 primary key(account_id,event_key)
);
create table clan_empire.character_achievements(
 account_id uuid not null references clan_empire.characters(account_id) on delete cascade,
 achievement_id text not null check(achievement_id in ('first_win','ten_wins','level_10','first_equipment','hundred_wins','level_25','level_50','level_100')),
 unlocked_at timestamptz not null default now(),
 primary key(account_id,achievement_id)
);
alter table clan_empire.character_achievement_events enable row level security;
alter table clan_empire.character_achievements enable row level security;
revoke all on clan_empire.character_achievement_events,clan_empire.character_achievements from public,anon,authenticated,service_role;
commit;
