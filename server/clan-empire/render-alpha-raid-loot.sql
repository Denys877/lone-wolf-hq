-- Apply once as owner of the isolated Clan Empire alpha before enabling
-- the new server. Drain new raids before rolling back to an older server.
begin;
set local lock_timeout='5s';
create function clan_empire.raid_debit_v1(actor uuid, victim uuid, arrival bigint, reserve bigint, capacity bigint)
returns bigint language plpgsql volatile security definer set search_path='' as $$
declare
 stamp bigint:=floor(extract(epoch from pg_catalog.clock_timestamp())*1000);
 state jsonb;
 amount bigint;
 receipt text:='raid:loss:'||arrival;
begin
 -- Only the owner, a returning attacker, or a returning reinforcement
 -- can settle this lair. The caller never supplies an amount.
 if reserve is null or reserve<0 or capacity is null or capacity<0 or actor is null or victim is null or arrival is null or arrival>stamp
    or actor::text is distinct from pg_catalog.current_setting('clan_empire.alpha_account',true)
    or (actor<>victim and not exists(
      select 1 from clan_empire.characters c where c.account_id=actor and (
       (c.lair_state#>>'{army,strike,v}'=victim::text and (c.lair_state#>>'{army,strike,end}')::bigint<=stamp)
       or (c.lair_state#>>'{army,guard,v}'=victim::text and (c.lair_state#>>'{army,guard,end}')::bigint<=stamp))))
 then raise exception 'account_scope_denied' using errcode='42501'; end if;

 select lair_state into strict state from clan_empire.characters where account_id=victim for update nowait;
 if arrival<=coalesce((state#>>'{map,struck}')::bigint,0) or not exists(
   select 1 from clan_empire.characters c where c.lair_state#>>'{army,strike,v}'=victim::text
    and c.lair_state#>>'{army,strike,plunder}'='true'
    and (c.lair_state#>>'{army,strike,there}')::bigint=arrival)
 then raise exception 'invalid_raid'; end if;
 select least(capacity,(greatest(0,w.gold-reserve)*3)/10) into amount from clan_empire.wallets w where w.account_id=victim for update;
 if exists(select 1 from clan_empire.wallet_events where account_id=victim and event_key=receipt)
 then raise exception 'already_settled'; end if;
 if coalesce(amount,0)=0 then return 0; end if;
 perform clan_empire.apply_wallet_event(victim,receipt,-amount,0);
 return amount;
end $$;
revoke all on function clan_empire.raid_debit_v1(uuid,uuid,bigint,bigint,bigint) from public;
grant execute on function clan_empire.raid_debit_v1(uuid,uuid,bigint,bigint,bigint) to render_alpha_hunt;
commit;
