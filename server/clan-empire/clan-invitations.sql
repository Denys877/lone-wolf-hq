-- Review-only; requires clan-storage.sql.
BEGIN;
CREATE TABLE clan_empire.clan_invitations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 clan_id uuid NOT NULL REFERENCES clan_empire.clans(id),
 inviter_id uuid NOT NULL REFERENCES clan_empire.accounts(id),
 invitee_id uuid NOT NULL REFERENCES clan_empire.accounts(id),
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','declined','cancelled','expired')),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 expires_at timestamptz NOT NULL DEFAULT (clock_timestamp()+interval '72 hours'),
 resolved_at timestamptz,
 CHECK(inviter_id<>invitee_id),
 CHECK(expires_at>created_at),
 CHECK((status='pending' AND resolved_at IS NULL) OR (status<>'pending' AND resolved_at IS NOT NULL))
);
CREATE UNIQUE INDEX clan_invitation_pending_unique ON clan_empire.clan_invitations(clan_id,invitee_id) WHERE status='pending';
CREATE INDEX clan_invitation_inbox ON clan_empire.clan_invitations(invitee_id,status,expires_at);
ALTER TABLE clan_empire.clan_invitations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON clan_empire.clan_invitations FROM PUBLIC,anon,authenticated,service_role;
COMMIT;
