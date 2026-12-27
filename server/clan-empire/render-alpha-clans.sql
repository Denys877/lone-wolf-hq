-- Apply once as the table owner on the isolated Render alpha database,
-- after render-alpha-world-boss.sql.
-- Clans get three tables of their own; no existing table, row or function is
-- changed. The game role never touches the tables, only the functions below.
begin;
set local lock_timeout='5s';
do $$ begin
 if to_regprocedure('clan_empire.read_boss_v1(text,text)') is null
 then raise exception 'world boss migration required'; end if;
end $$;

create table clan_empire.clans(
 id uuid primary key default gen_random_uuid(),
 name text not null check(char_length(name) between 3 and 24),
 name_key text not null unique check(char_length(name_key) between 1 and 72),
 crest integer not null check(crest between 1 and 8),
 link text check(link ~ '^[A-Za-z0-9_+/-]{5,48}$'),
 gold bigint not null default 0 check(gold>=0),
 wood bigint not null default 0 check(wood>=0),
 created_at timestamptz not null default clock_timestamp()
);
-- "key" stands for a player in the game's requests: account ids stay inside.
create table clan_empire.clan_members(
 account_id uuid primary key references clan_empire.accounts(id),
 clan_id uuid not null references clan_empire.clans(id) on delete cascade,
 key uuid not null unique default gen_random_uuid(),
 role text not null check(role in ('leader','officer','member')),
 gold bigint not null default 0 check(gold>=0),
 wood bigint not null default 0 check(wood>=0),
 joined_at timestamptz not null default clock_timestamp()
);
create unique index clan_members_leader on clan_empire.clan_members(clan_id) where role='leader';
create index clan_members_clan on clan_empire.clan_members(clan_id);
create table clan_empire.clan_offers(
 account_id uuid not null references clan_empire.accounts(id),
 clan_id uuid not null references clan_empire.clans(id) on delete cascade,
 key uuid not null unique default gen_random_uuid(),
 kind text not null check(kind in ('ask','invite')),
 created_at timestamptz not null default clock_timestamp(),
 primary key(account_id,clan_id)
);
create unique index clan_offers_ask on clan_empire.clan_offers(account_id) where kind='ask';
create index clan_offers_clan on clan_empire.clan_offers(clan_id);
alter table clan_empire.clans enable row level security;
alter table clan_empire.clan_members enable row level security;
alter table clan_empire.clan_offers enable row level security;
revoke all on clan_empire.clans,clan_empire.clan_members,clan_empire.clan_offers from public;

-- One change for the player whose character row is locked by the caller. The
-- clan row is locked before anything is counted. A refusal is returned as
-- {"error":...}; the caller then rolls the whole transaction back.
create function clan_empire.change_clan_v1(p_account uuid,p_action text,p_data jsonb)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
 no constant jsonb:='{"error":"lair_unavailable"}';
 yes constant jsonb:='{"clan":true}';
 most constant integer:=20;
 me clan_empire.clan_members%rowtype;
 other clan_empire.clan_members%rowtype;
 offer clan_empire.clan_offers%rowtype;
 v_clan uuid; v_account uuid; v_new uuid;
