-- Review-only; no live migration. Quest targets and rewards set by trusted server.
BEGIN;
CREATE TABLE clan_empire.clan_quests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 clan_id uuid NOT NULL REFERENCES clan_empire.clans(id),
 quest_key text NOT NULL CHECK(char_length(quest_key) BETWEEN 1 AND 100),
 starts_at timestamptz NOT NULL,
 ends_at timestamptz NOT NULL CHECK(ends_at>starts_at),
 target bigint NOT NULL CHECK(target BETWEEN 1 AND 2147483647),
 xp_reward bigint NOT NULL CHECK(xp_reward BETWEEN 1 AND 2147483647),
 progress bigint NOT NULL DEFAULT 0 CHECK(progress BETWEEN 0 AND target),
 completed_at timestamptz,
 CHECK((completed_at IS NOT NULL)=(progress=target)),
 UNIQUE(clan_id,quest_key,starts_at)
);
CREATE TABLE clan_empire.clan_quest_contributions (
 quest_id uuid NOT NULL REFERENCES clan_empire.clan_quests(id),
 account_id uuid NOT NULL REFERENCES clan_empire.accounts(id),
 event_key text NOT NULL CHECK(char_length(event_key) BETWEEN 1 AND 128),
 units bigint NOT NULL CHECK(units BETWEEN 1 AND 2147483647),
 credited_units bigint NOT NULL CHECK(credited_units BETWEEN 0 AND units),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(quest_id,event_key)
);
CREATE INDEX clan_quest_member_contributions ON clan_empire.clan_quest_contributions(quest_id,account_id);
ALTER TABLE clan_empire.clan_quests ENABLE ROW LEVEL SECURITY;
ALTER TABLE clan_empire.clan_quest_contributions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON clan_empire.clan_quests,clan_empire.clan_quest_contributions FROM PUBLIC,anon,authenticated,service_role;
COMMIT;
