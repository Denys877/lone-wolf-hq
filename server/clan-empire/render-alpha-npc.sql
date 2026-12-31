-- Apply once as the table owner on the isolated Render alpha database,
-- after render-alpha-sets.sql.
-- Wolves led by the server ("the Black Pack"). Such a wolf is an ordinary account
-- with an ordinary lair, wallet and backpack, so no table repeats what the game
-- already keeps; the five tables below only remember how it decides. No existing
-- row is touched, no wolf is created here, and everything starts switched off.
begin;
set local lock_timeout='5s';
do $$ begin
 if to_regprocedure('clan_empire.read_forge_v2(text,text)') is null or to_regprocedure('clan_empire.clan_perk_v1(uuid)') is null
 then raise exception 'sets migration required'; end if;
 -- Numbers of this range are kept for wolves of the server; nobody may hold one already.
 if exists(select 1 from clan_empire.identities where provider='telegram' and subject::bigint>4503599627369000)
 then raise exception 'npc range taken'; end if;
end $$;

-- One row. An absent key means the default of the server: off.
create table clan_empire.npc_settings(
 id integer primary key default 1 check(id=1),
 settings jsonb not null default '{}'::jsonb check(jsonb_typeof(settings)='object' and pg_column_size(settings)<4096),
 updated_at timestamptz not null default clock_timestamp()
);
insert into clan_empire.npc_settings default values;
create table clan_empire.npc_profiles(
 account_id uuid primary key references clan_empire.accounts(id) on delete restrict,
 no integer not null unique check(no between 1 and 1495),
 slug text not null unique check(slug ~ '^[a-z][a-z0-9-]{1,23}$'),
 nature text not null check(nature ~ '^[a-z]{3,16}$'),
 pack text not null default 'black' check(pack ~ '^[a-z]{3,16}$'),
 aggression integer not null check(aggression between 0 and 100),
 caution integer not null check(caution between 0 and 100),
 focus text not null check(focus ~ '^[a-z]{3,16}$'),
 schedule jsonb not null,
 status text not null default 'active' check(status in ('active','paused','archived')),
 mode text not null default 'normal' check(mode ~ '^[a-z]{3,16}$'),
 next_at timestamptz not null,
 seen_at timestamptz,
 lease uuid,
 lease_until timestamptz,
 pending jsonb,
 last jsonb,
 memo jsonb not null default '{}'::jsonb check(pg_column_size(memo)<8192),
 failures integer not null default 0 check(failures>=0),
 created_at timestamptz not null default clock_timestamp()
);
create index npc_profiles_due on clan_empire.npc_profiles(next_at) where status='active';
create table clan_empire.npc_memory(
 account_id uuid not null references clan_empire.npc_profiles(account_id) on delete cascade,
 opponent_id uuid not null references clan_empire.accounts(id) on delete cascade,
 attacked integer not null default 0 check(attacked>=0),
 attacks integer not null default 0 check(attacks>=0),
 wins integer not null default 0 check(wins>=0),
 losses integer not null default 0 check(losses>=0),
 lost_gold bigint not null default 0 check(lost_gold>=0),
 lost_wood bigint not null default 0 check(lost_wood>=0),
 hostility numeric(5,1) not null default 0 check(hostility between 0 and 100),
 outcome text not null default '',
 last_at timestamptz not null,
 primary key(account_id,opponent_id),
 check(account_id<>opponent_id)
);
create index npc_memory_opponent on clan_empire.npc_memory(opponent_id);
create table clan_empire.npc_action_logs(
 id bigint generated always as identity primary key,
 account_id uuid references clan_empire.npc_profiles(account_id) on delete cascade,
 at timestamptz not null default clock_timestamp(),
 kind text not null check(kind in ('act','battle','think','error','admin')),
 action text not null check(char_length(action) between 1 and 64),
 note text not null default '' check(char_length(note)<=400),
 dry boolean not null default false,
 ms integer not null default 0 check(ms>=0)
);
create index npc_action_logs_wolf on clan_empire.npc_action_logs(account_id,id desc);
create index npc_action_logs_at on clan_empire.npc_action_logs(at);
-- Every raid of such a wolf is written here before its squad leaves.
create table clan_empire.npc_attack_limits(
 id uuid primary key,
 account_id uuid not null references clan_empire.npc_profiles(account_id) on delete cascade,
 target_id uuid not null references clan_empire.accounts(id) on delete cascade,
 real boolean not null,
 at timestamptz not null default clock_timestamp()
);
create index npc_attack_limits_target on clan_empire.npc_attack_limits(target_id,at);
create index npc_attack_limits_wolf on clan_empire.npc_attack_limits(account_id,at);
alter table clan_empire.npc_settings enable row level security;
alter table clan_empire.npc_profiles enable row level security;
alter table clan_empire.npc_memory enable row level security;
alter table clan_empire.npc_action_logs enable row level security;
alter table clan_empire.npc_attack_limits enable row level security;
revoke all on clan_empire.npc_settings,clan_empire.npc_profiles,clan_empire.npc_memory,clan_empire.npc_action_logs,clan_empire.npc_attack_limits from public;