begin
 if p_account is null or p_account::text is distinct from pg_catalog.current_setting('clan_empire.alpha_account',true)
 then raise exception 'account_scope_denied' using errcode='42501'; end if;
 select * into me from clan_empire.clan_members where account_id=p_account;

 if p_action in ('found','ask','unask','join','decline') then
  if me.account_id is not null then return no; end if;
  if p_action='found' then
   insert into clan_empire.clans(name,name_key,crest) values(p_data->>'name',p_data->>'key',(p_data->>'crest')::integer)
    on conflict(name_key) do nothing returning id into v_clan;
   if v_clan is null then return '{"error":"clan_name_taken"}'; end if;
   insert into clan_empire.clan_members(account_id,clan_id,role) values(p_account,v_clan,'leader') on conflict do nothing returning account_id into v_new;
   if v_new is null then return no; end if;
   delete from clan_empire.clan_offers where account_id=p_account;
   return yes;
  end if;
  if p_action='unask' then
   delete from clan_empire.clan_offers where account_id=p_account and kind='ask';
   return case when found then yes else no end;
  end if;
  v_clan:=(p_data->>'clan')::uuid;
  if p_action='decline' then
   delete from clan_empire.clan_offers where account_id=p_account and clan_id=v_clan and kind='invite';
   return case when found then yes else no end;
  end if;
  perform 1 from clan_empire.clans where id=v_clan for update;
  if not found then return no; end if;
  select * into offer from clan_empire.clan_offers where account_id=p_account and clan_id=v_clan;
  if p_action='join' and offer.kind is distinct from 'invite' then return no; end if;
  if (select count(*) from clan_empire.clan_members where clan_id=v_clan)>=most then return '{"error":"clan_full"}'; end if;
  if offer.kind='invite' then v_account:=p_account;
  else
   if offer.kind='ask' or (select count(*) from clan_empire.clan_offers where clan_id=v_clan and kind='ask')>=most then return no; end if;
   delete from clan_empire.clan_offers where account_id=p_account and kind='ask';
   insert into clan_empire.clan_offers(account_id,clan_id,kind) values(p_account,v_clan,'ask');
   return yes;
  end if;
 else
  if me.account_id is null then return no; end if;
  v_clan:=me.clan_id;
  perform 1 from clan_empire.clans where id=v_clan for update;
  -- The role is read again: it may have changed while we waited for the clan.
  select * into me from clan_empire.clan_members where account_id=p_account and clan_id=v_clan;
  if not found then return no; end if;
  if p_action='give' then
   update clan_empire.clans set gold=gold+(p_data->>'gold')::bigint,wood=wood+(p_data->>'wood')::bigint where id=v_clan;
   update clan_empire.clan_members set gold=gold+(p_data->>'gold')::bigint,wood=wood+(p_data->>'wood')::bigint where account_id=p_account;
   return yes;
  end if;
  if p_action='leave' then
   if me.role<>'leader' then delete from clan_empire.clan_members where account_id=p_account;return yes; end if;
   -- A leader hands the clan over first; the last wolf closes it.
   if (select count(*) from clan_empire.clan_members where clan_id=v_clan)>1 then return no; end if;
   delete from clan_empire.clans where id=v_clan;
   return yes;
  end if;
  if me.role='member' then return no; end if;
  if p_action='refuse' then
   delete from clan_empire.clan_offers where key=(p_data->>'key')::uuid and clan_id=v_clan;
   return case when found then yes else no end;
  end if;
  if p_action='invite' then
   select c.account_id into v_account from clan_empire.characters c
    where c.lair_state#>>'{map,home}'=p_data->>'cell' and c.account_id<>p_account limit 1;
   if v_account is null or exists(select 1 from clan_empire.clan_members where account_id=v_account) then return no; end if;
   select * into offer from clan_empire.clan_offers where account_id=v_account and clan_id=v_clan;
   if offer.kind is distinct from 'ask' then
    if offer.kind is null then
     if (select count(*) from clan_empire.clan_offers where clan_id=v_clan and kind='invite')>=most then return no; end if;
     insert into clan_empire.clan_offers(account_id,clan_id,kind) values(v_account,v_clan,'invite');
    end if;
    return yes;
   end if;
  elsif p_action='take' then
   select account_id into v_account from clan_empire.clan_offers where key=(p_data->>'key')::uuid and clan_id=v_clan and kind='ask';
   if v_account is null then return no; end if;
  elsif p_action in ('kick','raise','lower','lead') then
   select * into other from clan_empire.clan_members where key=(p_data->>'key')::uuid and clan_id=v_clan and account_id<>p_account;
   if not found then return no; end if;
   if p_action='kick' then
    if me.role='officer' and other.role<>'member' then return no; end if;
    delete from clan_empire.clan_members where account_id=other.account_id;
    return yes;
   end if;
   if me.role<>'leader' then return no; end if;
   if p_action='lead' then
    update clan_empire.clan_members set role='officer' where account_id=p_account;
    update clan_empire.clan_members set role='leader' where account_id=other.account_id;
   elsif p_action='raise' and other.role='member' then
    update clan_empire.clan_members set role='officer' where account_id=other.account_id;
   elsif p_action='lower' and other.role='officer' then
    update clan_empire.clan_members set role='member' where account_id=other.account_id;
   else return no; end if;
   return yes;
  elsif p_action='link' then
   if me.role<>'leader' then return no; end if;
   update clan_empire.clans set link=p_data->>'link' where id=v_clan;
   return yes;
  else raise exception 'unknown_clan_action'; end if;
 end if;

 -- Everything that ends with a new wolf in the clan arrives here.
 if (select count(*) from clan_empire.clan_members where clan_id=v_clan)>=most then return '{"error":"clan_full"}'; end if;
 insert into clan_empire.clan_members(account_id,clan_id,role) values(v_account,v_clan,'member') on conflict do nothing returning account_id into v_new;
 if v_new is null then return no; end if;
 delete from clan_empire.clan_offers where account_id=v_account;
 return yes;
end $$;
revoke all on function clan_empire.change_clan_v1(uuid,text,jsonb) from public;
grant execute on function clan_empire.change_clan_v1(uuid,text,jsonb) to render_alpha_hunt;

