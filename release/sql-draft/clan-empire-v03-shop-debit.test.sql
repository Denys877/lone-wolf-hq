begin;
do $$
declare role_name text;
begin
 foreach role_name in array array['anon','authenticated','service_role','clan_empire_runtime','clan_empire_shop_runtime','clan_empire_shop_owner'] loop
 if has_function_privilege(role_name,'clan_empire.debit_shop_gold(uuid,uuid,text)','EXECUTE') then raise exception 'unexpected debit grant: %',role_name; end if;
 end loop;
 begin
 perform clan_empire.debit_shop_gold(null,null,null);
 raise exception 'expected rejection';
 exception when others then if sqlerrm<>'invalid_purchase' then raise; end if;
 end;
end $$;
rollback;