-- Players only: what the limit of the test and every count of people must use.
create function clan_empire.count_real_players_v1() returns integer language sql stable security definer set search_path='' as $$
 select count(*)::integer from clan_empire.identities i where not exists(select 1 from clan_empire.npc_profiles n where n.account_id=i.account_id);
$$;
-- A wolf of the server never invites anybody, so nobody is ever paid for it.
create function clan_empire.npc_never_invites_v1() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select 1 from clan_empire.npc_profiles n where n.account_id=new.inviter_id) then return null; end if;
 return new;
end $$;
create trigger npc_never_invites before insert on clan_empire.referrals for each row execute function clan_empire.npc_never_invites_v1();

create function clan_empire.npc_on_v1() returns boolean language sql stable security invoker set search_path='' as $$
 select coalesce((select s.settings->>'enabled'='true' from clan_empire.npc_settings s where s.id=1),false);
$$;
create function clan_empire.npc_leased_v1(p_lease uuid,p_account uuid) returns boolean language sql volatile security invoker set search_path='' as $$
 select exists(select 1 from clan_empire.npc_profiles n where n.account_id=p_account and n.lease=p_lease and n.lease_until>pg_catalog.clock_timestamp());
$$;

create function clan_empire.npc_settings_v1() returns jsonb language sql stable security definer set search_path='' as $$
 select s.settings||pg_catalog.jsonb_build_object('wolves',(select count(*) from clan_empire.npc_profiles where status<>'archived')) from clan_empire.npc_settings s where s.id=1;
$$;
create function clan_empire.npc_save_settings_v1(p_patch jsonb,p_note text) returns jsonb language plpgsql volatile security definer set search_path='' as $$
begin
 update clan_empire.npc_settings set settings=settings||p_patch,updated_at=pg_catalog.clock_timestamp() where id=1;
 insert into clan_empire.npc_action_logs(kind,action,note) values('admin','settings',pg_catalog.left(p_note,400));
 return clan_empire.npc_settings_v1();
end $$;

-- A new wolf comes through the same registration as a player and begins with the
-- same things. The slug makes a repeated call harmless.
create function clan_empire.npc_create_v1(p_wolf jsonb,p_most integer) returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare v_no integer; v_id uuid;
begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('clan_empire:npc:create',0));
 select n.no into v_no from clan_empire.npc_profiles n where n.slug=p_wolf->>'slug';
 if found then return pg_catalog.jsonb_build_object('no',v_no,'created',false); end if;
 if (select count(*) from clan_empire.npc_profiles where status<>'archived')>=p_most then return '{"error":"npc_limit"}'; end if;
 select coalesce(max(n.no),0)+1 into v_no from clan_empire.npc_profiles n;
 v_id:=clan_empire.register_verified_identity('telegram',(4503599627369000+v_no)::text,p_wolf->>'name',p_wolf->>'form');
 insert into clan_empire.npc_profiles(account_id,no,slug,nature,pack,aggression,caution,focus,schedule,next_at)
  values(v_id,v_no,p_wolf->>'slug',p_wolf->>'nature',p_wolf->>'pack',(p_wolf->>'aggression')::integer,(p_wolf->>'caution')::integer,p_wolf->>'focus',p_wolf->'schedule',
   pg_catalog.clock_timestamp()+pg_catalog.make_interval(secs=>(p_wolf->>'wait')::double precision/1000));
 insert into clan_empire.npc_action_logs(account_id,kind,action,note) values(v_id,'admin','create',pg_catalog.left(p_wolf->>'name',400));
 return pg_catalog.jsonb_build_object('no',v_no,'created',true);
