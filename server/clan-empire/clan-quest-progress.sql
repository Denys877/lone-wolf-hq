-- Internal trusted event consumer only; never expose arbitrary units to clients.
BEGIN;
CREATE FUNCTION clan_empire.credit_clan_quest(p_quest uuid,p_account uuid,p_event text,p_units bigint)
RETURNS bigint LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE q clan_empire.clan_quests%ROWTYPE; prior clan_empire.clan_quest_contributions%ROWTYPE; credited bigint; v_now timestamptz;
BEGIN
 IF p_quest IS NULL OR p_account IS NULL OR p_event IS NULL OR char_length(p_event) NOT BETWEEN 1 AND 128 OR p_units IS NULL OR p_units NOT BETWEEN 1 AND 2147483647 THEN RAISE EXCEPTION 'invalid_contribution'; END IF;
 SELECT * INTO q FROM clan_empire.clan_quests WHERE id=p_quest FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'quest_not_found'; END IF;
 SELECT * INTO prior FROM clan_empire.clan_quest_contributions WHERE quest_id=p_quest AND event_key=p_event;
 IF FOUND THEN
  IF prior.account_id<>p_account OR prior.units<>p_units THEN RAISE EXCEPTION 'request_conflict'; END IF;
  RETURN q.progress;
 END IF;
 PERFORM 1 FROM clan_empire.clan_members WHERE account_id=p_account AND clan_id=q.clan_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 v_now:=clock_timestamp();
 IF v_now<q.starts_at OR v_now>=q.ends_at THEN RAISE EXCEPTION 'quest_inactive'; END IF;
 IF q.completed_at IS NOT NULL THEN RETURN q.progress; END IF;
 credited:=least(p_units,q.target-q.progress);
 INSERT INTO clan_empire.clan_quest_contributions(quest_id,account_id,event_key,units,credited_units) VALUES(p_quest,p_account,p_event,p_units,credited);
 UPDATE clan_empire.clan_quests SET progress=q.progress+credited,completed_at=CASE WHEN q.progress+credited=q.target THEN v_now ELSE NULL END WHERE id=p_quest RETURNING * INTO q;
 IF q.completed_at IS NOT NULL THEN
  PERFORM clan_empire.award_clan_xp(q.clan_id,'clan-quest:'||q.id::text,q.xp_reward);
 END IF;
 RETURN q.progress;
END;$fn$;
REVOKE ALL ON FUNCTION clan_empire.credit_clan_quest(uuid,uuid,text,bigint) FROM PUBLIC,anon,authenticated,service_role;
COMMIT;
