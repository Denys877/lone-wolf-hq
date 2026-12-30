-- Apply once as the table owner on the isolated Render alpha database,
-- after render-alpha-burning.sql.
-- The level of a clan speeds up the lairs of its wolves: the reader of the own lair
-- and one new function tell the server this level; no lair row changes here.
-- An invitation remembers the wolf who sent it, and the list of clans names the
-- leaders. Invitations sent before stay without a name. An older server keeps
-- working: it ignores the new column and the new keys.
begin;
set local lock_timeout='5s';
do $$ begin
 if to_regprocedure('clan_empire.clan_size_v1(integer)') is null or to_regprocedure('clan_empire.read_clan_work_v1(text,text)') is null
 then raise exception 'clan migrations required'; end if;
end $$;
alter table clan_empire.clan_offers add column inviter uuid references clan_empire.accounts(id) on delete set null;

-- The bodies of render-alpha-clan-levels.sql with the inviter and the leaders.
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
     insert into clan_empire.clan_offers(account_id,clan_id,kind,inviter) values(v_account,v_clan,'invite',p_account);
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
  'hosts',(select coalesce(pg_catalog.jsonb_object_agg(o.clan_id,pg_catalog.jsonb_build_object('name',p.nickname,'role',m.role)),'{}'::jsonb) from clan_empire.clan_offers o
   join clan_empire.clan_members m on m.account_id=o.inviter and m.clan_id=o.clan_id join clan_empire.characters p on p.account_id=o.inviter
   where o.account_id=who.account_id and o.kind='invite'),
  'clans',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id',c.id,'name',c.name,'crest',c.crest,'level',c.level,'size',w.size,'leader',p.nickname) order by w.size desc,c.created_at),'[]'::jsonb)
   from clan_empire.clans c join wolves w on w.clan_id=c.id
   left join clan_empire.clan_members m on m.clan_id=c.id and m.role='leader' left join clan_empire.characters p on p.account_id=m.account_id))
 from who;
$$;

create function clan_empire.clan_perk_v1(p_account uuid) returns integer language plpgsql stable security definer set search_path='' as $$
begin
 if p_account is null or p_account::text is distinct from pg_catalog.current_setting('clan_empire.alpha_account',true)
 then raise exception 'account_scope_denied' using errcode='42501'; end if;
 return coalesce((select c.level from clan_empire.clan_members m join clan_empire.clans c on c.id=m.clan_id where m.account_id=p_account),0);
end $$;
revoke all on function clan_empire.clan_perk_v1(uuid) from public;
grant execute on function clan_empire.clan_perk_v1(uuid) to render_alpha_hunt;

-- The body of render-alpha-welcome.sql with the level of the clan.
create or replace function clan_empire.read_lair_state_v1(p_token_hash text,p_subject text)
returns jsonb language sql stable security definer set search_path='' as $$
 select case when c.lair_state is null then '{}'::jsonb
  when f.subject is not null and (f.gift1_at is null or
    (f.gift5_at is null and clan_empire.reached_level_v1(c.account_id,5)) or
    (a.account_id is not null and a.gifts_opened_at is null))
   then c.lair_state || '{"welcomeDue":true}'::jsonb || k.perk
  else c.lair_state || k.perk end
 from clan_empire.telegram_sessions s
 join clan_empire.identities i on i.provider='telegram' and i.subject=s.subject
 join clan_empire.characters c on c.account_id=i.account_id
 left join clan_empire.referrals f on f.subject=i.subject
 left join clan_empire.referral_answers a on a.account_id=c.account_id
 cross join lateral (select pg_catalog.jsonb_build_object('clanLevel',coalesce((select l.level from clan_empire.clan_members m
   join clan_empire.clans l on l.id=m.clan_id where m.account_id=c.account_id),0)) as perk) k
 where s.token_hash=p_token_hash and s.subject=p_subject
  and s.revoked_at is null and s.expires_at>pg_catalog.clock_timestamp();
$$;
commit;