end $$;

-- The wolves whose time has come, taken for a while by one server only. A wolf
-- another server holds is stepped over, never waited for.
create function clan_empire.npc_due_v1(p_lease uuid,p_most integer,p_ms integer) returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare v jsonb; t timestamptz:=pg_catalog.clock_timestamp();
begin
 if not clan_empire.npc_on_v1() then return '[]'::jsonb; end if;
 with due as (select n.account_id from clan_empire.npc_profiles n where n.status='active' and n.next_at<=t and (n.lease_until is null or n.lease_until<=t)
   order by n.next_at limit least(p_most,10) for update skip locked),
  held as (update clan_empire.npc_profiles n set lease=p_lease,lease_until=t+pg_catalog.make_interval(secs=>p_ms/1000.0) from due where n.account_id=due.account_id returning n.*)
 select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id',h.account_id,'no',h.no,'slug',h.slug,'nature',h.nature,'pack',h.pack,'aggression',h.aggression,'caution',h.caution,'focus',h.focus,
   'schedule',h.schedule,'mode',h.mode,'memo',h.memo,'pending',h.pending,'failures',h.failures,'last',h.last,
   'due',floor(extract(epoch from h.next_at)*1000)::bigint,'seen',floor(extract(epoch from h.seen_at)*1000)::bigint) order by h.next_at),'[]'::jsonb) into v from held h;
 return v;
end $$;

-- The key of the wolf for the usual orders of the game. It lives in the memory of
-- the server only and ends with the decision; after a raid it stays a few hours,
-- because the message to the victim about the end of the battle is read with it.
create function clan_empire.npc_open_v1(p_lease uuid,p_account uuid,p_token_hash text,p_proof_hash text) returns text language plpgsql volatile security definer set search_path='' as $$
declare v_subject text; t timestamptz:=pg_catalog.clock_timestamp();
begin
 if not clan_empire.npc_leased_v1(p_lease,p_account) then return null; end if;
 select i.subject into strict v_subject from clan_empire.identities i where i.account_id=p_account and i.provider='telegram';
 delete from clan_empire.telegram_sessions where subject=v_subject and expires_at<=t;
 insert into clan_empire.telegram_sessions(token_hash,proof_hash,subject,issued_at,expires_at) values(p_token_hash,p_proof_hash,v_subject,t,t+interval '8 hours');
 return v_subject;
end $$;

-- The last gate before an order changes anything: the switch, the wolf and the hold are read again.
create function clan_empire.npc_begin_v1(p_lease uuid,p_account uuid,p_pending jsonb) returns boolean language plpgsql volatile security definer set search_path='' as $$
begin
 if not clan_empire.npc_on_v1() or coalesce((select s.settings->>'dryRun'<>'false' from clan_empire.npc_settings s where s.id=1),true) then return false; end if;
 update clan_empire.npc_profiles n set pending=p_pending,lease_until=pg_catalog.clock_timestamp()+interval '3 minutes'
  where n.account_id=p_account and n.lease=p_lease and n.lease_until>pg_catalog.clock_timestamp() and n.status='active';
 return found;
end $$;

