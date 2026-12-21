-- Review draft only. Never apply to hosted projects before verified backup.
begin;
create table clan_empire.link_challenges (
  token_hash text primary key check(token_hash ~ '^[0-9a-f]{64}$'),
  web_subject text not null check(web_subject ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'),
  web_session uuid not null,
  telegram_subject text not null check(telegram_subject ~ '^[1-9][0-9]{0,15}$'),
  issued_at timestamptz not null default clock_timestamp(),
  expires_at timestamptz not null,
  consumed_at timestamptz,
  check(expires_at>issued_at),
  check(consumed_at is null or consumed_at>=issued_at)
);
create index clan_empire_challenge_session on clan_empire.link_challenges(web_session,issued_at);
create index clan_empire_challenge_expiry on clan_empire.link_challenges(expires_at);
alter table clan_empire.link_challenges enable row level security;
revoke all on clan_empire.link_challenges from public,anon,authenticated,service_role;
grant select,insert on clan_empire.link_challenges to service_role;
grant update(consumed_at) on clan_empire.link_challenges to service_role;

create function clan_empire.issue_link_challenge(p_hash text,p_web text,p_session uuid,p_telegram text)
returns void language plpgsql volatile security invoker set search_path='' as $$
declare ts timestamptz;
begin
  if p_hash is null or p_hash !~ '^[0-9a-f]{64}$' or p_web is null or
     p_web !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' or
     p_web='00000000-0000-0000-0000-000000000000' or p_session is null or
     p_session='00000000-0000-0000-0000-000000000000'::uuid or
     p_telegram is null or not(case when p_telegram ~ '^[1-9][0-9]{0,15}$' then p_telegram::bigint<=4503599627370495 else false end) then
    raise exception 'invalid_challenge' using errcode='22023';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('clan_empire:challenge:'||p_session::text,0));
  ts:=pg_catalog.clock_timestamp();
  if (select count(*) from clan_empire.link_challenges where web_session=p_session and issued_at>ts-interval '10 minutes')>=5 then
    raise exception 'challenge_rate_limited' using errcode='22023';
  end if;
  insert into clan_empire.link_challenges(token_hash,web_subject,web_session,telegram_subject,issued_at,expires_at)
  values(p_hash,p_web,p_session,p_telegram,ts,ts+interval '5 minutes');
end $$;

create function clan_empire.confirm_link_challenge(p_hash text,p_web text,p_session uuid,p_telegram text)
returns uuid language plpgsql volatile security invoker set search_path='' as $$
declare ch clan_empire.link_challenges%rowtype; a uuid;
begin
  select * into ch from clan_empire.link_challenges where token_hash=p_hash for update;
  if not found or ch.consumed_at is not null or ch.expires_at<=pg_catalog.clock_timestamp() or
     ch.web_subject is distinct from p_web or ch.web_session is distinct from p_session or ch.telegram_subject is distinct from p_telegram then
    raise exception 'invalid_challenge' using errcode='22023';
  end if;
  a:=clan_empire.link_verified_identities(p_telegram,p_web);
  update clan_empire.link_challenges set consumed_at=pg_catalog.clock_timestamp() where token_hash=p_hash;
  return a;
end $$;
revoke all on function clan_empire.issue_link_challenge(text,text,uuid,text) from public,anon,authenticated,service_role;
revoke all on function clan_empire.confirm_link_challenge(text,text,uuid,text) from public,anon,authenticated,service_role;
grant execute on function clan_empire.issue_link_challenge(text,text,uuid,text),clan_empire.confirm_link_challenge(text,text,uuid,text) to service_role;
commit;
