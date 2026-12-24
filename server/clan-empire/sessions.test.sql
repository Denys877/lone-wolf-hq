\set ON_ERROR_STOP on
begin;
set local role service_role;
do $$
declare n bigint:=floor(extract(epoch from clock_timestamp())); e timestamptz;
begin
 e:=clan_empire.issue_telegram_session(repeat('a',64),repeat('b',64),'123456',n);
 if e is null or e<clock_timestamp()+interval '7 hours 59 minutes' then raise exception 'session expiry'; end if;
 if clan_empire.read_telegram_session(repeat('a',64)) is distinct from '123456' then raise exception 'session identity'; end if;
 if clan_empire.issue_telegram_session(repeat('c',64),repeat('b',64),'123456',n) is not null then raise exception 'replay allowed'; end if;
 perform clan_empire.revoke_telegram_session(repeat('a',64));
 if clan_empire.read_telegram_session(repeat('a',64)) is not null then raise exception 'revoked session accepted'; end if;
 if clan_empire.issue_telegram_session(repeat('c',64),repeat('b',64),'123456',n) is not null then raise exception 'replay after logout'; end if;
 if clan_empire.issue_telegram_session(repeat('c',64),repeat('d',64),'123456',n-301) is not null then raise exception 'stale proof accepted'; end if;
 for i in 1..4 loop
  if clan_empire.issue_telegram_session(lpad(i::text,64,'0'),lpad((i+10)::text,64,'0'),'123456',n) is null then raise exception 'unexpected session limit'; end if;
 end loop;
 if clan_empire.issue_telegram_session(repeat('e',64),repeat('f',64),'123456',n) is not null then raise exception 'session rate limit failed'; end if;
 -- Isolate the active cap from the issuance window using older live sessions.
 insert into clan_empire.telegram_sessions
 select md5('token'||i)||md5('fixture'||i),md5('proof'||i)||md5('fixture'||i),
        '654321',t,t+interval '8 hours',null
 from generate_series(1,5) i cross join (select clock_timestamp()-interval '11 minutes' as t) x;
 if clan_empire.issue_telegram_session(repeat('7',64),repeat('6',64),'654321',n) is not null then
  raise exception 'sixth active session accepted';
 end if;
 perform clan_empire.revoke_telegram_session(md5('token1')||md5('fixture1'));
 if clan_empire.issue_telegram_session(repeat('7',64),repeat('6',64),'654321',n) is null then
  raise exception 'fresh login blocked after releasing active slot';
 end if;
 if clan_empire.read_telegram_session(md5('token2')||md5('fixture2')) is distinct from '654321' then
  raise exception 'unrelated session revoked';
 end if;
 insert into clan_empire.telegram_sessions select repeat('9',64),repeat('8',64),'987654',t,t+interval '8 hours',null from (select clock_timestamp()-interval '9 hours' as t) x;
 if clan_empire.read_telegram_session(repeat('9',64)) is not null then raise exception 'expired session accepted'; end if;
end $$;
-- Expired fixture with exact timestamp relation.
reset role;
do $$ begin
 if has_table_privilege('authenticated','clan_empire.telegram_sessions','SELECT') or has_function_privilege('anon','clan_empire.read_telegram_session(text)','EXECUTE') then raise exception 'public session access'; end if;
end $$;
rollback;
