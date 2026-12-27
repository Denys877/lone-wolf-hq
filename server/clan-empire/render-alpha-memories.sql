-- Apply once as the table owner on the isolated Render alpha database,
-- after render-alpha-hero.sql.
-- What the camp fire remembers: the first great days of a wolf and the last
-- events of a clan. Two tables of their own; no existing row is changed. Two
-- triggers write them down inside the transaction that made the event, so a
-- rolled back action leaves no trace and the game role needs no new right.
begin;
set local lock_timeout='5s';
do $$ begin
 if to_regprocedure('clan_empire.change_hero_v1(uuid,text,text)') is null
 then raise exception 'hero migration required'; end if;
end $$;

-- One row per kind: only the first time is kept. "before" is no memory but a
-- mark: this wolf had been on expeditions before anybody wrote them down.
create table clan_empire.wolf_memories(
 account_id uuid not null references clan_empire.accounts(id),
 kind text not null check(kind in ('den','clan','leader','raid','world','before')),
 detail text not null default '' check(char_length(detail)<=64),
 at timestamptz not null default clock_timestamp(),
 primary key(account_id,kind)
);
create table clan_empire.clan_events(
 id bigint generated always as identity primary key,
 clan_id uuid not null references clan_empire.clans(id) on delete cascade,
 account_id uuid not null,
 name text not null check(char_length(name) between 1 and 64),
 kind text not null check(kind in ('founded','joined','left','lead','gift','den','leader','raid','world')),
 detail text not null default '' check(char_length(detail)<=64),
 at timestamptz not null default clock_timestamp()
);
create index clan_events_clan on clan_empire.clan_events(clan_id,at desc,id desc);
alter table clan_empire.wolf_memories enable row level security;
alter table clan_empire.clan_events enable row level security;
revoke all on clan_empire.wolf_memories,clan_empire.clan_events from public;

-- Dates that are already known for certain.
insert into clan_empire.wolf_memories(account_id,kind,detail,at)
 select m.account_id,'clan',c.name,m.joined_at from clan_empire.clan_members m join clan_empire.clans c on c.id=m.clan_id;
