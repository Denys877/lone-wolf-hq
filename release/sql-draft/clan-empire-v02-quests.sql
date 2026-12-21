begin;
create index hunt_receipts_account_created_idx on clan_empire.hunt_receipts(account_id,created_at);
create table clan_empire.quest_claims(
 account_id uuid not null references clan_empire.characters(account_id) on delete restrict,
 quest_id text not null check(quest_id in ('daily_hunts','daily_wins','weekly_hunts','weekly_wins')),
 period_start timestamptz not null,
 claimed_at timestamptz not null default clock_timestamp(),
 reward jsonb not null check(jsonb_typeof(reward)='object'),
 primary key(account_id,quest_id,period_start)
);
alter table clan_empire.quest_claims enable row level security;
revoke all on clan_empire.quest_claims from public,anon,authenticated,service_role,clan_empire_runtime,clan_empire_hunt_runtime;
create function clan_empire.quest_counts(p_account uuid,p_start timestamptz,p_end timestamptz)
returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('hunts',count(*),'wins',count(*) filter(where result->'victory'='true'::jsonb))
 from clan_empire.hunt_receipts where account_id=p_account and created_at>=p_start and created_at<p_end
$$;
revoke all on function clan_empire.quest_counts(uuid,timestamptz,timestamptz) from public,anon,authenticated,service_role,clan_empire_runtime,clan_empire_hunt_runtime;
commit;
