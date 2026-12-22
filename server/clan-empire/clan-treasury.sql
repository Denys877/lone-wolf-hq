-- Review-only; independent RPG gold, never existing HQ fangs.
BEGIN;
CREATE TABLE clan_empire.clan_treasuries (
 clan_id uuid PRIMARY KEY REFERENCES clan_empire.clans(id),
 gold bigint NOT NULL DEFAULT 0 CHECK(gold>=0),
 updated_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE TABLE clan_empire.clan_donations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 clan_id uuid NOT NULL REFERENCES clan_empire.clans(id),
 donor_id uuid NOT NULL REFERENCES clan_empire.accounts(id),
 request_id uuid NOT NULL,
 amount bigint NOT NULL CHECK(amount>0),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 UNIQUE(donor_id,request_id)
);
CREATE INDEX clan_donations_history ON clan_empire.clan_donations(clan_id,created_at DESC,id);
ALTER TABLE clan_empire.clan_treasuries ENABLE ROW LEVEL SECURITY;
ALTER TABLE clan_empire.clan_donations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON clan_empire.clan_treasuries,clan_empire.clan_donations FROM PUBLIC,anon,authenticated,service_role;
COMMIT;
