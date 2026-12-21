begin;
do $$
declare a uuid; b uuid;
begin
 a:=clan_empire.register_verified_identity('telegram','987654334','Wallet A','black');
 b:=clan_empire.register_verified_identity('telegram','987654335','Wallet B','silver');
 perform clan_empire.apply_wallet_event(a,'test:credit',25,2);
 if clan_empire.read_verified_wallet('telegram','987654334') is distinct from '{"gold":25,"crystals":2}'::jsonb then raise exception 'incorrect balance'; end if;
 if clan_empire.read_verified_wallet('telegram','987654335') is distinct from '{"gold":0,"crystals":0}'::jsonb then raise exception 'cross-account balance'; end if;
 if clan_empire.read_verified_wallet('telegram','987654336') is not null then raise exception 'unknown identity'; end if;
 if has_function_privilege('authenticated','clan_empire.read_verified_wallet(text,text)','EXECUTE') then raise exception 'browser execution'; end if;
end $$;
rollback;
