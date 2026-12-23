-- Draft, isolated RPG schema only. No HQ roles or public/runtime grants.
begin;
create table clan_empire.clan_role_receipts(
 actor_id uuid not null references clan_empire.accounts(id),
 request_id uuid not null,
 clan_id uuid not null references clan_empire.clans(id),
 target_id uuid not null references clan_empire.accounts(id),
 assigned_role text not null check(assigned_role in ('officer','member')),
 created_at timestamptz not null default clock_timestamp(),
 primary key(actor_id,request_id)
);
alter table clan_empire.clan_role_receipts enable row level security;
revoke all on clan_empire.clan_role_receipts from public,anon,authenticated,service_role,clan_empire_runtime;

create function clan_empire.set_clan_member_role(p_actor uuid,p_clan uuid,p_target uuid,p_request uuid,p_role text)
returns text language plpgsql security invoker set search_path=pg_catalog as $$
declare prior clan_empire.clan_role_receipts%rowtype;
begin
 if p_actor is null or p_clan is null or p_target is null or p_request is null or p_role is null or p_role not in ('officer','member') then raise exception 'invalid_role_request' using errcode='22023'; end if;
 if p_actor=p_target then raise exception 'forbidden' using errcode='42501'; end if;
 -- Serialize duplicate UUID even if conflicting payload names different targets.
 perform pg_advisory_xact_lock(hashtextextended('clan-role:'||p_actor::text||':'||p_request::text,0));
 -- Account lock precedes member locks, consistent with admission/create.
 perform 1 from clan_empire.accounts where id=p_target for update;
 if not found then raise exception 'forbidden' using errcode='42501'; end if;
 perform 1 from clan_empire.clan_members m join clan_empire.clans c on c.id=m.clan_id
 where m.account_id=p_actor and m.clan_id=p_clan and m.role='leader' and c.leader_id=p_actor for share of m,c;
 if not found then raise exception 'forbidden' using errcode='42501'; end if;
 select * into prior from clan_empire.clan_role_receipts where actor_id=p_actor and request_id=p_request;
 if found then
  if prior.clan_id<>p_clan or prior.target_id<>p_target or prior.assigned_role<>p_role then raise exception 'request_conflict'; end if;
  return prior.assigned_role; -- Old receipt never reverses a newer command.
 end if;
 perform 1 from clan_empire.clan_members where account_id=p_target and clan_id=p_clan and role in ('member','officer') for update;
 if not found then raise exception 'forbidden' using errcode='42501'; end if;
 update clan_empire.clan_members set role=p_role where account_id=p_target and clan_id=p_clan;
 insert into clan_empire.clan_role_receipts(actor_id,request_id,clan_id,target_id,assigned_role) values(p_actor,p_request,p_clan,p_target,p_role);
 return p_role;
end $$;
revoke all on function clan_empire.set_clan_member_role(uuid,uuid,uuid,uuid,text) from public,anon,authenticated,service_role,clan_empire_runtime;
commit;