-- The end of a decision: what was learned, what was done and when to wake up, all
-- together. A second call or a lost hold changes nothing.
create function clan_empire.npc_finish_v1(p_lease uuid,p_account uuid,p_end jsonb) returns boolean language plpgsql volatile security definer set search_path='' as $$
declare t timestamptz:=pg_catalog.clock_timestamp();
begin
 update clan_empire.npc_profiles n set next_at=t+pg_catalog.make_interval(secs=>greatest(1,(p_end->>'wait')::double precision/1000)),mode=p_end->>'mode',seen_at=t,last=p_end->'last',
   memo=coalesce(p_end->'memo',n.memo),failures=(p_end->>'failures')::integer,pending=null,lease=null,lease_until=null
  where n.account_id=p_account and n.lease=p_lease;
 if not found then return false; end if;
 delete from clan_empire.telegram_sessions s using clan_empire.identities i where i.account_id=p_account and i.provider='telegram' and s.subject=i.subject and s.token_hash=p_end->>'token';
 insert into clan_empire.npc_action_logs(account_id,kind,action,note,dry,ms)
  select p_account,l->>'kind',pg_catalog.left(l->>'action',64),pg_catalog.left(coalesce(l->>'note',''),400),coalesce((l->>'dry')::boolean,false),coalesce((l->>'ms')::integer,0)
  from (select l from pg_catalog.jsonb_array_elements(coalesce(p_end->'logs','[]'::jsonb)) with ordinality e(l,o) order by o limit 20) x;
 insert into clan_empire.npc_memory as m(account_id,opponent_id,attacked,attacks,wins,losses,lost_gold,lost_wood,hostility,outcome,last_at)
  select p_account,(r->>'id')::uuid,(r->>'attacked')::integer,(r->>'attacks')::integer,(r->>'wins')::integer,(r->>'losses')::integer,(r->>'gold')::bigint,(r->>'wood')::bigint,
   least(100,greatest(0,(r->>'hostility')::numeric)),r->>'outcome',pg_catalog.to_timestamp((r->>'at')::double precision/1000)
  from pg_catalog.jsonb_array_elements(coalesce(p_end->'memory','[]'::jsonb)) r where (r->>'id')::uuid<>p_account
 on conflict(account_id,opponent_id) do update set attacked=m.attacked+excluded.attacked,attacks=m.attacks+excluded.attacks,wins=m.wins+excluded.wins,losses=m.losses+excluded.losses,
  lost_gold=m.lost_gold+excluded.lost_gold,lost_wood=m.lost_wood+excluded.lost_wood,hostility=excluded.hostility,outcome=excluded.outcome,last_at=excluded.last_at;
 return true;
end $$;

