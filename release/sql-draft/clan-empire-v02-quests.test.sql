begin;
do $$
declare a uuid; b uuid; s timestamptz:='2026-12-21 00:00:00+00'; e timestamptz:='2026-12-22 00:00:00+00';
begin
 a:=clan_empire.register_verified_identity('telegram','987654337','Quest A','black');
 b:=clan_empire.register_verified_identity('telegram','987654338','Quest B','silver');
 insert into clan_empire.hunt_receipts(account_id,request_id,enemy_id,result,created_at) values
 (a,gen_random_uuid(),'forest_beast','{"enemyId":"forest_beast","victory":true}',s),
 (a,gen_random_uuid(),'forest_beast','{"enemyId":"forest_beast","victory":false}',s+interval '1 hour'),
 (a,gen_random_uuid(),'forest_beast','{"enemyId":"forest_beast","victory":true}',e),
 (b,gen_random_uuid(),'forest_beast','{"enemyId":"forest_beast","victory":true}',s);
 if clan_empire.quest_counts(a,s,e) is distinct from '{"hunts":2,"wins":1}'::jsonb then raise exception 'incorrect quest counts'; end if;
 insert into clan_empire.quest_claims(account_id,quest_id,period_start,reward) values(a,'daily_hunts',s,'{"gold":15}');
 begin
 insert into clan_empire.quest_claims(account_id,quest_id,period_start,reward) values(a,'daily_hunts',s,'{"gold":15}');
 raise exception 'duplicate claim accepted';
 exception when unique_violation then null; end;
 if has_function_privilege('authenticated','clan_empire.quest_counts(uuid,timestamptz,timestamptz)','EXECUTE') then raise exception 'browser execution'; end if;
end $$;
rollback;