insert into clan_empire.wolf_memories(account_id,kind)
 select c.account_id,'before' from clan_empire.characters c
 where exists(select 1 from clan_empire.wallet_events w where w.account_id=c.account_id and w.event_key like 'lair:%' and w.gold_delta>0)
  or exists(select 1 from pg_catalog.jsonb_each_text(coalesce(c.lair_state#>'{army,leaders}','{}'::jsonb)) l where l.value<>'0');
insert into clan_empire.clan_events(clan_id,account_id,name,kind,at)
 select m.clan_id,m.account_id,p.nickname,case when m.joined_at-c.created_at<interval '1 second' then 'founded' else 'joined' end,m.joined_at
 from clan_empire.clan_members m join clan_empire.clans c on c.id=m.clan_id join clan_empire.characters p on p.account_id=m.account_id
 order by m.joined_at;

-- The clan hears of an event; an event that repeats every day replaces the
-- last one of the same wolf. Thirty rows are kept, the fire shows ten.
create function clan_empire.tell_clan_v1(p_clan uuid,p_account uuid,p_kind text,p_detail text,p_at timestamptz)
returns void language plpgsql volatile security definer set search_path='' as $$
begin
 if p_kind in ('raid','gift') then
  delete from clan_empire.clan_events e where e.clan_id=p_clan and e.account_id=p_account and e.kind=p_kind;
 end if;
 insert into clan_empire.clan_events(clan_id,account_id,name,kind,detail,at)
  select p_clan,p_account,c.nickname,p_kind,coalesce(p_detail,''),p_at from clan_empire.characters c where c.account_id=p_account;
 delete from clan_empire.clan_events e where e.id in (select o.id from clan_empire.clan_events o where o.clan_id=p_clan
  order by o.at desc,o.id desc offset 30 for update skip locked);
end $$;
revoke all on function clan_empire.tell_clan_v1(uuid,uuid,text,text,timestamptz) from public;

create function clan_empire.note_clan_member_v1()
returns trigger language plpgsql volatile security definer set search_path='' as $$
declare v_name text;
begin
 -- Nothing is told about a clan that has just been closed.
 select c.name into v_name from clan_empire.clans c where c.id=case when tg_op='DELETE' then old.clan_id else new.clan_id end;
 if v_name is null then return null; end if;
 if tg_op='INSERT' then
  insert into clan_empire.wolf_memories(account_id,kind,detail) values(new.account_id,'clan',v_name) on conflict do nothing;
  perform clan_empire.tell_clan_v1(new.clan_id,new.account_id,case when new.role='leader' then 'founded' else 'joined' end,'',pg_catalog.clock_timestamp());
 elsif tg_op='DELETE' then
  perform clan_empire.tell_clan_v1(old.clan_id,old.account_id,'left','',pg_catalog.clock_timestamp());
 elsif new.role='leader' and old.role<>'leader' then
  perform clan_empire.tell_clan_v1(new.clan_id,new.account_id,'lead','',pg_catalog.clock_timestamp());
 end if;
 return null;
end $$;
revoke all on function clan_empire.note_clan_member_v1() from public;
create trigger clan_members_told after insert or delete or update of role on clan_empire.clan_members
 for each row execute function clan_empire.note_clan_member_v1();

create function clan_empire.note_lair_v1()
returns trigger language plpgsql volatile security definer set search_path='' as $$
declare
 v_now timestamptz:=pg_catalog.clock_timestamp(); v_at timestamptz; v_clan uuid; v_command text; v_kind text; v_detail text:='';
 v_old integer:=coalesce((old.lair_state#>>'{levels,den}')::integer,0); v_new integer:=coalesce((new.lair_state#>>'{levels,den}')::integer,0);
 v_had jsonb:=coalesce(old.lair_state#>'{army,leaders}','{}'::jsonb);
begin
 select m.clan_id into v_clan from clan_empire.clan_members m where m.account_id=new.account_id;
 -- The den is ready at the end of the building work, not when somebody looks.
 if v_old>=1 and v_new>v_old then
  v_at:=least(coalesce(pg_catalog.to_timestamp((old.lair_state#>>'{build,end}')::double precision/1000),v_now),v_now);
  if v_old=1 then insert into clan_empire.wolf_memories(account_id,kind,detail,at) values(new.account_id,'den',v_new::text,v_at) on conflict do nothing; end if;
  if v_clan is not null then perform clan_empire.tell_clan_v1(v_clan,new.account_id,'den',v_new::text,v_at); end if;
 end if;
 -- "last" names the player's own newest command; a neighbour never changes it.
 if new.lair_state#>>'{last,id}' is not distinct from old.lair_state#>>'{last,id}' then return null; end if;
 v_command:=new.lair_state#>>'{last,result,command}';
 if v_command like 'recruit:%' then
  v_kind:='leader';v_detail:=substr(v_command,9);
  if v_had='{}'::jsonb then insert into clan_empire.wolf_memories(account_id,kind,detail,at) values(new.account_id,v_kind,v_detail,v_now) on conflict do nothing; end if;
 elsif v_command='return' and new.lair_state#>>'{last,result,won}'='true' then
  v_kind:='raid';v_detail:=coalesce(old.lair_state#>>'{army,raid,id}','');
  insert into clan_empire.wolf_memories(account_id,kind,detail,at) values(new.account_id,v_kind,v_detail,v_now) on conflict do nothing;
 elsif v_command like 'trophy:%' and new.lair_state#>>'{last,result,stage}'='5' then
  v_kind:='world';
  insert into clan_empire.wolf_memories(account_id,kind,at) values(new.account_id,v_kind,v_now) on conflict do nothing;
 elsif v_command like 'clan-give:%' then v_kind:='gift';v_detail:=substr(v_command,11);
 end if;
 if v_kind is not null and v_clan is not null then perform clan_empire.tell_clan_v1(v_clan,new.account_id,v_kind,v_detail,v_now); end if;
 return null;
end $$;
revoke all on function clan_empire.note_lair_v1() from public;
create trigger characters_lair_told after update of lair_state on clan_empire.characters
 for each row when (new.lair_state is not null and new.lair_state is distinct from old.lair_state)
 execute function clan_empire.note_lair_v1();

-- For the holder of a live session; null means it is not valid. Victories over
-- great beasts are read from the hunts themselves.
create function clan_empire.read_fire_v1(p_token_hash text,p_subject text)
returns jsonb language sql stable security definer set search_path='' as $$
 with who as (
  select i.account_id,m.clan_id from clan_empire.telegram_sessions s
  join clan_empire.identities i on i.provider='telegram' and i.subject=s.subject
  left join clan_empire.clan_members m on m.account_id=i.account_id
  where s.token_hash=p_token_hash and s.subject=p_subject
   and s.revoked_at is null and s.expires_at>pg_catalog.clock_timestamp()
 ), wins as (
  select distinct on (h.enemy_id=any(array['forest_guardian','blood_fang','cursed_werewolf','ancient_alpha','dark_lord'])) h.enemy_id,h.created_at,
   h.enemy_id=any(array['forest_guardian','blood_fang','cursed_werewolf','ancient_alpha','dark_lord']) as great
  from clan_empire.hunt_receipts h join who on who.account_id=h.account_id where h.result->>'victory'='true'
  order by 3,h.created_at
 ), told as (
  select case when m.account_id is null then e.name else p.nickname end as name,e.kind,e.detail,e.at from clan_empire.clan_events e
  join who on who.clan_id=e.clan_id
  left join clan_empire.clan_members m on m.account_id=e.account_id and m.clan_id=e.clan_id
  left join clan_empire.characters p on p.account_id=e.account_id
  union all
  select p.nickname,'beast',w.enemy_id,w.created_at from who
  join clan_empire.clan_members m on m.clan_id=who.clan_id
  join clan_empire.characters p on p.account_id=m.account_id
  cross join lateral (select h.enemy_id,h.created_at from clan_empire.hunt_receipts h
   where h.account_id=m.account_id and h.created_at>=m.joined_at and h.result->>'victory'='true'
    and h.enemy_id=any(array['forest_guardian','blood_fang','cursed_werewolf','ancient_alpha','dark_lord'])
   order by h.created_at desc limit 1) w
 )
 select pg_catalog.jsonb_build_object('now',floor(extract(epoch from pg_catalog.clock_timestamp())*1000)::bigint,
  'lair',(select coalesce(c.lair_state,'{}'::jsonb) from clan_empire.characters c where c.account_id=who.account_id),
  'memories',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('kind',x.kind,'detail',x.detail,'at',floor(extract(epoch from x.at)*1000)::bigint)),'[]'::jsonb)
   from (select w.kind,w.detail,w.at from clan_empire.wolf_memories w where w.account_id=who.account_id
    union all select case when great then 'boss' else 'hunt' end,enemy_id,created_at from wins) x),
  'clan',(select c.name from clan_empire.clans c where c.id=who.clan_id),
  'voices',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('name',t.name,'kind',t.kind,'detail',t.detail,'at',floor(extract(epoch from t.at)*1000)::bigint) order by t.at desc),'[]'::jsonb)
   from (select * from told order by at desc limit 10) t))
 from who;
$$;
revoke all on function clan_empire.read_fire_v1(text,text) from public;
grant execute on function clan_empire.read_fire_v1(text,text) to clan_empire_snapshot_v2_runtime;
commit;
