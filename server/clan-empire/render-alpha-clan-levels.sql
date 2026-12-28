-- Apply once as the table owner on the isolated Render alpha database,
-- after render-alpha-district.sql.
-- A clan grows for its treasury: levels 1 to 5, from 20 to 30 wolves. The notes
-- of the camp board also give moon dust. Every clan starts at level 1.
begin;
set local lock_timeout='5s';
do $$ begin
 if to_regprocedure('clan_empire.read_district_v1(text,text,integer)') is null or to_regprocedure('clan_empire.claim_quest_v1(uuid,text)') is null
 then raise exception 'district migration required'; end if;
end $$;
alter table clan_empire.clans add column level integer not null default 1 check(level between 1 and 5);
create function clan_empire.clan_size_v1(p_level integer) returns integer language sql immutable set search_path='' as $$
 select case p_level when 5 then 30 when 4 then 27 when 3 then 24 when 2 then 22 else 20 end;
$$;
revoke all on function clan_empire.clan_size_v1(integer) from public;

-- The body of render-alpha-clans.sql with the size of the clan taken from its
-- level and one more action, "grow".
create or replace function clan_empire.change_clan_v1(p_account uuid,p_action text,p_data jsonb)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
 no constant jsonb:='{"error":"lair_unavailable"}';
 yes constant jsonb:='{"clan":true}';
 most integer;
 v_level integer;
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
  select level into v_level from clan_empire.clans where id=v_clan for update;
  if not found then return no; end if;
  most:=clan_empire.clan_size_v1(v_level);
  select * into offer from clan_empire.clan_offers where account_id=p_account and clan_id=v_clan;
  if p_action='join' and offer.kind is distinct from 'invite' then return no; end if;
  if (select count(*) from clan_empire.clan_members where clan_id=v_clan)>=most then return '{"error":"clan_full"}'; end if;
  if offer.kind='invite' then v_account:=p_account;
  else
   if offer.kind='ask' or (select count(*) from clan_empire.clan_offers where clan_id=v_clan and kind='ask')>=20 then return no; end if;
   delete from clan_empire.clan_offers where account_id=p_account and kind='ask';
   insert into clan_empire.clan_offers(account_id,clan_id,kind) values(p_account,v_clan,'ask');
   return yes;
  end if;
 else
  if me.account_id is null then return no; end if;
  v_clan:=me.clan_id;
  select level into v_level from clan_empire.clans where id=v_clan for update;
  most:=clan_empire.clan_size_v1(v_level);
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
  -- Only the leader spends the treasury, and only for the very next level.
  if p_action='grow' then
   if me.role<>'leader' or v_level>=5 or (p_data->>'level')::integer is distinct from v_level+1 then return no; end if;
   update clan_empire.clans c set level=v_level+1,gold=c.gold-p.gold,wood=c.wood-p.wood
    from (values(2,5000,2000),(3,20000,6000),(4,60000,15000),(5,150000,35000)) p(level,gold,wood)
    where c.id=v_clan and p.level=v_level+1 and c.gold>=p.gold and c.wood>=p.wood;
   return case when found then yes else '{"error":"clan_treasury_low"}'::jsonb end;
  end if;
  if me.role='member' then return no; end if;
  if p_action='refuse' then
   delete from clan_empire.clan_offers where key=(p_data->>'key')::uuid and clan_id=v_clan;
   return case when found then yes else no end;
  end if;
  if p_action='invite' then
   select c.account_id into v_account from clan_empire.characters c
    where c.lair_state#>>'{map,home}'=p_data->>'cell' and c.account_id<>p_account
     and coalesce(c.lair_state#>>'{map,d}','1')=(select coalesce(w.lair_state#>>'{map,d}','1') from clan_empire.characters w where w.account_id=p_account) limit 1;
   if v_account is null or exists(select 1 from clan_empire.clan_members where account_id=v_account) then return no; end if;
   select * into offer from clan_empire.clan_offers where account_id=v_account and clan_id=v_clan;
   if offer.kind is distinct from 'ask' then
    if offer.kind is null then
     if (select count(*) from clan_empire.clan_offers where clan_id=v_clan and kind='invite')>=20 then return no; end if;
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

create or replace function clan_empire.read_clan_v1(p_token_hash text,p_subject text)
returns jsonb language sql stable security definer set search_path='' as $$
 with who as (
  select i.account_id,m.clan_id,m.role from clan_empire.telegram_sessions s
  join clan_empire.identities i on i.provider='telegram' and i.subject=s.subject
  left join clan_empire.clan_members m on m.account_id=i.account_id
  where s.token_hash=p_token_hash and s.subject=p_subject
   and s.revoked_at is null and s.expires_at>pg_catalog.clock_timestamp()
 ), wolves as (select clan_id,count(*)::integer as size from clan_empire.clan_members group by clan_id)
 select pg_catalog.jsonb_build_object('now',floor(extract(epoch from pg_catalog.clock_timestamp())*1000)::bigint,
  'mine',(select pg_catalog.jsonb_build_object('name',c.name,'crest',c.crest,'level',c.level,'link',c.link,'gold',c.gold,'wood',c.wood,'role',who.role,
    'members',(select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('key',m.key,'name',p.nickname,'role',m.role,'gold',m.gold,'wood',m.wood,'me',m.account_id=who.account_id,
      'den',p.lair_state#>'{levels,den}','build',p.lair_state->'build') order by m.joined_at)
     from clan_empire.clan_members m join clan_empire.characters p on p.account_id=m.account_id where m.clan_id=c.id),
    'offers',case when who.role='member' then '[]'::jsonb else (select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('key',o.key,'kind',o.kind,'name',p.nickname,
      'den',p.lair_state#>'{levels,den}','build',p.lair_state->'build') order by o.created_at),'[]'::jsonb)
     from clan_empire.clan_offers o join clan_empire.characters p on p.account_id=o.account_id where o.clan_id=c.id) end)
   from clan_empire.clans c where c.id=who.clan_id),
  'asked',(select o.clan_id from clan_empire.clan_offers o where o.account_id=who.account_id and o.kind='ask'),
  'invites',(select coalesce(pg_catalog.jsonb_agg(o.clan_id order by o.created_at),'[]'::jsonb) from clan_empire.clan_offers o where o.account_id=who.account_id and o.kind='invite'),
  'clans',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id',c.id,'name',c.name,'crest',c.crest,'level',c.level,'size',w.size) order by w.size desc,c.created_at),'[]'::jsonb)
   from clan_empire.clans c join wolves w on w.clan_id=c.id))
 from who;
$$;

-- The body of render-alpha-quests.sql with moon dust.
create or replace function clan_empire.claim_quest_v1(p_account uuid,p_quest text)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
 v_now timestamptz; v_start timestamptz; v_end timestamptz;
 v_target integer; v_gold bigint; v_xp bigint; v_metric text; v_reward jsonb; v_ms bigint; v_dust text;
begin
 if p_account is null or p_account::text is distinct from pg_catalog.current_setting('clan_empire.alpha_account',true)
 then raise exception 'account_scope_denied' using errcode='42501'; end if;
 case p_quest
  when 'daily_hunts' then v_target:=3; v_gold:=15; v_xp:=30; v_metric:='hunts';
  when 'daily_wins' then v_target:=2; v_gold:=20; v_xp:=40; v_metric:='wins';
  when 'weekly_hunts' then v_target:=20; v_gold:=100; v_xp:=150; v_metric:='hunts';
  when 'weekly_wins' then v_target:=15; v_gold:=150; v_xp:=200; v_metric:='wins';
  else raise exception 'unknown_quest';
 end case;
 -- Serialize with hunts and with the other device of the same player.
 perform 1 from clan_empire.characters where account_id=p_account for update;
 if not found then raise exception 'unknown_character'; end if;
 v_now:=pg_catalog.clock_timestamp();
 if p_quest like 'daily%' then
  v_start:=pg_catalog.date_trunc('day',v_now at time zone 'UTC') at time zone 'UTC'; v_end:=v_start+interval '24 hours';
 else
  v_start:=pg_catalog.date_trunc('week',v_now at time zone 'UTC') at time zone 'UTC'; v_end:=v_start+interval '168 hours';
 end if;
 v_ms:=(extract(epoch from v_start)*1000)::bigint;
 select q.reward into v_reward from clan_empire.quest_claims q where q.account_id=p_account and q.quest_id=p_quest and q.period_start=v_start;
 if found then return pg_catalog.jsonb_build_object('alreadyClaimed',true,'reward',v_reward,'startMs',v_ms); end if;
 if (clan_empire.quest_counts(p_account,v_start,v_end)->>v_metric)::bigint<v_target then raise exception 'quest_incomplete'; end if;
 -- Moon dust: a quarter of an hour for a day, an hour for a week. Only a lair can keep it.
 v_dust:=case when p_quest like 'daily%' then 'q' else 'h' end;
 v_reward:=pg_catalog.jsonb_build_object('gold',v_gold,'crystals',0,'xp',v_xp);
 update clan_empire.characters c set lair_state=pg_catalog.jsonb_set(c.lair_state,'{dust}',d.dust||pg_catalog.jsonb_build_object(v_dust,least(99,(d.dust->>v_dust)::integer+1)))
  from (select coalesce(nullif(x.lair_state->'dust','null'::jsonb),'{"q":0,"h":0,"e":0,"day":0,"d":0,"n":0}'::jsonb) as dust from clan_empire.characters x where x.account_id=p_account and x.lair_state is not null) d
  where c.account_id=p_account;
 if found then v_reward:=v_reward||pg_catalog.jsonb_build_object('dust',pg_catalog.jsonb_build_object(v_dust,1)); end if;
 insert into clan_empire.quest_claims(account_id,quest_id,period_start,reward) values(p_account,p_quest,v_start,v_reward);
 perform clan_empire.apply_wallet_event(p_account,'quest:'||p_quest||':'||v_ms::text,v_gold,0);
 update clan_empire.characters set total_xp=total_xp+v_xp where account_id=p_account;
 return pg_catalog.jsonb_build_object('alreadyClaimed',false,'reward',v_reward,'startMs',v_ms);
end $$;
commit;