-- What a wolf remembers and what it can know about its own pack: names on its own
-- battle list, its mates and raids already on the road to them.
create function clan_empire.npc_context_v1(p_account uuid) returns jsonb language sql stable security definer set search_path='' as $$
 with me as (select c.lair_state as s,n.pack,m.clan_id from clan_empire.characters c join clan_empire.npc_profiles n on n.account_id=c.account_id
   left join clan_empire.clan_members m on m.account_id=c.account_id where c.account_id=p_account),
  mates as (select c.account_id,c.nickname,n.slug,c.lair_state from clan_empire.npc_profiles n join clan_empire.characters c on c.account_id=n.account_id,me
   where n.pack=me.pack and n.account_id<>p_account and n.status<>'archived')
 select pg_catalog.jsonb_build_object(
  'memory',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id',m.opponent_id,'name',c.nickname,'home',c.lair_state#>'{map,home}','attacked',m.attacked,'attacks',m.attacks,'wins',m.wins,'losses',m.losses,
     'hostility',m.hostility,'outcome',m.outcome,'at',floor(extract(epoch from m.last_at)*1000)::bigint)),'[]'::jsonb)
    from (select * from clan_empire.npc_memory where account_id=p_account order by hostility desc,last_at desc limit 20) m join clan_empire.characters c on c.account_id=m.opponent_id),
  'names',(select coalesce(pg_catalog.jsonb_object_agg(x.name,x.id),'{}'::jsonb) from (select e->>'name' as name,min(c.account_id::text) as id
     from me,pg_catalog.jsonb_array_elements(case when pg_catalog.jsonb_typeof(me.s#>'{map,log}')='array' then me.s#>'{map,log}' else '[]'::jsonb end) e join clan_empire.characters c on c.nickname=e->>'name'
     where c.account_id<>p_account group by e->>'name' having count(distinct c.account_id)=1) x),
  'mates',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('name',x.nickname,'slug',x.slug,'home',x.lair_state#>'{map,home}','den',x.lair_state#>'{levels,den}',
     'clan',(select m.clan_id from clan_empire.clan_members m where m.account_id=x.account_id),
     'raid',(select min((k.lair_state#>>'{army,strike,there}')::bigint) from clan_empire.characters k where k.lair_state#>>'{army,strike,v}'=x.account_id::text and (k.lair_state#>>'{army,strike,there}')::bigint>extract(epoch from pg_catalog.clock_timestamp())*1000)))
     ,'[]'::jsonb) from mates x),
  'clan',(select clan_id from me),
  'lead',(select m.clan_id from clan_empire.clan_members m join clan_empire.npc_profiles n on n.account_id=m.account_id,me where m.role='leader' and n.pack=me.pack order by m.joined_at limit 1),
  'raids',(select count(*) from clan_empire.npc_attack_limits l where l.account_id=p_account and l.at>pg_catalog.clock_timestamp()-interval '24 hours'));
$$;

-- For the gate only, never for the choice of the wolf: two lairs as they are, so
-- the server can compare the strength of both with the rules of the game.
create function clan_empire.npc_match_v1(p_account uuid,p_home integer) returns jsonb language sql stable security definer set search_path='' as $$
 select pg_catalog.jsonb_object_agg(case when c.account_id=p_account then 'own' else 'foe' end,pg_catalog.jsonb_build_object('key',c.account_id,'state',c.lair_state,'xp',c.total_xp,'base',r.xp_base,'max',r.max_level,
   'npc',n.account_id is not null,'pack',n.pack,'since',floor(extract(epoch from c.created_at)*1000)::bigint,
   'worn',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id',i.template_id,'rank',i.upgrade_rank)),'[]'::jsonb) from clan_empire.inventory_items i where i.account_id=c.account_id and i.equipped and i.sold_at is null)))
  from clan_empire.characters c join clan_empire.rules r on r.version=c.rules_version left join clan_empire.npc_profiles n on n.account_id=c.account_id
  where c.account_id=p_account or c.lair_state#>>'{map,home}'=p_home::text and coalesce(c.lair_state#>>'{map,d}','1')='1';
$$;

-- The permission to raid. Everything is counted under one lock of the victim, so
-- two wolves can never both be the first. p_rules carries the numbers of the owner;
-- the switches are read here again.
create function clan_empire.npc_claim_attack_v1(p_id uuid,p_lease uuid,p_account uuid,p_target uuid,p_rules jsonb) returns text language plpgsql volatile security definer set search_path='' as $$
declare v_real boolean; v_set jsonb; v_pack text; v_their text; t timestamptz:=pg_catalog.clock_timestamp(); v_since timestamptz:=t-interval '24 hours';
begin
 if not clan_empire.npc_leased_v1(p_lease,p_account) then return 'lease'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('clan_empire:npc:target:'||p_target,0));
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('clan_empire:npc:wolf:'||p_account,0));
 select s.settings into v_set from clan_empire.npc_settings s where s.id=1;
 if v_set->>'enabled' is distinct from 'true' or v_set->>'dryRun' is distinct from 'false' then return 'off'; end if;
 select n.pack into v_pack from clan_empire.npc_profiles n where n.account_id=p_account and n.status='active';
 if v_pack is null or p_account=p_target then return 'off'; end if;
 select n.pack into v_their from clan_empire.npc_profiles n where n.account_id=p_target;
 v_real:=v_their is null;
 if v_real then
  if v_set->>'attackPlayers' is distinct from 'true' then return 'players'; end if;
  if (select c.created_at>t-pg_catalog.make_interval(hours=>(p_rules->>'newbie')::integer) from clan_empire.characters c where c.account_id=p_target) is distinct from false then return 'newbie'; end if;
 else
  if v_set->>'attackNpc'='false' then return 'npc'; end if;
  if v_their=v_pack then return 'pack'; end if;
 end if;
 if exists(select 1 from clan_empire.clan_members a join clan_empire.clan_members b on b.clan_id=a.clan_id where a.account_id=p_account and b.account_id=p_target) then return 'clan'; end if;
 if exists(select 1 from clan_empire.characters c join clan_empire.npc_profiles n on n.account_id=c.account_id where c.lair_state#>>'{army,strike,v}'=p_target::text
   and (c.lair_state#>>'{army,strike,there}')::bigint>extract(epoch from t)*1000) then return 'together'; end if;
 if (select count(*) from clan_empire.npc_attack_limits l where l.account_id=p_account and l.at>v_since)>=(p_rules->>'most')::integer then return 'wolf_limit'; end if;
 if (select count(*) from clan_empire.npc_attack_limits l where l.target_id=p_target and l.at>v_since)>=(p_rules->>'target')::integer then return 'target_limit'; end if;
 insert into clan_empire.npc_attack_limits(id,account_id,target_id,real) values(p_id,p_account,p_target,v_real) on conflict do nothing;
 return case when found then 'ok' else 'repeated' end;
end $$;
-- Only for a raid the game itself has refused: the squad never left.
create function clan_empire.npc_release_attack_v1(p_id uuid,p_account uuid) returns boolean language plpgsql volatile security definer set search_path='' as $$
begin delete from clan_empire.npc_attack_limits where id=p_id and account_id=p_account;return found; end $$;

-- What nobody needs any more, a little at a time. The raids of the last two days always stay.
create function clan_empire.npc_clean_v1(p_days integer) returns integer language plpgsql volatile security definer set search_path='' as $$
declare v integer; t timestamptz:=pg_catalog.clock_timestamp()-pg_catalog.make_interval(days=>greatest(1,p_days));
begin
 delete from clan_empire.npc_action_logs where id in (select id from clan_empire.npc_action_logs where at<t order by at limit 1000);
 get diagnostics v=row_count;
 delete from clan_empire.npc_attack_limits where id in (select id from clan_empire.npc_attack_limits where at<least(t,pg_catalog.clock_timestamp()-interval '2 days') order by at limit 500);
 return v;
end $$;

-- The panel of the owner. Rights are checked by the server before any of these.
create function clan_empire.npc_list_v1() returns jsonb language sql stable security definer set search_path='' as $$
 select pg_catalog.jsonb_build_object('now',floor(extract(epoch from pg_catalog.clock_timestamp())*1000)::bigint,'players',clan_empire.count_real_players_v1(),
  'day',(select pg_catalog.jsonb_build_object('acts',count(*) filter(where kind='act' and not dry),'dry',count(*) filter(where dry),'errors',count(*) filter(where kind='error'),
    'ms',coalesce(round(avg(ms) filter(where kind='think')),0),'won',count(*) filter(where kind='battle' and action like '%won'),'lost',count(*) filter(where kind='battle' and action like '%lost'))
   from clan_empire.npc_action_logs where at>pg_catalog.clock_timestamp()-interval '24 hours'),
  'raids',(select count(*) from clan_empire.npc_attack_limits where at>pg_catalog.clock_timestamp()-interval '24 hours'),
  'wolves',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('no',n.no,'slug',n.slug,'name',c.nickname,'form',c.form,'xp',c.total_xp,'base',r.xp_base,'max',r.max_level,
    'nature',n.nature,'pack',n.pack,'aggression',n.aggression,'caution',n.caution,'focus',n.focus,'schedule',n.schedule,'status',n.status,'mode',n.mode,'failures',n.failures,'last',n.last,
    'nextAt',floor(extract(epoch from n.next_at)*1000)::bigint,'seenAt',floor(extract(epoch from n.seen_at)*1000)::bigint,'state',c.lair_state,'hunting',c.wild_state->'run' is not null and c.wild_state->'run'<>'null'::jsonb,
    'gold',coalesce(w.gold,0),'crystals',coalesce(w.crystals,0),'clan',(select k.name from clan_empire.clan_members m join clan_empire.clans k on k.id=m.clan_id where m.account_id=n.account_id),
    'worn',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id',i.template_id,'rank',i.upgrade_rank)),'[]'::jsonb) from clan_empire.inventory_items i where i.account_id=n.account_id and i.equipped and i.sold_at is null),
    'wins',(select coalesce(sum(wins),0) from clan_empire.npc_memory x where x.account_id=n.account_id),'losses',(select coalesce(sum(losses),0) from clan_empire.npc_memory x where x.account_id=n.account_id)) order by n.no),'[]'::jsonb)
   from (select * from clan_empire.npc_profiles order by status='archived',no limit 100) n join clan_empire.characters c on c.account_id=n.account_id join clan_empire.rules r on r.version=c.rules_version
   left join clan_empire.wallets w on w.account_id=n.account_id));
$$;
create function clan_empire.npc_view_v1(p_no integer,p_kind text) returns jsonb language sql stable security definer set search_path='' as $$
 select case p_kind
  when 'bag' then pg_catalog.jsonb_build_object('items',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id',i.template_id,'rank',i.upgrade_rank,'worn',i.equipped) order by i.equipped desc,i.template_id),'[]'::jsonb)
     from clan_empire.inventory_items i where i.account_id=n.account_id and i.sold_at is null),
    'materials',(select coalesce(pg_catalog.jsonb_object_agg(m.material_id,m.quantity),'{}'::jsonb) from clan_empire.material_stock m where m.account_id=n.account_id and m.quantity>0))
  when 'foes' then (select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('name',c.nickname,'attacked',m.attacked,'attacks',m.attacks,'wins',m.wins,'losses',m.losses,'gold',m.lost_gold,'wood',m.lost_wood,'hostility',m.hostility,
     'outcome',m.outcome,'at',floor(extract(epoch from m.last_at)*1000)::bigint) order by m.hostility desc),'[]'::jsonb) from (select * from clan_empire.npc_memory where account_id=n.account_id order by hostility desc limit 50) m join clan_empire.characters c on c.account_id=m.opponent_id)
  else (select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('at',floor(extract(epoch from l.at)*1000)::bigint,'kind',l.kind,'action',l.action,'note',l.note,'dry',l.dry,'ms',l.ms) order by l.id desc),'[]'::jsonb)
     from (select * from clan_empire.npc_action_logs where account_id=n.account_id and kind<>'think' and (p_kind<>'battles' or kind='battle') order by id desc limit 60) l) end
  from clan_empire.npc_profiles n where n.no=p_no;
