-- Run only in disposable CI after daily login draft and dependencies.
begin;
do $$
declare a uuid; b uuid; r jsonb; d date;
begin
 a:=clan_empire.register_verified_identity('telegram','987654351','Daily A','black');
 b:=clan_empire.register_verified_identity('telegram','987654352','Daily B','silver');
 d:=(clock_timestamp() at time zone 'UTC')::date;
 r:=clan_empire.claim_daily_login(a);
 if r->'alreadyClaimed' is distinct from 'false'::jsonb or r->>'gold' is distinct from '10' then raise exception 'first claim failed'; end if;
 r:=clan_empire.claim_daily_login(a);
 if r->'alreadyClaimed' is distinct from 'true'::jsonb then raise exception 'replay failed'; end if;
 if (select gold from clan_empire.wallets where account_id=a) is distinct from 10::bigint then raise exception 'duplicate reward'; end if;
 if exists(select 1 from clan_empire.daily_login_claims where account_id=b) then raise exception 'cross account claim'; end if;
 insert into clan_empire.daily_login_claims(account_id,login_day,step,gold) values(b,d-1,6,40);
 r:=clan_empire.claim_daily_login(b);
 if r->>'step' is distinct from '7' or r->>'gold' is distinct from '60' then raise exception 'streak failed'; end if;
 if has_function_privilege('authenticated','clan_empire.claim_daily_login(uuid)','EXECUTE') or has_table_privilege('anon','clan_empire.daily_login_claims','SELECT') then raise exception 'public access'; end if;
end $$;
rollback;
