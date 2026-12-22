do $$
begin
 if exists(select 1 from pg_roles where rolname='clan_empire_shop_owner' and (rolcanlogin or rolsuper or rolbypassrls or rolcreaterole or rolcreatedb or rolreplication or rolinherit)) then raise exception 'unsafe owner role'; end if;
 if pg_has_role('clan_empire_shop_runtime','clan_empire_shop_owner','MEMBER') or pg_has_role('clan_empire_login','clan_empire_shop_owner','MEMBER') then raise exception 'owner membership exposed'; end if;
 if has_function_privilege('clan_empire_shop_owner','clan_empire.apply_wallet_event(uuid,text,bigint,bigint)','EXECUTE') then raise exception 'generic wallet mutation exposed'; end if;
end $$;
