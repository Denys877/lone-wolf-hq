begin;
do $$
declare a uuid;
begin
 a:=clan_empire.register_verified_identity('telegram','987654331','Wallet test','black');
 insert into clan_empire.wallets(account_id) values(a);
 if not exists(select 1 from clan_empire.wallets where account_id=a and gold=0 and crystals=0) then raise exception 'incorrect initial balance'; end if;
 begin
 update clan_empire.wallets set gold=-1 where account_id=a;
 raise exception 'negative balance accepted';
 exception when check_violation then null; end;
 insert into clan_empire.wallet_events(account_id,event_key,gold_delta,crystals_delta,gold_after,crystals_after) values(a,'hunt:test',10,0,10,0);
 begin
 insert into clan_empire.wallet_events(account_id,event_key,gold_delta,crystals_delta,gold_after,crystals_after) values(a,'hunt:test',10,0,20,0);
 raise exception 'duplicate event accepted';
 exception when unique_violation then null; end;
 if exists(select 1 from unnest(array['anon','authenticated','service_role','clan_empire_runtime','clan_empire_hunt_runtime']) r(role_name) cross join unnest(array['clan_empire.wallets','clan_empire.wallet_events']) t(table_name) where has_table_privilege(r.role_name,t.table_name,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE')) then raise exception 'unexpected wallet grant'; end if;
end $$;
rollback;
