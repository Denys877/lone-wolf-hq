begin;
do $$
declare a uuid; b uuid; before_xp bigint; r jsonb; s timestamptz;
begin
 a:=clan_empire.register_verified_identity('telegram','987654341','Claim A','black');
 b:=clan_empire.register_verified_identity('telegram','987654342','Claim B','silver');
 s:=date_trunc('day',clock_timestamp() at time zone 'UTC') at time zone 'UTC';
 select total_xp into before_xp from clan_empire.characters where account_id=a;
 begin
 perform clan_empire.claim_quest(a,'daily_hunts');
 raise exception 'unexpected_success';
 exception when raise_exception then
 if sqlerrm<>'quest_incomplete' then raise; end if;
 end;
 insert into clan_empire.hunt_receipts(account_id,request_id,enemy_id,result,created_at)
 select a,gen_random_uuid(),'forest_beast','{"enemyId":"forest_beast","victory":true}'::jsonb,s from generate_series(1,3);
 r:=clan_empire.claim_quest(a,'daily_hunts');
 if r->'alreadyClaimed' is distinct from 'false'::jsonb then raise exception 'first claim failed'; end if;
 r:=clan_empire.claim_quest(a,'daily_hunts');
 if r->'alreadyClaimed' is distinct from 'true'::jsonb then raise exception 'retry failed'; end if;
 if (select gold from clan_empire.wallets where account_id=a) is distinct from 15::bigint then raise exception 'incorrect gold'; end if;
 if (select total_xp from clan_empire.characters where account_id=a) is distinct from before_xp+30 then raise exception 'incorrect xp'; end if;
 if (select count(*) from clan_empire.quest_claims where account_id=a)<>1 then raise exception 'duplicate claim'; end if;
 begin
 perform clan_empire.claim_quest(b,'daily_hunts');
 raise exception 'unexpected_success';
 exception when raise_exception then
 if sqlerrm<>'quest_incomplete' then raise; end if;
 end;
 if has_function_privilege('authenticated','clan_empire.claim_quest(uuid,text)','EXECUTE') then raise exception 'browser execution'; end if;
 -- Force wallet overflow and verify that neither claim nor XP survives.
 update clan_empire.wallets set gold=9007199254740991 where account_id=a;
 begin
 perform clan_empire.claim_quest(a,'daily_wins');
 raise exception 'unexpected_success';
 exception when check_violation then null;
 end;
 if exists(select 1 from clan_empire.quest_claims where account_id=a and quest_id='daily_wins') then raise exception 'claim survived rollback'; end if;
 if (select total_xp from clan_empire.characters where account_id=a) is distinct from before_xp+30 then raise exception 'xp survived rollback'; end if;
 if (select gold from clan_empire.wallets where account_id=a) is distinct from 9007199254740991::bigint then raise exception 'wallet changed on failure'; end if;
 if exists(select 1 from clan_empire.wallet_events where account_id=a and event_key like 'quest:daily_wins:%') then raise exception 'wallet event survived rollback'; end if;
end $$;
rollback;
