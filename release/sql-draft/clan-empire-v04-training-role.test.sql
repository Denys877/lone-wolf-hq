begin;
do $$
declare r text:='clan_empire_training_runtime'; c text;
begin
 if exists(select 1 from pg_roles where rolname=r and (rolsuper or rolbypassrls or rolcanlogin or rolcreaterole or rolcreatedb)) then raise exception 'unsafe training role'; end if;
 if pg_has_role('anon',r,'member') or pg_has_role('authenticated',r,'member') or pg_has_role('service_role',r,'member') then raise exception 'unexpected membership'; end if;
 foreach c in array array['total_xp','energy','energy_at'] loop
 if not has_column_privilege(r,'clan_empire.characters',c,'UPDATE') then raise exception 'missing training grant %',c; end if;
 end loop;
 foreach c in array array['health','health_at','nickname','form','account_id','rules_version'] loop
 if exists(select 1 from pg_attribute where attrelid='clan_empire.characters'::regclass and attname=c and not attisdropped) then
 if has_column_privilege(r,'clan_empire.characters',c,'UPDATE') then raise exception 'excess training grant %',c; end if;
 end if;
 end loop;
 if not has_column_privilege(r,'clan_empire.training_receipts','result','INSERT') or not has_table_privilege(r,'clan_empire.training_receipts','SELECT') then raise exception 'missing receipt grants'; end if;
 if has_table_privilege(r,'clan_empire.training_receipts','UPDATE,DELETE,TRUNCATE') or has_table_privilege(r,'clan_empire.identities','INSERT,UPDATE,DELETE') or has_table_privilege(r,'clan_empire.rules','INSERT,UPDATE,DELETE') then raise exception 'excess grants'; end if;
 if exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind in ('r','p','v','m','f') and (has_table_privilege(r,c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE') or has_any_column_privilege(r,c.oid,'SELECT,INSERT,UPDATE'))) then raise exception 'legacy table access'; end if;
end $$;
rollback;
