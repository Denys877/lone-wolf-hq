-- Read-only preflight: no shared grants changed. Run before enabling any game login.
begin read only;
do $$
begin
 if not exists(select 1 from pg_roles where rolname='clan_empire_runtime') then raise exception 'missing runtime role'; end if;
 if exists(select 1 from pg_namespace n join pg_proc p on p.pronamespace=n.oid where n.nspname='net' and has_schema_privilege('clan_empire_runtime',n.oid,'USAGE') and has_function_privilege('clan_empire_runtime',p.oid,'EXECUTE')) then raise exception 'runtime can execute network extension functions'; end if;
 if exists(select 1 from pg_namespace n join pg_class c on c.relnamespace=n.oid where n.nspname='net' and has_schema_privilege('clan_empire_runtime',n.oid,'USAGE') and case when c.relkind='S' then has_sequence_privilege('clan_empire_runtime',c.oid,'USAGE,SELECT,UPDATE') when c.relkind in ('r','p','v','m','f') then has_table_privilege('clan_empire_runtime',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN') else false end) then raise exception 'runtime can access network extension relations'; end if;
end $$;
rollback;
