begin;
do $$
begin
 if not has_function_privilege('clan_empire_shop_runtime','clan_empire.purchase_shop_item(text,text,text,uuid)','EXECUTE') then raise exception 'purchase unavailable'; end if;
 if has_function_privilege('clan_empire_shop_runtime','clan_empire.debit_shop_gold(uuid,uuid,text)','EXECUTE') or has_function_privilege('clan_empire_shop_runtime','clan_empire.apply_wallet_event(uuid,text,bigint,bigint)','EXECUTE') then raise exception 'wallet helper exposed'; end if;
 if pg_has_role('clan_empire_login','clan_empire_shop_runtime','MEMBER') then raise exception 'login prematurely enabled'; end if;
end $$;
select clan_empire.register_verified_identity('telegram','987654398','CI restricted shop','black');
select clan_empire.apply_wallet_event(account_id,'ci-restricted-funding',500,0) from clan_empire.identities where provider='telegram' and subject='987654398';
-- Verify the fixture independently before switching role.
do $
begin
 if not exists(select 1 from clan_empire.identities i join clan_empire.wallets w on w.account_id=i.account_id where i.provider='telegram' and i.subject='987654398' and w.gold=500) then raise exception 'fixture_funding_failed'; end if;
 if not has_schema_privilege('clan_empire_shop_runtime','clan_empire','USAGE') then raise exception 'runtime_schema_usage_missing'; end if;
end $;
set local role clan_empire_shop_runtime;
do $$
declare p jsonb;
begin
 if current_user <> 'clan_empire_shop_runtime' then raise exception 'unexpected_runtime_role'; end if;
 p:=clan_empire.purchase_shop_item('telegram','987654398','weapon_common','00000000-0000-4000-8000-000000000003');
 if (p->>'goldAfter')::bigint is distinct from 400::bigint then raise exception 'unexpected balance'; end if;
end $$;
reset role;
rollback;
