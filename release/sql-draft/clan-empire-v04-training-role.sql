-- Disposable CI only. No hosted deployment, login or role membership.
begin;
create role clan_empire_training_runtime nologin nosuperuser nocreatedb nocreaterole noinherit noreplication nobypassrls;
grant usage on schema clan_empire to clan_empire_training_runtime;
grant select on clan_empire.identities,clan_empire.rules,clan_empire.characters,clan_empire.training_receipts to clan_empire_training_runtime;
grant update(total_xp,energy,energy_at) on clan_empire.characters to clan_empire_training_runtime;
grant insert(account_id,request_id,result) on clan_empire.training_receipts to clan_empire_training_runtime;
create policy training_identity_read on clan_empire.identities for select to clan_empire_training_runtime using(true);
create policy training_rules_read on clan_empire.rules for select to clan_empire_training_runtime using(true);
create policy training_character_read on clan_empire.characters for select to clan_empire_training_runtime using(true);
create policy training_character_update on clan_empire.characters for update to clan_empire_training_runtime using(true) with check(true);
create policy training_receipt_read on clan_empire.training_receipts for select to clan_empire_training_runtime using(true);
create policy training_receipt_insert on clan_empire.training_receipts for insert to clan_empire_training_runtime with check(true);
commit;
