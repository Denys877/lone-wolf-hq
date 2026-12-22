-- Review-only SQL; not an applied migration. No existing HQ objects changed.
BEGIN;
CREATE TABLE clan_empire.clans (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 name text NOT NULL CHECK (char_length(name) BETWEEN 3 AND 32 AND name = btrim(name)),
 name_key text GENERATED ALWAYS AS (lower(normalize(name, NFKC))) STORED UNIQUE,
 description text NOT NULL DEFAULT '' CHECK (char_length(description)<=500),
 leader_id uuid NOT NULL REFERENCES clan_empire.accounts(id),
 leader_role text GENERATED ALWAYS AS ('leader'::text) STORED,
 historical boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 CHECK (historical OR regexp_replace(lower(normalize(name,NFKC)), '[ _-]', '', 'g') <> 'lonewolf')
);
CREATE UNIQUE INDEX clans_single_historical ON clan_empire.clans(historical) WHERE historical;
CREATE TABLE clan_empire.clan_members (
 account_id uuid PRIMARY KEY REFERENCES clan_empire.accounts(id),
 clan_id uuid NOT NULL REFERENCES clan_empire.clans(id),
 role text NOT NULL CHECK (role IN ('leader','officer','member')),
 joined_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 UNIQUE(clan_id,account_id,role)
);
CREATE UNIQUE INDEX clan_members_single_leader ON clan_empire.clan_members(clan_id) WHERE role='leader';
CREATE INDEX clan_members_clan_idx ON clan_empire.clan_members(clan_id);
ALTER TABLE clan_empire.clans ADD CONSTRAINT clan_leader_membership
 FOREIGN KEY(id,leader_id,leader_role) REFERENCES clan_empire.clan_members(clan_id,account_id,role)
 DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE clan_empire.clans ENABLE ROW LEVEL SECURITY;
ALTER TABLE clan_empire.clan_members ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON clan_empire.clans,clan_empire.clan_members FROM PUBLIC,anon,authenticated,service_role;
COMMIT;
