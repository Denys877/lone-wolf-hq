-- Disposable CI only. No hosted deployment or login membership.
begin;
grant execute on function clan_empire.purchase_shop_item(text,text,text,uuid) to clan_empire_shop_runtime;
commit;
