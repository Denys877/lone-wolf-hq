-- Review draft only. No hosted deployment or login membership.
begin;
create role clan_empire_shop_runtime nologin noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls;
grant usage on schema clan_empire to clan_empire_shop_runtime;
-- Fail closed: no direct table grants, no generic wallet mutation.
-- A reviewed purchase-only function must be installed before activation.
commit;