-- Who may not be raided by this player: the wolves of the same clan.
create function clan_empire.read_clanmates_v1(p_account uuid)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
begin
 if p_account is null or p_account::text is distinct from pg_catalog.current_setting('clan_empire.alpha_account',true)
 then raise exception 'account_scope_denied' using errcode='42501'; end if;
 return (select coalesce(pg_catalog.jsonb_agg(o.account_id),'[]'::jsonb) from clan_empire.clan_members m
  join clan_empire.clan_members o on o.clan_id=m.clan_id and o.account_id<>m.account_id where m.account_id=p_account);
end $$;
revoke all on function clan_empire.read_clanmates_v1(uuid) from public;
grant execute on function clan_empire.read_clanmates_v1(uuid) to render_alpha_hunt;

-- Both readers serve the holder of a live session; null means it is not valid.
create function clan_empire.read_clan_v1(p_token_hash text,p_subject text)
returns jsonb language sql stable security definer set search_path='' as $$
 with who as (
  select i.account_id,m.clan_id,m.role from clan_empire.telegram_sessions s
  join clan_empire.identities i on i.provider='telegram' and i.subject=s.subject
  left join clan_empire.clan_members m on m.account_id=i.account_id
  where s.token_hash=p_token_hash and s.subject=p_subject
   and s.revoked_at is null and s.expires_at>pg_catalog.clock_timestamp()
 ), wolves as (select clan_id,count(*)::integer as size from clan_empire.clan_members group by clan_id)
 select pg_catalog.jsonb_build_object('now',floor(extract(epoch from pg_catalog.clock_timestamp())*1000)::bigint,
  'mine',(select pg_catalog.jsonb_build_object('name',c.name,'crest',c.crest,'link',c.link,'gold',c.gold,'wood',c.wood,'role',who.role,
    'members',(select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('key',m.key,'name',p.nickname,'role',m.role,'gold',m.gold,'wood',m.wood,'me',m.account_id=who.account_id,
      'den',p.lair_state#>'{levels,den}','build',p.lair_state->'build') order by m.joined_at)
     from clan_empire.clan_members m join clan_empire.characters p on p.account_id=m.account_id where m.clan_id=c.id),
    'offers',case when who.role='member' then '[]'::jsonb else (select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('key',o.key,'kind',o.kind,'name',p.nickname,
      'den',p.lair_state#>'{levels,den}','build',p.lair_state->'build') order by o.created_at),'[]'::jsonb)
     from clan_empire.clan_offers o join clan_empire.characters p on p.account_id=o.account_id where o.clan_id=c.id) end)
   from clan_empire.clans c where c.id=who.clan_id),
  'asked',(select o.clan_id from clan_empire.clan_offers o where o.account_id=who.account_id and o.kind='ask'),
  'invites',(select coalesce(pg_catalog.jsonb_agg(o.clan_id order by o.created_at),'[]'::jsonb) from clan_empire.clan_offers o where o.account_id=who.account_id and o.kind='invite'),
  'clans',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id',c.id,'name',c.name,'crest',c.crest,'size',w.size) order by w.size desc,c.created_at),'[]'::jsonb)
   from clan_empire.clans c join wolves w on w.clan_id=c.id))
 from who;
$$;
revoke all on function clan_empire.read_clan_v1(text,text) from public;
grant execute on function clan_empire.read_clan_v1(text,text) to clan_empire_snapshot_v2_runtime;

-- Banners over the homes of the world map.
create function clan_empire.read_banners_v1(p_token_hash text,p_subject text)
returns jsonb language sql stable security definer set search_path='' as $$
 select pg_catalog.jsonb_build_object('role',own.role,'homes',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
    'home',p.lair_state#>'{map,home}','name',c.name,'crest',c.crest,'mine',c.id is not distinct from own.clan_id)),'[]'::jsonb)
   from clan_empire.clan_members m join clan_empire.clans c on c.id=m.clan_id
   join clan_empire.characters p on p.account_id=m.account_id where p.lair_state#>'{map,home}' is not null))
 from clan_empire.telegram_sessions s
 join clan_empire.identities i on i.provider='telegram' and i.subject=s.subject
 left join clan_empire.clan_members own on own.account_id=i.account_id
 where s.token_hash=p_token_hash and s.subject=p_subject
  and s.revoked_at is null and s.expires_at>pg_catalog.clock_timestamp();
$$;
revoke all on function clan_empire.read_banners_v1(text,text) from public;
grant execute on function clan_empire.read_banners_v1(text,text) to clan_empire_snapshot_v2_runtime;
commit;
