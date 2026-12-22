-- Read-only preflight. Does not grant privileges or activate the shop.
-- Run on disposable/test database after purchase function installation.
do $$
declare owner_name text; definer boolean; cfg text[];
begin
 select r.rolname,p.prosecdef,p.proconfig into strict owner_name,definer,cfg
 from pg_catalog.pg_proc p join pg_catalog.pg_roles r on r.oid=p.proowner
 where p.oid='clan_empire.purchase_shop_item(text,text,text,uuid)'::regprocedure;
 if not definer or not coalesce('search_path=""'=any(cfg),false) then
 raise exception 'unsafe purchase function configuration'; end if;
 if exists(select 1 from pg_catalog.pg_roles where rolname=owner_name and (rolsuper or rolbypassrls or rolcanlogin)) then
 raise exception 'purchase owner requires isolated non-login non-bypass role'; end if;
 if has_function_privilege('clan_empire_shop_runtime','clan_empire.apply_wallet_event(uuid,text,bigint,bigint)','EXECUTE') then
 raise exception 'generic wallet mutation exposed'; end if;
 if has_function_privilege('clan_empire_shop_runtime','clan_empire.purchase_shop_item(text,text,text,uuid)','EXECUTE') then
 raise exception 'purchase activated before approval'; end if;
end $$;
