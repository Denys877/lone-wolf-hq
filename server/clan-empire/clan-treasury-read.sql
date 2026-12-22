-- Review-only; actor must be resolved from verified server session.
BEGIN;
CREATE FUNCTION clan_empire.read_clan_treasury(p_actor uuid,p_clan uuid)
RETURNS bigint LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path=pg_catalog AS $fn$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM clan_empire.clan_members WHERE account_id=p_actor AND clan_id=p_clan) THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 RETURN coalesce((SELECT gold FROM clan_empire.clan_treasuries WHERE clan_id=p_clan),0);
END;$fn$;
CREATE FUNCTION clan_empire.read_clan_donations(p_actor uuid,p_clan uuid,p_limit integer DEFAULT 20,p_offset integer DEFAULT 0)
RETURNS TABLE(donation_id uuid,donor_id uuid,amount bigint,created_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path=pg_catalog AS $fn$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM clan_empire.clan_members WHERE account_id=p_actor AND clan_id=p_clan) THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 IF p_limit IS NULL OR p_limit NOT BETWEEN 1 AND 50 OR p_offset IS NULL OR p_offset NOT BETWEEN 0 AND 10000 THEN RAISE EXCEPTION 'invalid_pagination'; END IF;
 RETURN QUERY SELECT d.id,d.donor_id,d.amount,d.created_at FROM clan_empire.clan_donations d WHERE d.clan_id=p_clan ORDER BY d.created_at DESC,d.id DESC LIMIT p_limit OFFSET p_offset;
END;$fn$;
REVOKE ALL ON FUNCTION clan_empire.read_clan_treasury(uuid,uuid),clan_empire.read_clan_donations(uuid,uuid,integer,integer) FROM PUBLIC,anon,authenticated,service_role;
COMMIT;
