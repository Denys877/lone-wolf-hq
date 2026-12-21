\set ON_ERROR_STOP on
begin;
set local role service_role;
do $$
declare a uuid; h text:=repeat('a',64); w text:='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'; s uuid:='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'; other uuid:='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
begin
  a:=clan_empire.register_verified_identity('telegram','333111','Challenge Wolf');
  perform clan_empire.issue_link_challenge(h,w,s,'333111');
  begin
    perform clan_empire.confirm_link_challenge(h,w,other,'333111');
    raise exception 'wrong session accepted';
  exception when invalid_parameter_value then null; end;
  begin
    perform clan_empire.confirm_link_challenge(h,w,s,'333112');
    raise exception 'wrong telegram accepted';
  exception when invalid_parameter_value then null; end;
  if clan_empire.confirm_link_challenge(h,w,s,'333111')<>a then raise exception 'link failed'; end if;
  begin
    perform clan_empire.confirm_link_challenge(h,w,s,'333111');
    raise exception 'replay accepted';
  exception when invalid_parameter_value then null; end;
  if (select count(*) from clan_empire.identity_link_events where account_id=a)<>1 then raise exception 'bad audit count'; end if;
  for i in 1..4 loop
    perform clan_empire.issue_link_challenge(repeat(i::text,64),w,s,'333111');
  end loop;
  begin
    perform clan_empire.issue_link_challenge(repeat('f',64),w,s,'333111');
    raise exception 'rate limit failed';
  exception when invalid_parameter_value then null; end;
end $$;
reset role;
update clan_empire.link_challenges set issued_at=clock_timestamp()-interval '10 minutes',expires_at=clock_timestamp()-interval '5 minutes' where token_hash=repeat('1',64);
set local role service_role;
do $$ begin
  begin
    perform clan_empire.confirm_link_challenge(repeat('1',64),'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','333111');
    raise exception 'expired challenge accepted';
  exception when invalid_parameter_value then null; end;
end $$;
reset role;
do $$ begin
  if has_function_privilege('authenticated','clan_empire.confirm_link_challenge(text,text,uuid,text)','EXECUTE') or has_function_privilege('anon','clan_empire.issue_link_challenge(text,text,uuid,text)','EXECUTE') then raise exception 'browser RPC exposed'; end if;
  if has_table_privilege('authenticated','clan_empire.link_challenges','SELECT,INSERT,UPDATE,DELETE') then raise exception 'browser table exposed'; end if;
end $$;
rollback;
select 'challenge binding, expiry, replay, rate limit and ACL passed' as result;
