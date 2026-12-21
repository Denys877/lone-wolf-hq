begin;
do $$
declare r text:='clan_empire_hunt_runtime';
begin
 if not has_column_privilege(r,'clan_empire.characters','health','UPDATE') or not has_column_privilege(r,'clan_empire.hunt_receipts','result','INSERT') then raise exception 'missing hunt grants'; end if;
 if has_column_privilege(r,'clan_empire.characters','nickname','UPDATE') or has_column_privilege(r,'clan_empire.characters','form','UPDATE') or has_column_privilege(r,'clan_empire.characters','account_id','UPDATE') or has_column_privilege(r,'clan_empire.characters','rules_version','UPDATE') or has_table_privilege(r,'clan_empire.hunt_receipts','UPDATE,DELETE,TRUNCATE') or has_table_privilege(r,'clan_empire.identities','INSERT,UPDATE,DELETE') or has_table_privilege(r,'clan_empire.rules','INSERT,UPDATE,DELETE') then raise exception 'excessive hunt grants'; end if;
 if exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind in ('r','p','v','m','f') and (has_table_privilege(r,c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE') or has_any_column_privilege(r,c.oid,'SELECT,INSERT,UPDATE'))) then raise exception 'legacy table access'; end if;
end $$;
rollback;
