-- Draft only. Apply in disposable database after wallet mutation; no runtime grants.
begin;
create table clan_empire.daily_login_claims(
 account_id uuid not null references clan_empire.characters(account_id),
 login_day date not null,
 step integer not null check(step between 1 and 7),
 gold bigint not null check(gold in (10,15,20,25,30,40,60)),
 primary key(account_id,login_day)
);
alter table clan_empire.daily_login_claims enable row level security;
revoke all on clan_empire.daily_login_claims from public,anon,authenticated,service_role,clan_empire_runtime,clan_empire_hunt_runtime;
create function clan_empire.claim_daily_login(p_account uuid)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare d date; prior clan_empire.daily_login_claims%rowtype; n integer; g bigint;
begin
 perform 1 from clan_empire.characters where account_id=p_account for update;
 if not found then raise exception 'unknown_character'; end if;
 d:=(clock_timestamp() at time zone 'UTC')::date;
 select * into prior from clan_empire.daily_login_claims where account_id=p_account order by login_day desc limit 1;
 if found then
  if prior.login_day>d then raise exception 'invalid_login_state'; end if;
  if prior.login_day=d then return jsonb_build_object('alreadyClaimed',true,'day',d,'step',prior.step,'gold',prior.gold); end if;
  n:=case when prior.login_day=d-1 then prior.step%7+1 else 1 end;
 else n:=1;
 end if;
 g:=(array[10,15,20,25,30,40,60])[n];
 insert into clan_empire.daily_login_claims(account_id,login_day,step,gold) values(p_account,d,n,g);
 perform clan_empire.apply_wallet_event(p_account,'daily:'||(d-date '1970-01-01')::text,g,0);
 return jsonb_build_object('alreadyClaimed',false,'day',d,'step',n,'gold',g);
end $$;
revoke all on function clan_empire.claim_daily_login(uuid) from public,anon,authenticated,service_role,clan_empire_runtime,clan_empire_hunt_runtime;
commit;
