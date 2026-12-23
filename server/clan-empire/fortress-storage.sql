-- Draft, disposable PostgreSQL only. Independent RPG fortresses, not HQ estates.
begin;
create table clan_empire.personal_fortresses(
 id uuid primary key default gen_random_uuid(),
 account_id uuid not null unique references clan_empire.characters(account_id) on delete restrict,
 level integer not null default 1 check(level between 1 and 5),
 created_at timestamptz not null default clock_timestamp()
);
create table clan_empire.clan_fortresses(
 id uuid primary key default gen_random_uuid(),
 clan_id uuid not null unique references clan_empire.clans(id) on delete restrict,
 level integer not null default 1 check(level between 1 and 5),
 created_at timestamptz not null default clock_timestamp()
);
alter table clan_empire.personal_fortresses enable row level security;
alter table clan_empire.clan_fortresses enable row level security;
revoke all on clan_empire.personal_fortresses,clan_empire.clan_fortresses from public,anon,authenticated,service_role,clan_empire_runtime;

-- Provisioning level I is intentionally cost/reward free, one lifetime record.
-- Only verified actor from trusted server may call; no runtime grants.
create function clan_empire.create_personal_fortress(p_actor uuid)
returns uuid language plpgsql security invoker set search_path=pg_catalog as $$
declare result uuid;
begin
 if p_actor is null then raise exception 'invalid_player' using errcode='22023'; end if;
 perform 1 from clan_empire.accounts where id=p_actor for update;
 if not found or not exists(select 1 from clan_empire.characters where account_id=p_actor) then raise exception 'invalid_player' using errcode='22023'; end if;
 insert into clan_empire.personal_fortresses(account_id) values(p_actor) on conflict(account_id) do nothing;
 select id into strict result from clan_empire.personal_fortresses where account_id=p_actor;
 return result;
end $$;

create function clan_empire.create_clan_fortress(p_actor uuid,p_clan uuid)
returns uuid language plpgsql security invoker set search_path=pg_catalog as $$
declare result uuid;
begin
 if p_actor is null or p_clan is null then raise exception 'invalid_fortress_request' using errcode='22023'; end if;
 -- Current leader only, including retries. No officer/member provisioning.
 perform 1 from clan_empire.clan_members m join clan_empire.clans c on c.id=m.clan_id
 where m.account_id=p_actor and m.clan_id=p_clan and m.role='leader' and c.leader_id=p_actor for share of m,c;
 if not found then raise exception 'forbidden' using errcode='42501'; end if;
 insert into clan_empire.clan_fortresses(clan_id) values(p_clan) on conflict(clan_id) do nothing;
 select id into strict result from clan_empire.clan_fortresses where clan_id=p_clan;
 return result;
end $$;
revoke all on function clan_empire.create_personal_fortress(uuid),clan_empire.create_clan_fortress(uuid,uuid) from public,anon,authenticated,service_role,clan_empire_runtime;
commit;
