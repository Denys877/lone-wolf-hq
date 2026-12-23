begin;
do $$
declare a uuid; v jsonb;
begin
 a:=clan_empire.register_verified_identity('telegram','987654332','Mutation test','black');
 v:=clan_empire.apply_wallet_event(a,'hunt:1',10,0);
 if v<> '{"gold":10,"crystals":0}'::jsonb then raise exception 'credit failed'; end if;
 v:=clan_empire.apply_wallet_event(a,'hunt:1',10,0);
 if v<> '{"gold":10,"crystals":0}'::jsonb then raise exception 'replay failed'; end if;
 begin
 perform clan_empire.apply_wallet_event(a,'hunt:1',20,0);
 raise exception 'expected conflict';
 exception when raise_exception then if sqlerrm<>'wallet_event_conflict' then raise; end if; end;
 begin
 perform clan_empire.apply_wallet_event(a,'debit:1',-11,0);
 raise exception 'negative accepted';
 exception when check_violation then if sqlerrm<>'insufficient_gold' then raise; end if; end;
 begin
 perform clan_empire.apply_wallet_event(a,'overflow',9007199254740991,0);
 raise exception 'overflow accepted';
 exception when check_violation then if sqlerrm='insufficient_gold' then raise; end if; end;
 if (select gold from clan_empire.wallets where account_id=a)<>10 or (select count(*) from clan_empire.wallet_events where account_id=a)<>1 then raise exception 'balance or ledger inconsistent'; end if;
 v:=clan_empire.apply_wallet_event(a,'debit:2',-10,0);
 if v is distinct from '{"gold":0,"crystals":0}'::jsonb or clan_empire.apply_wallet_event(a,'debit:2',-10,0) is distinct from v then raise exception 'debit replay failed'; end if;
 if has_function_privilege('authenticated','clan_empire.apply_wallet_event(uuid,text,bigint,bigint)','EXECUTE') then raise exception 'browser execution'; end if;
end $$;
rollback;
