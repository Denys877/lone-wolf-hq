BEGIN;
DO $test$
DECLARE a uuid; b uuid; cid uuid; r record; t record;
BEGIN
 FOR t IN SELECT * FROM (VALUES (0::bigint,1),(9999,1),(10000,2),(49999,2),(50000,3),(99999,3),(100000,4),(249999,4),(250000,5),(999999,5)) AS v(xp,level) LOOP
  IF clan_empire.clan_level_for_xp(t.xp) IS DISTINCT FROM t.level THEN RAISE EXCEPTION 'wrong level at %',t.xp; END IF;
 END LOOP;
 INSERT INTO clan_empire.accounts DEFAULT VALUES RETURNING id INTO a;
 INSERT INTO clan_empire.accounts DEFAULT VALUES RETURNING id INTO b;
 cid:=clan_empire.create_clan(a,'Fortress Level Pack');
 SELECT * INTO r FROM clan_empire.read_clan_progression(a,cid);
 IF r.xp<>0 OR r.level<>1 OR r.next_level_xp<>10000 THEN RAISE EXCEPTION 'initial progression'; END IF;
 PERFORM clan_empire.award_clan_xp(cid,'level-test:1',10000);
 SELECT * INTO r FROM clan_empire.read_clan_progression(a,cid);
 IF r.xp<>10000 OR r.level<>2 OR r.next_level_xp<>50000 THEN RAISE EXCEPTION 'level transition'; END IF;
 PERFORM clan_empire.award_clan_xp(cid,'level-test:2',240000);
 SELECT * INTO r FROM clan_empire.read_clan_progression(a,cid);
 IF r.xp<>250000 OR r.level<>5 OR r.next_level_xp IS NOT NULL THEN RAISE EXCEPTION 'max level'; END IF;
 BEGIN
  PERFORM clan_empire.read_clan_progression(b,cid);
  RAISE EXCEPTION 'outsider allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 IF has_function_privilege('authenticated','clan_empire.read_clan_progression(uuid,uuid)','EXECUTE') THEN RAISE EXCEPTION 'public execution'; END IF;
END;$test$;
ROLLBACK;
