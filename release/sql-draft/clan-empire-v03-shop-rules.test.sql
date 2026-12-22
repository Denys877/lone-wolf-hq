begin;
-- Verify nondefault persisted progression rules in disposable CI.
do $rules_test$
declare a uuid; receipt jsonb;
begin
 if position('xp_base_value' in pg_get_functiondef('clan_empire.purchase_shop_item(text,text,text,uuid)'::regprocedure))=0 then raise exception 'version-aware purchase required'; end if;
 insert into clan_empire.rules values (999,false,100,300000,10,15,5,200,10,100,10,5,10,10,2,1,1);
 if exists(select 1 from clan_empire.identities where provider='telegram' and subject='987659999123') then raise exception 'alternate rules fixture collision'; end if;
 a:=clan_empire.register_verified_identity('telegram','987659999123','CI alternate rules','black');
 update clan_empire.characters set rules_version=999,total_xp=8999 where account_id=a;
 perform clan_empire.apply_wallet_event(a,'ci-alt-shop-funding',20000,0);
 begin
  perform clan_empire.purchase_shop_item('telegram','987659999123','weapon_uncommon','00000000-0000-4000-8000-000000000003');
  raise exception 'expected alternate XP rejection';
 exception when others then if sqlerrm<>'item_unavailable' then raise; end if;
 end;
 update clan_empire.characters set total_xp=9000 where account_id=a;
 receipt:=clan_empire.purchase_shop_item('telegram','987659999123','weapon_uncommon','00000000-0000-4000-8000-000000000003');
 if (receipt->>'goldAfter')::bigint<>19650 then raise exception 'incorrect boundary debit'; end if;
 update clan_empire.characters set total_xp=10000000 where account_id=a;
 begin
  perform clan_empire.purchase_shop_item('telegram','987659999123','weapon_rare','00000000-0000-4000-8000-000000000004');
  raise exception 'expected level cap rejection';
 exception when others then if sqlerrm<>'item_unavailable' then raise; end if;
 end;
 if (select gold from clan_empire.wallets where account_id=a)<>19650 then raise exception 'unexpected alternate rules debit'; end if;
end
$rules_test$;
rollback;
