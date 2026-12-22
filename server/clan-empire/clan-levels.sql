-- Review-only. RPG thresholds provisional; legacy HQ remains independent.
BEGIN;
CREATE FUNCTION clan_empire.clan_level_for_xp(p_xp bigint)
RETURNS integer LANGUAGE sql IMMUTABLE STRICT SECURITY INVOKER SET search_path=pg_catalog AS $fn$
 SELECT CASE WHEN p_xp<0 THEN NULL WHEN p_xp>=250000 THEN 5 WHEN p_xp>=100000 THEN 4 WHEN p_xp>=50000 THEN 3 WHEN p_xp>=10000 THEN 2 ELSE 1 END;
$fn$;
CREATE FUNCTION clan_empire.read_clan_progression(p_actor uuid,p_clan uuid)
RETURNS TABLE(xp bigint,level integer,next_level_xp bigint)
LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE v_xp bigint; v_level integer;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM clan_empire.clan_members m WHERE m.account_id=p_actor AND m.clan_id=p_clan) THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 SELECT coalesce((SELECT p.xp FROM clan_empire.clan_progression p WHERE p.clan_id=p_clan),0) INTO v_xp;
 v_level:=clan_empire.clan_level_for_xp(v_xp);
 RETURN QUERY SELECT v_xp,v_level,CASE v_level WHEN 1 THEN 10000::bigint WHEN 2 THEN 50000::bigint WHEN 3 THEN 100000::bigint WHEN 4 THEN 250000::bigint ELSE NULL::bigint END;
END;$fn$;
REVOKE ALL ON FUNCTION clan_empire.clan_level_for_xp(bigint),clan_empire.read_clan_progression(uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
COMMIT;