$$;
-- One wolf or, with no number, all of them ("active" and "paused" only).
create function clan_empire.npc_edit_v1(p_no integer,p_patch jsonb,p_note text) returns integer language plpgsql volatile security definer set search_path='' as $$
declare v integer;
begin
 if p_no is null and p_patch-'status'<>'{}'::jsonb or p_no is null and p_patch->>'status' not in ('active','paused') then return 0; end if;
 update clan_empire.npc_profiles n set nature=coalesce(p_patch->>'nature',n.nature),pack=coalesce(p_patch->>'pack',n.pack),aggression=coalesce((p_patch->>'aggression')::integer,n.aggression),
   caution=coalesce((p_patch->>'caution')::integer,n.caution),focus=coalesce(p_patch->>'focus',n.focus),schedule=coalesce(p_patch->'schedule',n.schedule),status=coalesce(p_patch->>'status',n.status)
  where (n.no=p_no or p_no is null) and n.status<>'archived';
 get diagnostics v=row_count;
 if v>0 and p_patch ? 'name' then update clan_empire.characters c set nickname=p_patch->>'name' from clan_empire.npc_profiles n where n.no=p_no and c.account_id=n.account_id; end if;
 if v>0 then insert into clan_empire.npc_action_logs(account_id,kind,action,note) values((select account_id from clan_empire.npc_profiles where no=p_no),'admin','edit',pg_catalog.left(p_note,400)); end if;
 return v;
