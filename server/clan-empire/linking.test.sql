\set ON_ERROR_STOP on
begin;
set local role service_role;
do $$
declare a uuid; b uuid; c uuid; w text:='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'; w2 text:='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'; w3 text:='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
begin
  a:=clan_empire.register_verified_identity('telegram','222111','Link Wolf');
  if clan_empire.link_verified_identities('222111',w)<>a then raise exception 'link failed'; end if;
  if clan_empire.register_verified_identity('web',w,'Wrong name')<>a then raise exception 'web duplicate'; end if;
  if clan_empire.link_verified_identities('222111',w)<>a then raise exception 'link retry failed'; end if;
  if (select count(*) from clan_empire.identity_link_events where account_id=a)<>1 then raise exception 'duplicate audit'; end if;
  if (select nickname from clan_empire.characters where account_id=a)<>'Link Wolf' then raise exception 'character overwritten'; end if;
  begin
    perform clan_empire.link_verified_identities('222111',w2);
    raise exception 'provider replacement allowed';
  exception when unique_violation then null; end;
  b:=clan_empire.register_verified_identity('web',w2,'Web Wolf');
  begin
    perform clan_empire.link_verified_identities('222111',w2);
    raise exception 'account merge allowed';
  exception when unique_violation then null; end;
  c:=clan_empire.link_verified_identities('222112',w2);
  if c<>b then raise exception 'reverse link failed'; end if;
  if clan_empire.register_verified_identity('telegram','222112','Wrong name')<>b then raise exception 'telegram duplicate'; end if;
  begin
    perform clan_empire.link_verified_identities('222113',w3);
    raise exception 'implicit registration allowed';
  exception when invalid_parameter_value then null; end;
  begin
    perform clan_empire.link_verified_identities('0',w);
    raise exception 'invalid subject allowed';
  exception when invalid_parameter_value then null; end;
  begin
    delete from clan_empire.identity_link_events where account_id=a;
    raise exception 'audit deletion allowed';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$
begin
  if has_function_privilege('anon','clan_empire.link_verified_identities(text,text)','EXECUTE') or has_function_privilege('authenticated','clan_empire.link_verified_identities(text,text)','EXECUTE') then raise exception 'browser link allowed'; end if;
  if has_table_privilege('authenticated','clan_empire.identity_link_events','SELECT,INSERT,UPDATE,DELETE') then raise exception 'browser audit allowed'; end if;
  if not (select relrowsecurity from pg_class where oid='clan_empire.identity_link_events'::regclass) then raise exception 'audit RLS missing'; end if;
end $$;
rollback;
select 'identity linking, conflicts, idempotency, audit and permissions passed' as result;
