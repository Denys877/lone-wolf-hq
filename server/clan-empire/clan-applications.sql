BEGIN;
CREATE TABLE clan_empire.clan_applications (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 clan_id uuid NOT NULL REFERENCES clan_empire.clans(id),
 applicant_id uuid NOT NULL REFERENCES clan_empire.accounts(id),
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','declined','withdrawn','expired')),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 expires_at timestamptz NOT NULL DEFAULT (clock_timestamp()+interval '7 days'),
 resolved_at timestamptz,
 resolved_by uuid REFERENCES clan_empire.accounts(id),
 CHECK(expires_at>created_at),
 CHECK((status='pending' AND resolved_at IS NULL AND resolved_by IS NULL) OR (status<>'pending' AND resolved_at IS NOT NULL)),
 CHECK(status NOT IN ('accepted','declined') OR resolved_by IS NOT NULL)
);
CREATE UNIQUE INDEX clan_application_pending_unique ON clan_empire.clan_applications(clan_id,applicant_id) WHERE status='pending';
CREATE INDEX clan_application_inbox ON clan_empire.clan_applications(clan_id,status,expires_at);
ALTER TABLE clan_empire.clan_applications ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON clan_empire.clan_applications FROM PUBLIC,anon,authenticated,service_role;
COMMIT;
