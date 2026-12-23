begin;
create function clan_empire.apply_wallet_event(p_account uuid,p_key text,p_gold bigint,p_crystals bigint)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare w clan_empire.wallets%rowtype; e clan_empire.wallet_events%rowtype;
begin
 if p_account is null or p_key is null or char_length(p_key) not between 1 and 128 or p_gold is null or p_crystals is null or (p_gold=0 and p_crystals=0) or p_gold not between -9007199254740991 and 9007199254740991 or p_crystals not between -9007199254740991 and 9007199254740991 then raise exception 'invalid_wallet_event'; end if;
 insert into clan_empire.wallets(account_id) values(p_account) on conflict do nothing;
 select * into strict w from clan_empire.wallets where account_id=p_account for update;
 select * into e from clan_empire.wallet_events where account_id=p_account and event_key=p_key;
 if found then
  if e.gold_delta<>p_gold or e.crystals_delta<>p_crystals then raise exception 'wallet_event_conflict'; end if;
  return jsonb_build_object('gold',e.gold_after,'crystals',e.crystals_after);
 end if;
 -- Check the locked balance only after replay resolution. Preserve SQLSTATE
 -- for callers that handle check_violation, without masking other constraints.
 if w.gold+p_gold<0 then raise exception 'insufficient_gold' using errcode='23514'; end if;
 update clan_empire.wallets set gold=w.gold+p_gold,crystals=w.crystals+p_crystals where account_id=p_account returning * into w;
 insert into clan_empire.wallet_events(account_id,event_key,gold_delta,crystals_delta,gold_after,crystals_after) values(p_account,p_key,p_gold,p_crystals,w.gold,w.crystals);
 return jsonb_build_object('gold',w.gold,'crystals',w.crystals);
end $$;
revoke all on function clan_empire.apply_wallet_event(uuid,text,bigint,bigint) from public,anon,authenticated,service_role,clan_empire_runtime,clan_empire_hunt_runtime;
commit;
