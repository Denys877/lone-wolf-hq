-- Disposable CI only; rollback all fixtures.
begin;
do $$
declare a uuid; first jsonb; retry jsonb; role_name text;
begin
 foreach role_name in array array['anon','authenticated','service_role','clan_empire_runtime','clan_empire_shop_runtime'] loop
  if has_function_privilege(role_name,'clan_empire.purchase_shop_item(text,text,text,uuid)','EXECUTE') then raise exception 'unexpected purchase grant: %',role_name; end if;
 end loop;
 a:=clan_empire.register_verified_identity('telegram','987654397','CI SQL shop','black');
 perform clan_empire.apply_wallet_event(a,'ci-sql-shop-funding',500,0);
 first:=clan_empire.purchase_shop_item('telegram','987654397','weapon_common','00000000-0000-4000-8000-000000000001');
 retry:=clan_empire.purchase_shop_item('telegram','987654397','weapon_common','00000000-0000-4000-8000-000000000001');
 if first is distinct from retry or (first->>'goldAfter')::bigint<>400 or (first->>'goldPaid')::bigint<>100 then raise exception 'incorrect purchase receipt'; end if;
 if (select count(*) from clan_empire.inventory_items where account_id=a)<>1 then raise exception 'duplicate item'; end if;
 begin
  perform clan_empire.purchase_shop_item('telegram','987654397','armor_common','00000000-0000-4000-8000-000000000001');
  raise exception 'expected conflict';
 exception when others then if sqlerrm<>'request_conflict' then raise; end if;
 end;
 begin
  perform clan_empire.purchase_shop_item('telegram','987654397','weapon_legendary','00000000-0000-4000-8000-000000000002');
  raise exception 'expected level rejection';
 exception when others then if sqlerrm<>'item_unavailable' then raise; end if;
 end;
 if (select gold from clan_empire.wallets where account_id=a)<>400 then raise exception 'unexpected debit'; end if;
end $$;
-- Verify nondefault persisted progression rules in disposable CI.
do $rules_test$
declare a uuid; receipt jsonb;
begin
 if position('xp_base_value' in pg_get_functiondef('clan_empire.purchase_shop_item(text,text,text,uuid)'::regprocedure))=0 then return; end if;
 insert into clan_empire.rules values (999,false,100,300000,10,15,5,200,10,100,10,5,10,10,2,1,1);
 a:=clan_empire.register_verified_identity('telegram','987654398','CI alternate rules','black');
 update clan_empire.characters set rules_version=999,total_xp=8999 where account_id=a;
 perform clan_empire.apply_wallet_event(a,'ci-alt-shop-funding',20000,0);
 begin
  perform clan_empire.purchase_shop_item('telegram','987654398','weapon_uncommon','00000000-0000-4000-8000-000000000003');
  raise exception 'expected alternate XP rejection';
 exception when others then if sqlerrm<>'item_unavailable' then raise; end if;
 end;
 update clan_empire.characters set total_xp=9000 where account_id=a;
 receipt:=clan_empire.purchase_shop_item('telegram','987654398','weapon_uncommon','00000000-0000-4000-8000-000000000003');
 if (receipt->>'goldAfter')::bigint<>19650 then raise exception 'incorrect boundary debit'; end if;
 update clan_empire.characters set total_xp=10000000 where account_id=a;
 begin
  perform clan_empire.purchase_shop_item('telegram','987654398','weapon_rare','00000000-0000-4000-8000-000000000004');
  raise exception 'expected level cap rejection';
 exception when others then if sqlerrm<>'item_unavailable' then raise; end if;
 end;
 if (select gold from clan_empire.wallets where account_id=a)<>19650 then raise exception 'unexpected alternate rules debit'; end if;
end
$rules_test$;
rollback;
