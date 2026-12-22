-- Disposable CI only. Do not apply to hosted projects before network isolation.
begin;
grant select (id,account_id,template_id,slot,equipped) on clan_empire.inventory_items to clan_empire_hunt_runtime;
grant select (id,slot,rarity,min_level,strength,defense,endurance) on clan_empire.item_templates to clan_empire_hunt_runtime;
create policy hunt_equipped_read on clan_empire.inventory_items for select to clan_empire_hunt_runtime using (equipped);
create policy hunt_template_read on clan_empire.item_templates for select to clan_empire_hunt_runtime using (true);
commit;
