-- Review draft only. Dedicated NOLOGIN role; do not grant to hosted login.
begin;
create role clan_empire_shop_runtime nologin noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls;
grant usage on schema clan_empire to clan_empire_shop_runtime;
grant select on clan_empire.identities,clan_empire.characters,clan_empire.rules,clan_empire.item_templates,clan_empire.inventory_items,clan_empire.shop_receipts to clan_empire_shop_runtime;
-- PostgreSQL row locking requires UPDATE privilege; restrict to one column.
grant update(account_id) on clan_empire.characters to clan_empire_shop_runtime;
grant insert(account_id,template_id,slot) on clan_empire.inventory_items to clan_empire_shop_runtime;
grant insert on clan_empire.shop_receipts to clan_empire_shop_runtime;
grant select,insert,update on clan_empire.wallets to clan_empire_shop_runtime;
grant select,insert on clan_empire.wallet_events to clan_empire_shop_runtime;
grant execute on function clan_empire.apply_wallet_event(uuid,text,bigint,bigint) to clan_empire_shop_runtime;
-- No RLS policies yet: intentionally fail closed until account-scoped policies
-- and effective privilege tests are reviewed. No login membership or deployment.
commit;
