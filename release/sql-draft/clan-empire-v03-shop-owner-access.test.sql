begin;
do $$
begin
 if has_table_privilege('clan_empire_shop_owner','clan_empire.wallets','UPDATE') or has_table_privilege('clan_empire_shop_owner','clan_empire.inventory_items','DELETE') or has_column_privilege('clan_empire_shop_owner','clan_empire.characters','total_xp','UPDATE') then raise exception 'excessive shop owner privilege'; end if;
 if has_function_privilege('clan_empire_shop_owner','clan_empire.apply_wallet_event(uuid,text,bigint,bigint)','EXECUTE') then raise exception 'generic wallet mutation exposed'; end if;
 if not has_function_privilege('clan_empire_shop_owner','clan_empire.debit_shop_gold(uuid,uuid,text)','EXECUTE') then raise exception 'private debit unavailable'; end if;
end $$;
rollback;
