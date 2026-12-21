-- DRAFT ONLY: no public endpoint. Both credentials must be verified and explicit
-- linking consent consumed by the future trusted backend before calling this.
begin;
create table clan_empire.identity_link_events (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references clan_empire.accounts(id) on delete restrict,
  added_provider text not null check(added_provider in ('telegram','web')),
  created_at timestamptz not null default clock_timestamp()
);
alter table clan_empire.identity_link_events enable row level security;
revoke all on clan_empire.identity_link_events from public, anon, authenticated, service_role;
grant select,insert on clan_empire.identity_link_events to service_role;

create function clan_empire.link_verified_identities(p_telegram text,p_web text)
returns uuid language plpgsql volatile security invoker set search_path='' as $$
declare
  t_id uuid;
  w_id uuid;
  a_id uuid;
  new_provider text;
  new_subject text;
begin
  if p_telegram is null or p_web is null or
     not (case when p_telegram ~ '^[1-9][0-9]{0,15}$' then p_telegram::bigint <= 4503599627370495 else false end) or
     p_web !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' or
     p_web='00000000-0000-0000-0000-000000000000' then
    raise exception 'invalid_identity' using errcode='22023';
  end if;
  -- Same lock namespace as registration; fixed provider order prevents deadlock.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('clan_empire:identity:telegram:'||p_telegram,0));
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('clan_empire:identity:web:'||p_web,0));
  select account_id into t_id from clan_empire.identities where provider='telegram' and subject=p_telegram;
  select account_id into w_id from clan_empire.identities where provider='web' and subject=p_web;
  if t_id is null and w_id is null then
    raise exception 'registration_required' using errcode='22023';
  end if;
  if t_id is not null and w_id is not null and t_id<>w_id then
    raise exception 'account_conflict' using errcode='23505';
  end if;
  a_id:=coalesce(t_id,w_id);
  if not exists(select 1 from clan_empire.characters where account_id=a_id) then
    raise exception 'missing_character' using errcode='23514';
  end if;
  if t_id is not null and w_id is not null then return a_id; end if;
  if t_id is null then new_provider:='telegram'; new_subject:=p_telegram;
  else new_provider:='web'; new_subject:=p_web; end if;
  if exists(select 1 from clan_empire.identities where account_id=a_id and provider=new_provider) then
    raise exception 'provider_already_linked' using errcode='23505';
  end if;
  insert into clan_empire.identities(provider,subject,account_id) values(new_provider,new_subject,a_id);
  insert into clan_empire.identity_link_events(account_id,added_provider) values(a_id,new_provider);
  return a_id;
end $$;
revoke all on function clan_empire.link_verified_identities(text,text) from public,anon,authenticated,service_role;
grant execute on function clan_empire.link_verified_identities(text,text) to service_role;
commit;
