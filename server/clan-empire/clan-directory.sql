-- Review-only; expose through authenticated server endpoint.
BEGIN;
CREATE FUNCTION clan_empire.search_clans(p_query text DEFAULT '',p_limit integer DEFAULT 20,p_offset integer DEFAULT 0)
RETURNS TABLE(clan_id uuid,name text,description text,member_count bigint,historical boolean)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path=pg_catalog AS $fn$
 SELECT c.id,c.name,c.description,
 (SELECT count(*) FROM clan_empire.clan_members m WHERE m.clan_id=c.id),c.historical
 FROM clan_empire.clans c
 WHERE strpos(c.name_key,lower(normalize(left(btrim(coalesce(p_query,'')),100),NFKC)))>0
 ORDER BY c.name_key,c.id
 LIMIT greatest(1,least(coalesce(p_limit,20),50))
 OFFSET greatest(0,least(coalesce(p_offset,0),10000));
$fn$;
REVOKE ALL ON FUNCTION clan_empire.search_clans(text,integer,integer) FROM PUBLIC,anon,authenticated,service_role;
COMMIT;
