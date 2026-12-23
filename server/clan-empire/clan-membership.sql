-- Draft, disposable DB only. Trusted server must derive actor from verified identity.
-- No HQ tables, no runtime/public grants. One pending application per player.
begin;
create table clan_empire.clan_join_requests (
 id uuid primary key default gen_random_uuid(),
 applicant_id uuid not null references clan_empire.accounts(id),
 clan_id uuid not null references clan_empire.clans(id),
 request_id uuid not null,
 status text not null default 'pending' check(status in ('pending','accepted','rejected','withdrawn')),
 created_at timestamptz not null default clock_timestamp(),
 resolved_at timestamptz,
 resolved_by uuid references clan_empire.accounts(id),
 unique(applicant_id,request_id),
 check ((status='pending' and resolved_at is null and resolved_by is null) or
        (status<>'pending' and resolved_at is not null and resolved_by is not null))
);
create unique index clan_one_pending_join on clan_empire.clan_join_requests(applicant_id) where status='pending';
create index clan_pending_join_queue on clan_empire.clan_join_requests(clan_id,created_at,id) where status='pending';
alter table clan_empire.clan_join_requests enable row level security;
revoke all on clan_empire.clan_join_requests from public,anon,authenticated,service_role,clan_empire_runtime;

create function clan_empire.request_clan_join(p_actor uuid,p_clan uuid,p_request uuid)
returns uuid language plpgsql security invoker set search_path=pg_catalog as $$
declare prior clan_empire.clan_join_requests%rowtype; result uuid;
begin
 if p_actor is null or p_clan is null or p_request is null then raise exception 'invalid_join_request' using errcode='22023'; end if;
 -- Shared account lock with create_clan and donate; check receipt first.
 perform 1 from clan_empire.accounts where id=p_actor for update;
 if not found then raise exception 'invalid_player' using errcode='22023'; end if;
 select * into prior from clan_empire.clan_join_requests where applicant_id=p_actor and request_id=p_request;
 if found then
  if prior.clan_id<>p_clan then raise exception 'request_conflict'; end if;
  return prior.id;
 end if;
 if exists(select 1 from clan_empire.clan_members where account_id=p_actor) then raise exception 'already_in_clan' using errcode='23505'; end if;
 if not exists(select 1 from clan_empire.clans where id=p_clan) then raise exception 'unknown_clan' using errcode='22023'; end if;
 if exists(select 1 from clan_empire.clan_join_requests where applicant_id=p_actor and status='pending') then raise exception 'join_already_pending' using errcode='23505'; end if;
 insert into clan_empire.clan_join_requests(applicant_id,clan_id,request_id) values(p_actor,p_clan,p_request) returning id into result;
 return result;
end $$;

create function clan_empire.decide_clan_join(p_actor uuid,p_id uuid,p_accept boolean)
returns text language plpgsql security invoker set search_path=pg_catalog as $$
declare applicant uuid; req clan_empire.clan_join_requests%rowtype; desired text;
begin
 if p_actor is null or p_id is null or p_accept is null then raise exception 'invalid_join_request' using errcode='22023'; end if;
 select applicant_id into applicant from clan_empire.clan_join_requests where id=p_id;
 if not found or applicant=p_actor then raise exception 'forbidden' using errcode='42501'; end if;
 -- Lock applicant account before request; serializes create/accept/withdraw.
 perform 1 from clan_empire.accounts where id=applicant for update;
 select * into strict req from clan_empire.clan_join_requests where id=p_id for update;
 -- Recheck current actor authorization on every retry, including receipt replay.
 perform 1 from clan_empire.clan_members where account_id=p_actor and clan_id=req.clan_id and role in ('leader','officer') for share;
 if not found then raise exception 'forbidden' using errcode='42501'; end if;
 desired:=case when p_accept then 'accepted' else 'rejected' end;
 if req.status=desired then return desired; end if;
 if req.status<>'pending' then raise exception 'request_conflict'; end if;
 if p_accept then
  if exists(select 1 from clan_empire.clan_members where account_id=applicant) then raise exception 'already_in_clan' using errcode='23505'; end if;
  insert into clan_empire.clan_members(account_id,clan_id,role) values(applicant,req.clan_id,'member');
 end if;
 update clan_empire.clan_join_requests set status=desired,resolved_at=clock_timestamp(),resolved_by=p_actor where id=p_id;
 return desired;
end $$;

create function clan_empire.withdraw_clan_join(p_actor uuid,p_id uuid)
returns text language plpgsql security invoker set search_path=pg_catalog as $$
declare req clan_empire.clan_join_requests%rowtype;
begin
 if p_actor is null or p_id is null then raise exception 'invalid_join_request' using errcode='22023'; end if;
 perform 1 from clan_empire.accounts where id=p_actor for update;
 select * into req from clan_empire.clan_join_requests where id=p_id and applicant_id=p_actor for update;
 if not found then raise exception 'forbidden' using errcode='42501'; end if;
 if req.status='withdrawn' then return 'withdrawn'; end if;
 if req.status<>'pending' then raise exception 'request_conflict'; end if;
 update clan_empire.clan_join_requests set status='withdrawn',resolved_at=clock_timestamp(),resolved_by=p_actor where id=p_id;
 return 'withdrawn';
end $$;
revoke all on function clan_empire.request_clan_join(uuid,uuid,uuid),clan_empire.decide_clan_join(uuid,uuid,boolean),clan_empire.withdraw_clan_join(uuid,uuid) from public,anon,authenticated,service_role,clan_empire_runtime;
commit;
