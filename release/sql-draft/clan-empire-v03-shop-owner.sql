-- Draft: isolated owner identity only. No ownership transfer or activation yet.
begin;
create role clan_empire_shop_owner nologin noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls;
grant usage on schema clan_empire to clan_empire_shop_owner;
-- Subsequent migration must explicitly define narrow table privileges and RLS policies.
-- Do not grant this role to application login or runtime roles.
commit;
