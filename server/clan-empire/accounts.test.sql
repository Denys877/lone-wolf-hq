\set ON_ERROR_STOP on
-- Run only against the disposable CI database. Fixtures are synthetic.
set role service_role;
do $$
declare a uuid; b uuid; c uuid; d uuid; r clan_empire.characters%rowtype;
begin
  a:=clan_empire.register_verified_identity('telegram','123456','Test Wolf');
  b:=clan_empire.register_verified_identity('telegram','123456','Different name');
  if a is distinct from b then raise exception 'duplicate account'; end if;
  select * into strict r from clan_empire.characters where account_id=a;
  if r.nickname<>'Test Wolf' or r.energy<>100 or r.health<>100 or r.total_xp<>0 or r.rules_version<>1 then raise exception 'bad initial state'; end if;
  c:=clan_empire.register_verified_identity('web','11111111-2222-4333-8444-555555555555','Test Wolf');
  d:=clan_empire.register_verified_identity('web','11111111-2222-4333-8444-555555555555',null);
  if c=a or c is distinct from d then raise exception 'identity separation failed'; end if;
  if (select count(distinct game_id) from clan_empire.accounts)<>2 then raise exception 'public game ID not unique'; end if;
  begin
    perform clan_empire.register_verified_identity('telegram','0001','Test Wolf');
    raise exception 'invalid telegram accepted';
  exception when invalid_parameter_value then null; end;
  begin
    perform clan_empire.register_verified_identity('telegram','9999999999999999','Test Wolf');
    raise exception 'out of range telegram accepted';
  exception when invalid_parameter_value then null; end;
  begin
    perform clan_empire.register_verified_identity('web','not-a-uuid','Test Wolf');
    raise exception 'invalid web identity accepted';
  exception when invalid_parameter_value then null; end;
  begin
    perform clan_empire.register_verified_identity('telegram','123457',' ');
    raise exception 'invalid nickname accepted';
  exception when invalid_parameter_value then null; end;
  if (select count(*) from clan_empire.accounts)<>2 then raise exception 'invalid registration left account'; end if;
  begin
    update clan_empire.characters set total_xp=10000 where account_id=a;
    raise exception 'service role can bypass progression';
  exception when insufficient_privilege then null; end;
  begin
    update clan_empire.rules set max_energy=200 where version=1;
    raise exception 'service role can edit rules';
  exception when insufficient_privilege then null; end;
  begin
    insert into clan_empire.identities(provider,subject,account_id) values('telegram','123456',c);
    raise exception 'duplicate identity accepted';
  exception when unique_violation then null; end;
end $$;
reset role;

-- Verify ACL and RLS for both browser roles, not just absence of policies.
do $$
declare r text; t text;
begin
  foreach r in array array['anon','authenticated'] loop
    if has_schema_privilege(r,'clan_empire','USAGE') then raise exception 'schema accessible to %',r; end if;
    if has_function_privilege(r,'clan_empire.register_verified_identity(text,text,text,text)','EXECUTE') then raise exception 'function accessible to %',r; end if;
    foreach t in array array['rules','accounts','identities','characters'] loop
      if has_table_privilege(r,'clan_empire.'||t,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') then raise exception 'table accessible to %',r; end if;
      if not (select relrowsecurity from pg_class where oid=('clan_empire.'||t)::regclass) then raise exception 'RLS missing for %',t; end if;
    end loop;
  end loop;
end $$;
set role authenticated;
do $$ begin
  begin
    perform clan_empire.register_verified_identity('telegram','999','Forged Wolf');
    raise exception 'browser RPC allowed';
  exception when insufficient_privilege then null; end;
  begin
    perform count(*) from clan_empire.accounts;
    raise exception 'browser read allowed';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
-- Test invalid state constraints with a fresh account to avoid unique-key interference.
do $$
declare a uuid;
begin
  insert into clan_empire.accounts default values returning id into a;
  begin
    insert into clan_empire.characters(account_id,nickname,rules_version,max_energy,energy,health) values(a,'Invalid Wolf',1,100,101,100);
    raise exception 'energy above cap accepted';
  exception when check_violation then null; end;
  begin
    insert into clan_empire.characters(account_id,nickname,rules_version,max_energy,energy,health,total_xp) values(a,'Invalid Wolf',1,100,100,100,-1);
    raise exception 'negative XP accepted';
  exception when check_violation then null; end;
  begin
    insert into clan_empire.characters(account_id,nickname,rules_version,max_energy,energy,health) values(a,'Invalid Wolf',1,100,-1,100);
    raise exception 'negative energy accepted';
  exception when check_violation then null; end;
  delete from clan_empire.accounts where id=a;
end $$;
select 'registration, state constraints, identity uniqueness and permissions passed' as result;
