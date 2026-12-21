begin;
-- Synthetic only. Runtime is not a superuser or a browser role.
do $$ begin
 if exists(select 1 from pg_roles where rolname='clan_empire_runtime' and (rolsuper or rolbypassrls or rolcanlogin or rolcreaterole or rolcreatedb)) then raise exception 'unsafe role'; end if;
 if pg_has_role('anon','clan_empire_runtime','member') or pg_has_role('authenticated','clan_empire_runtime','member') then raise exception 'browser membership'; end if;
 if has_table_privilege('clan_empire_runtime','public."Members"','SELECT') or has_table_privilege('clan_empire_runtime','clan_empire.characters','UPDATE') or has_table_privilege('clan_empire_runtime','clan_empire.rules','INSERT') then raise exception 'excess grants'; end if;
 if has_function_privilege('clan_empire_runtime','clan_empire.link_verified_identities(text,text)','EXECUTE') or has_function_privilege('anon','clan_empire.consume_rate_limit(text)','EXECUTE') or has_function_privilege('authenticated','clan_empire.consume_rate_limit(text)','EXECUTE') then raise exception 'excess execute'; end if;
end $$;
set local role clan_empire_runtime;
do $$ declare a uuid; t timestamptz; i integer; k text:=repeat('a',64); begin
 a:=clan_empire.register_verified_identity('telegram','987699','Runtime Wolf','silver');
 if a is null or clan_empire.read_verified_character('telegram','987699')->>'form'<>'silver' then raise exception 'runtime register/read'; end if;
 t:=clan_empire.issue_telegram_session(repeat('1',64),repeat('2',64),'987699',floor(extract(epoch from clock_timestamp()))::bigint);
 if t is null or clan_empire.read_telegram_session(repeat('1',64))<>'987699' then raise exception 'runtime session'; end if;
 perform clan_empire.revoke_telegram_session(repeat('1',64));
 if clan_empire.read_telegram_session(repeat('1',64)) is not null then raise exception 'runtime revoke'; end if;
 begin update clan_empire.characters set total_xp=999 where account_id=a; raise exception 'unexpected XP update'; exception when insufficient_privilege then null; end;
 begin perform * from public."Members"; raise exception 'unexpected HQ read'; exception when insufficient_privilege then null; end;
 -- Keep window deterministic even if the minute rolls over during the test.
 for i in 1..30 loop
  if not clan_empire.consume_rate_limit(k) then raise exception 'early client limit'; end if;
 end loop;
 if clan_empire.consume_rate_limit(k) then
  -- A real minute boundary legitimately resets the window. Refill and verify.
  for i in 1..29 loop perform clan_empire.consume_rate_limit(k); end loop;
  if clan_empire.consume_rate_limit(k) then raise exception 'client limit missing'; end if;
 end if;
 if not clan_empire.consume_rate_limit(repeat('b',64)) then raise exception 'independent key denied'; end if;
 begin perform clan_empire.consume_rate_limit('bad'); raise exception 'invalid key accepted'; exception when invalid_parameter_value then null; end;
end $$;
reset role;
rollback;