end $$;
revoke all on function clan_empire.count_real_players_v1(),clan_empire.npc_never_invites_v1(),clan_empire.npc_on_v1(),clan_empire.npc_leased_v1(uuid,uuid),clan_empire.npc_settings_v1(),clan_empire.npc_save_settings_v1(jsonb,text),
 clan_empire.npc_create_v1(jsonb,integer),clan_empire.npc_due_v1(uuid,integer,integer),clan_empire.npc_open_v1(uuid,uuid,text,text),clan_empire.npc_begin_v1(uuid,uuid,jsonb),clan_empire.npc_finish_v1(uuid,uuid,jsonb),
 clan_empire.npc_context_v1(uuid),clan_empire.npc_match_v1(uuid,integer),clan_empire.npc_claim_attack_v1(uuid,uuid,uuid,uuid,jsonb),clan_empire.npc_release_attack_v1(uuid,uuid),clan_empire.npc_clean_v1(integer),
 clan_empire.npc_list_v1(),clan_empire.npc_view_v1(integer,text),clan_empire.npc_edit_v1(integer,jsonb,text) from public;
grant execute on function clan_empire.count_real_players_v1(),clan_empire.npc_settings_v1(),clan_empire.npc_save_settings_v1(jsonb,text),
 clan_empire.npc_create_v1(jsonb,integer),clan_empire.npc_due_v1(uuid,integer,integer),clan_empire.npc_open_v1(uuid,uuid,text,text),clan_empire.npc_begin_v1(uuid,uuid,jsonb),clan_empire.npc_finish_v1(uuid,uuid,jsonb),
 clan_empire.npc_context_v1(uuid),clan_empire.npc_match_v1(uuid,integer),clan_empire.npc_claim_attack_v1(uuid,uuid,uuid,uuid,jsonb),clan_empire.npc_release_attack_v1(uuid,uuid),clan_empire.npc_clean_v1(integer),
 clan_empire.npc_list_v1(),clan_empire.npc_view_v1(integer,text),clan_empire.npc_edit_v1(integer,jsonb,text) to clan_empire_runtime;
commit;
