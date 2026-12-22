-- Review-only. Independent RPG XP; existing HQ PTS and fangs untouched.
BEGIN;
CREATE TABLE clan_empire.clan_progression (
 clan_id uuid PRIMARY KEY REFERENCES clan_empire.clans(id),
 xp bigint NOT NULL DEFAULT 0 CHECK(xp BETWEEN 0 AND 9007199254740991),
 updated_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE TABLE clan_empire.clan_xp_events (
 clan_id uuid NOT NULL REFERENCES clan_empire.clans(id),
 event_key text NOT NULL CHECK(char_length(event_key) BETWEEN 1 AND 128),
 xp_delta bigint NOT NULL CHECK(xp_delta BETWEEN 1 AND 9007199254740991),
 xp_after bigint NOT NULL CHECK(xp_after BETWEEN 1 AND 9007199254740991),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(clan_id,event_key)
);
ALTER TABLE clan_empire.clan_progression ENABLE ROW LEVEL SECURITY;
ALTER TABLE clan_empire.clan_xp_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON clan_empire.clan_progression,clan_empire.clan_xp_events FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION clan_empire.award_clan_xp(p_clan uuid,p_key text,p_xp bigint)
RETURNS bigint LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE prior clan_empire.clan_xp_events%ROWTYPE; v_xp bigint;
BEGIN
 IF p_clan IS NULL OR p_key IS NULL OR char_length(p_key) NOT BETWEEN 1 AND 128 OR p_xp IS NULL OR p_xp NOT BETWEEN 1 AND 9007199254740991 THEN RAISE EXCEPTION 'invalid_clan_xp'; END IF;
 INSERT INTO clan_empire.clan_progression(clan_id) VALUES(p_clan) ON CONFLICT DO NOTHING;
 PERFORM 1 FROM clan_empire.clan_progression WHERE clan_id=p_clan FOR UPDATE;
 SELECT * INTO prior FROM clan_empire.clan_xp_events WHERE clan_id=p_clan AND event_key=p_key;
 IF FOUND THEN
  IF prior.xp_delta<>p_xp THEN RAISE EXCEPTION 'request_conflict'; END IF;
  RETURN prior.xp_after;
 END IF;
 UPDATE clan_empire.clan_progression SET xp=xp+p_xp,updated_at=clock_timestamp() WHERE clan_id=p_clan RETURNING xp INTO v_xp;
 INSERT INTO clan_empire.clan_xp_events(clan_id,event_key,xp_delta,xp_after) VALUES(p_clan,p_key,p_xp,v_xp);
 RETURN v_xp;
END;$fn$;
REVOKE ALL ON FUNCTION clan_empire.award_clan_xp(uuid,text,bigint) FROM PUBLIC,anon,authenticated,service_role;
COMMIT;
