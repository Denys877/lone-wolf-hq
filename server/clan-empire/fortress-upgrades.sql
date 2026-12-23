-- Draft only. Test fixtures supply costs; no live balance values seeded.
begin;
create table clan_empire.fortress_upgrade_costs(
 kind text not null check(kind in ('personal','clan')),
 from_level integer not null check(from_level between 1 and 4),
 gold_cost bigint not null check(gold_cost between 1 and 2147483647),
 primary key(kind,from_level)
);
create table clan_empire.personal_fortress_upgrades(
 account_id uuid not null references clan_empire.accounts(id),
 request_id uuid not null,
 fortress_id uuid not null references clan_empire.personal_fortresses(id),
 from_level integer not null check(from_level between 1 and 4),
 gold_paid bigint not null check(gold_paid>0),
 created_at timestamptz not null default clock_timestamp(),
 primary key(account_id,request_id),
 unique(fortress_id,from_level)
);
-- The immutable receipt is the clan treasury debit ledger; donations are
-- already recorded separately in clan_donations.
create table clan_empire.clan_fortress_upgrades(
 actor_id uuid not null references clan_empire.accounts(id),
 request_id uuid not null,
 clan_id uuid not null references clan_empire.clans(id),
 fortress_id uuid not null references clan_empire.clan_fortresses(id),
 from_level integer not null check(from_level between 1 and 4),
 gold_paid bigint not null check(gold_paid>0),
 created_at timestamptz not null default clock_timestamp(),
 primary key(actor_id,request_id),
 unique(fortress_id,from_level)
);
alter table clan_empire.fortress_upgrade_costs enable row level security;
alter table clan_empire.personal_fortress_upgrades enable row level security;
alter table clan_empire.clan_fortress_upgrades enable row level security;
revoke all on clan_empire.fortress_upgrade_costs,clan_empire.personal_fortress_upgrades,clan_empire.clan_fortress_upgrades from public,anon,authenticated,service_role,clan_empire_runtime;

create function clan_empire.upgrade_personal_fortress(p_actor uuid,p_request uuid,p_expected_level integer)
returns jsonb language plpgsql security invoker set search_path=pg_catalog as $$
declare f clan_empire.personal_fortresses%rowtype; prior clan_empire.personal_fortress_upgrades%rowtype; cost bigint;
begin
 if p_actor is null or p_request is null or p_expected_level is null or p_expected_level not between 1 and 4 then raise exception 'invalid_upgrade_request' using errcode='22023'; end if;
 perform 1 from clan_empire.accounts where id=p_actor for update;
 if not found then raise exception 'invalid_player' using errcode='22023'; end if;
 select * into prior from clan_empire.personal_fortress_upgrades where account_id=p_actor and request_id=p_request;
 if found then
  if prior.from_level<>p_expected_level then raise exception 'request_conflict'; end if;
  return jsonb_build_object('fortressId',prior.fortress_id,'level',prior.from_level+1,'goldPaid',prior.gold_paid);
 end if;
 select * into f from clan_empire.personal_fortresses where account_id=p_actor for update;
 if not found then raise exception 'fortress_unavailable'; end if;
 if f.level<>p_expected_level then raise exception 'fortress_level_conflict'; end if;
 select gold_cost into cost from clan_empire.fortress_upgrade_costs where kind='personal' and from_level=f.level;
 if not found then raise exception 'upgrade_unavailable'; end if;
 perform clan_empire.apply_wallet_event(p_actor,'personal-fortress:'||p_request::text,-cost,0);
 update clan_empire.personal_fortresses set level=f.level+1 where id=f.id;
 insert into clan_empire.personal_fortress_upgrades(account_id,request_id,fortress_id,from_level,gold_paid) values(p_actor,p_request,f.id,f.level,cost);
 return jsonb_build_object('fortressId',f.id,'level',f.level+1,'goldPaid',cost);
end $$;

create function clan_empire.upgrade_clan_fortress(p_actor uuid,p_clan uuid,p_request uuid,p_expected_level integer)
returns jsonb language plpgsql security invoker set search_path=pg_catalog as $$
declare f clan_empire.clan_fortresses%rowtype; prior clan_empire.clan_fortress_upgrades%rowtype; cost bigint;
begin
 if p_actor is null or p_clan is null or p_request is null or p_expected_level is null or p_expected_level not between 1 and 4 then raise exception 'invalid_upgrade_request' using errcode='22023'; end if;
 perform 1 from clan_empire.accounts where id=p_actor for update;
 if not found then raise exception 'forbidden' using errcode='42501'; end if;
 perform 1 from clan_empire.clan_members m join clan_empire.clans c on c.id=m.clan_id
 where m.account_id=p_actor and m.clan_id=p_clan and m.role='leader' and c.leader_id=p_actor for share of m,c;
 if not found then raise exception 'forbidden' using errcode='42501'; end if;
 select * into prior from clan_empire.clan_fortress_upgrades where actor_id=p_actor and request_id=p_request;
 if found then
  if prior.clan_id<>p_clan or prior.from_level<>p_expected_level then raise exception 'request_conflict'; end if;
  return jsonb_build_object('fortressId',prior.fortress_id,'level',prior.from_level+1,'goldPaid',prior.gold_paid);
 end if;
 select * into f from clan_empire.clan_fortresses where clan_id=p_clan for update;
 if not found then raise exception 'fortress_unavailable'; end if;
 if f.level<>p_expected_level then raise exception 'fortress_level_conflict'; end if;
 select gold_cost into cost from clan_empire.fortress_upgrade_costs where kind='clan' and from_level=f.level;
 if not found then raise exception 'upgrade_unavailable'; end if;
 update clan_empire.clan_treasuries set gold=gold-cost,updated_at=clock_timestamp() where clan_id=p_clan and gold>=cost;
 if not found then raise exception 'insufficient_gold' using errcode='23514'; end if;
 update clan_empire.clan_fortresses set level=f.level+1 where id=f.id;
 insert into clan_empire.clan_fortress_upgrades(actor_id,request_id,clan_id,fortress_id,from_level,gold_paid) values(p_actor,p_request,p_clan,f.id,f.level,cost);
 return jsonb_build_object('fortressId',f.id,'level',f.level+1,'goldPaid',cost);
end $$;
revoke all on function clan_empire.upgrade_personal_fortress(uuid,uuid,integer),clan_empire.upgrade_clan_fortress(uuid,uuid,uuid,integer) from public,anon,authenticated,service_role,clan_empire_runtime;
commit;
