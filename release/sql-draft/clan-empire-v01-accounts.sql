-- REVIEW DRAFT: apply only to disposable PostgreSQL until backup/restore and staging approval.
-- No changes to public, auth, storage, existing HQ tables or deployed functions.
begin;
create schema clan_empire;
revoke all on schema clan_empire from public, anon, authenticated, service_role;
grant usage on schema clan_empire to service_role;

create table clan_empire.rules (
  version integer primary key check (version > 0),
  active boolean not null default false,
  max_energy integer not null check (max_energy between 1 and 1000000),
  regen_ms integer not null check (regen_ms between 1 and 86400000),
  hunt_cost integer not null check (hunt_cost between 1 and max_energy),
  pvp_cost integer not null check (pvp_cost between 1 and max_energy),
  training_cost integer not null check (training_cost between 1 and max_energy),
  xp_base integer not null check (xp_base between 1 and 1000000),
  max_level integer not null check (max_level between 1 and 10000),
  base_health integer not null check (base_health between 1 and 1000000),
  base_strength integer not null check (base_strength between 1 and 1000000),
  base_defense integer not null check (base_defense between 1 and 1000000),
  base_endurance integer not null check (base_endurance between 1 and 1000000),
  health_per_level integer not null check (health_per_level between 0 and 1000000),
  strength_per_level integer not null check (strength_per_level between 0 and 1000000),
  defense_per_level integer not null check (defense_per_level between 0 and 1000000),
  endurance_per_level integer not null check (endurance_per_level between 0 and 1000000),
  unique (version,max_energy)
);
create unique index clan_empire_one_active_rules on clan_empire.rules(active) where active;
insert into clan_empire.rules values (1,true,100,300000,10,15,5,100,100,100,10,5,10,10,2,1,1);

create table clan_empire.accounts (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default clock_timestamp()
);
create table clan_empire.identities (
  provider text not null,
  subject text not null,
  account_id uuid not null references clan_empire.accounts(id) on delete restrict,
  linked_at timestamptz not null default clock_timestamp(),
  primary key(provider,subject),
  unique(account_id,provider),
  check (
    (provider='telegram' and subject ~ '^[1-9][0-9]{0,15}$' and
      (case when subject ~ '^[1-9][0-9]{0,15}$' then subject::bigint <= 4503599627370495 else false end))
    or
    (provider='web' and subject ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' and subject <> '00000000-0000-0000-0000-000000000000')
  )
);
create table clan_empire.characters (
  account_id uuid primary key references clan_empire.accounts(id) on delete restrict,
  nickname text not null check (nickname=btrim(nickname) and char_length(nickname) between 2 and 32 and nickname !~ '[[:cntrl:]]'),
  form text not null default 'black' check(form in ('black','silver')),
  rules_version integer not null,
  max_energy integer not null,
  total_xp bigint not null default 0 check(total_xp between 0 and 9007199254740991),
  energy integer not null check(energy between 0 and max_energy),
  energy_at timestamptz not null default clock_timestamp(),
  health bigint not null check(health >= 0),
  created_at timestamptz not null default clock_timestamp(),
  foreign key(rules_version,max_energy) references clan_empire.rules(version,max_energy) on delete restrict
);
-- No browser grants or policies. Defense in depth even if a future API schema is exposed.
alter table clan_empire.rules enable row level security;
alter table clan_empire.accounts enable row level security;
alter table clan_empire.identities enable row level security;
alter table clan_empire.characters enable row level security;
revoke all on all tables in schema clan_empire from public, anon, authenticated, service_role;
grant select on all tables in schema clan_empire to service_role;
grant insert on clan_empire.accounts,clan_empire.identities,clan_empire.characters to service_role;

-- Internal entrypoint. The trusted backend MUST verify Telegram HMAC or a web
-- Auth session first, derive provider/subject from that verification, and rate-limit.
-- No endpoint or identity-linking flow is deployed by this draft.
-- Transaction lock serializes repeat/concurrent registrations of one identity.
create function clan_empire.register_verified_identity(p_provider text,p_subject text,p_nickname text,p_form text default 'black')
returns uuid language plpgsql volatile security invoker set search_path='' as $$
declare
  v_id uuid;
  v_rules clan_empire.rules%rowtype;
  v_nickname text;
begin
  if p_provider is null or p_subject is null or
     not ((p_provider='telegram' and p_subject ~ '^[1-9][0-9]{0,15}$' and
       (case when p_subject ~ '^[1-9][0-9]{0,15}$' then p_subject::bigint <= 4503599627370495 else false end))
     or (p_provider='web' and p_subject ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' and p_subject <> '00000000-0000-0000-0000-000000000000')) then
    raise exception 'invalid_identity' using errcode='22023';
  end if;
  if p_form is null or p_form not in ('black','silver') then raise exception 'invalid_form' using errcode='22023'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('clan_empire:identity:'||p_provider||':'||p_subject,0));
  select i.account_id into v_id from clan_empire.identities i where i.provider=p_provider and i.subject=p_subject;
  if found then
    if not exists(select 1 from clan_empire.characters c where c.account_id=v_id) then
      raise exception 'missing_character' using errcode='23514';
    end if;
    return v_id;
  end if;
  v_nickname:=pg_catalog.btrim(p_nickname);
  if v_nickname is null or pg_catalog.char_length(v_nickname) not between 2 and 32 or v_nickname ~ '[[:cntrl:]]' then
    raise exception 'invalid_nickname' using errcode='22023';
  end if;
  select * into strict v_rules from clan_empire.rules where active;
  insert into clan_empire.accounts default values returning id into v_id;
  insert into clan_empire.identities(provider,subject,account_id) values(p_provider,p_subject,v_id);
  insert into clan_empire.characters(account_id,nickname,form,rules_version,max_energy,energy,health)
    values(v_id,v_nickname,p_form,v_rules.version,v_rules.max_energy,v_rules.max_energy,v_rules.base_health);
  return v_id;
end;
$$;
revoke all on function clan_empire.register_verified_identity(text,text,text,text) from public, anon, authenticated, service_role;
grant execute on function clan_empire.register_verified_identity(text,text,text,text) to service_role;
commit;
