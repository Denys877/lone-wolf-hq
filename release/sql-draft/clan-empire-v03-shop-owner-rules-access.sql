-- Draft only; apply on disposable database after purchase-debit and owner drafts.
begin;
grant select(version,xp_base,max_level) on clan_empire.rules to clan_empire_shop_owner;
create policy shop_owner_rules_read on clan_empire.rules for select to clan_empire_shop_owner using (true);
grant select on clan_empire.identities,clan_empire.characters,clan_empire.item_templates,clan_empire.inventory_items,clan_empire.shop_receipts to clan_empire_shop_owner;
-- PostgreSQL row locking requires UPDATE privilege on at least one column.
grant update(account_id) on clan_empire.characters to clan_empire_shop_owner;
grant insert(account_id,template_id,slot) on clan_empire.inventory_items to clan_empire_shop_owner;
grant insert(account_id,request_id,template_id,item_id,gold_paid,gold_after) on clan_empire.shop_receipts to clan_empire_shop_owner;
create policy shop_owner_identity_read on clan_empire.identities for select to clan_empire_shop_owner using (true);
create policy shop_owner_character_read on clan_empire.characters for select to clan_empire_shop_owner using (true);
create policy shop_owner_character_lock on clan_empire.characters for update to clan_empire_shop_owner using (true) with check (false);
create policy shop_owner_template_read on clan_empire.item_templates for select to clan_empire_shop_owner using (true);
create policy shop_owner_inventory_read on clan_empire.inventory_items for select to clan_empire_shop_owner using (true);
create policy shop_owner_inventory_insert on clan_empire.inventory_items for insert to clan_empire_shop_owner with check (not equipped);
create policy shop_owner_receipt_read on clan_empire.shop_receipts for select to clan_empire_shop_owner using (true);
create policy shop_owner_receipt_insert on clan_empire.shop_receipts for insert to clan_empire_shop_owner with check (gold_paid>0 and gold_after>=0);
-- Internal debit helper remains inaccessible to runtime.
grant execute on function clan_empire.debit_shop_gold(uuid,uuid,text) to clan_empire_shop_owner;
alter function clan_empire.purchase_shop_item(text,text,text,uuid) owner to clan_empire_shop_owner;
-- No runtime EXECUTE or membership grants.
commit;
