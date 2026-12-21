-- Read-only assertion. Run after creating the dedicated login in an approved test database.
-- Never revoke or alter existing HQ grants automatically.
begin read only;
do $$
declare r text; bad integer;
begin
 foreach r in array array['clan_empire_runtime','clan_empire_login'] loop
  if not exists(select 1 from pg_roles where rolname=r and not rolsuper and not rolbypassrls and not rolcreaterole and not rolcreatedb and not rolreplication and not rolinherit and rolcanlogin=(r='clan_empire_login')) then
   raise exception 'missing or unsafe role: %',r;
  end if;
  select count(*) into bad from pg_roles p where p.rolname not in ('clan_empire_runtime','clan_empire_login') and pg_has_role(r,p.oid,'MEMBER');
  if bad<>0 then raise exception 'unexpected role membership: %',r; end if;
  select count(*) into bad from pg_namespace n where n.nspname not in ('clan_empire','pg_catalog','information_schema') and n.nspname not like 'pg\_%' escape '\' and has_schema_privilege(r,n.oid,'CREATE');
  if bad<>0 then raise exception 'unexpected schema CREATE: %',r; end if;
  select count(*) into bad from pg_class c join pg_namespace n on n.oid=c.relnamespace
   where n.nspname not in ('clan_empire','pg_catalog','information_schema') and n.nspname not like 'pg\_%' escape '\'
    and case when c.relkind in ('r','p','v','m','f') then
     has_table_privilege(r,c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') or has_any_column_privilege(r,c.oid,'SELECT,INSERT,UPDATE,REFERENCES')
    when c.relkind='S' then has_sequence_privilege(r,c.oid,'USAGE,SELECT,UPDATE') else false end;
  if bad<>0 then raise exception 'unexpected non-game relation privileges: %',r; end if;
  select count(*) into bad from pg_proc p join pg_namespace n on n.oid=p.pronamespace
   where n.nspname not in ('clan_empire','pg_catalog','information_schema') and n.nspname not like 'pg\_%' escape '\'
    and p.prosecdef and has_schema_privilege(r,n.oid,'USAGE') and has_function_privilege(r,p.oid,'EXECUTE');
  if bad<>0 then raise exception 'unexpected non-game security-definer execution: %',r; end if;
 end loop;
 if not pg_has_role('clan_empire_login','clan_empire_runtime','MEMBER') or pg_has_role('clan_empire_runtime','clan_empire_login','MEMBER') then raise exception 'incorrect login membership'; end if;
 if pg_has_role('anon','clan_empire_runtime','MEMBER') or pg_has_role('authenticated','clan_empire_runtime','MEMBER') or pg_has_role('anon','clan_empire_login','MEMBER') or pg_has_role('authenticated','clan_empire_login','MEMBER') then raise exception 'browser membership'; end if;
end $$;
rollback;
