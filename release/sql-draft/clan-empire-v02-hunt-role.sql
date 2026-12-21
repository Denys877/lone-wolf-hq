-- Disposable CI only. Never apply to hosted shared project before network isolation.
begin;
create role clan_empire_hunt_runtime nologin nosuperuser nocreatedb nocreaterole noinherit noreplication nobypassrls;
grant usage on schema clan_empire to clan_empire_hunt_runtime;
grant select on clan_empire.identities,clan_empire.rules,clan_empire.characters,clan_empire.hunt_receipts to clan_empire_hunt_runtime;
grant update(total_xp,health,energy,energy_at,health_at) on clan_empire.characters to clan_empire_hunt_runtime;
grant insert(account_id,request_id,enemy_id,result) on clan_empire.hunt_receipts to clan_empire_hunt_runtime;
create policy hunt_identity_read on clan_empire.identities for select to clan_empire_hunt_runtime using(true);
create policy hunt_rules_read on clan_empire.rules for select to clan_empire_hunt_runtime using(true);
create policy hunt_character_read on clan_empire.characters for select to clan_empire_hunt_runtime using(true);
create policy hunt_character_update on clan_empire.characters for update to clan_empire_hunt_runtime using(true) with check(true);
create policy hunt_receipt_read on clan_empire.hunt_receipts for select to clan_empire_hunt_runtime using(true);
create policy hunt_receipt_insert on clan_empire.hunt_receipts for insert to clan_empire_hunt_runtime with check(true);
commit;
