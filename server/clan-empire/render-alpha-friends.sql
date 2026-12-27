-- Players of the server for the panel in the camp, and everybody's own list of
-- friends. Adds one table; no existing row is touched. A player is known to
-- others only by "key", a one-way value: account and Telegram ids stay inside.
begin;
set local lock_timeout='5s';
do $$ begin
 if to_regprocedure('clan_empire.read_banners_v1(text,text)') is null
 then raise exception 'clans migration required'; end if;
end $$;

create table clan_empire.friends(
 account_id uuid not null references clan_empire.accounts(id) on delete cascade,
 friend_id uuid not null references clan_empire.accounts(id) on delete cascade,
 created_at timestamptz not null default clock_timestamp(),
 primary key(account_id,friend_id),
 check(account_id<>friend_id)
);
create index friends_friend on clan_empire.friends(friend_id);
alter table clan_empire.friends enable row level security;
revoke all on clan_empire.friends from public;

create function clan_empire.player_key_v1(p_account uuid)
returns text language sql immutable strict security invoker set search_path='' as $$
 select pg_catalog.md5('clan_empire.player:'||p_account::text);
$$;
revoke all on function clan_empire.player_key_v1(uuid) from public;

-- p_online: the Telegram subjects that are in the game now, a JSON list kept in
-- the memory of the server. At most 500 wolves: the reader, friends, those
-- online, then the strongest.
create function clan_empire.read_players_v1(p_token_hash text,p_subject text,p_online text)
returns jsonb language sql stable security definer set search_path='' as $$
 with who as (
  select i.account_id from clan_empire.telegram_sessions s
  join clan_empire.identities i on i.provider='telegram' and i.subject=s.subject
  join clan_empire.characters c on c.account_id=i.account_id
  where s.token_hash=p_token_hash and s.subject=p_subject
   and s.revoked_at is null and s.expires_at>pg_catalog.clock_timestamp()
 ), here as (
  select distinct i.account_id from pg_catalog.jsonb_array_elements_text(p_online::jsonb) o(subject)
  join clan_empire.identities i on i.provider='telegram' and i.subject=o.subject
 ), wolves as (
  select c.account_id,c.nickname,c.form,c.total_xp,c.rules_version,c.lair_state,
   c.account_id=who.account_id as me,f.friend_id is not null as friend,h.account_id is not null as online
  from who cross join clan_empire.characters c
  left join clan_empire.friends f on f.account_id=who.account_id and f.friend_id=c.account_id
  left join here h on h.account_id=c.account_id
  order by me desc,friend desc,online desc,c.total_xp desc,c.account_id limit 500
 )
 select pg_catalog.jsonb_build_object('now',floor(extract(epoch from pg_catalog.clock_timestamp())*1000)::bigint,
  'total',(select count(*)::integer from clan_empire.characters),
  'players',(select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
    'key',clan_empire.player_key_v1(w.account_id),'name',w.nickname,'form',w.form,'xp',w.total_xp,'base',r.xp_base,'max',r.max_level,
    'me',w.me,'friend',w.friend,'online',w.online,
    'armor',(select t.rarity from clan_empire.inventory_items i join clan_empire.item_templates t on t.id=i.template_id
     where i.account_id=w.account_id and i.equipped and t.slot='armor' limit 1),
    'home',w.lair_state#>'{map,home}','den',w.lair_state#>'{levels,den}','build',w.lair_state->'build',
    'clan',(select pg_catalog.jsonb_build_object('name',c.name,'crest',c.crest) from clan_empire.clan_members m
     join clan_empire.clans c on c.id=m.clan_id where m.account_id=w.account_id))
    order by w.me desc,w.online desc,w.total_xp desc,w.account_id)
   from wolves w join clan_empire.rules r on r.version=w.rules_version))
 from who;
$$;
revoke all on function clan_empire.read_players_v1(text,text,text) from public;
grant execute on function clan_empire.read_players_v1(text,text,text) to clan_empire_snapshot_v2_runtime;

-- "on" states the wish itself, so a repeated request changes nothing.
create function clan_empire.change_friend_v1(p_token_hash text,p_subject text,p_key text,p_on boolean)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare v_me uuid; v_other uuid;
begin
 select i.account_id into v_me from clan_empire.telegram_sessions s
  join clan_empire.identities i on i.provider='telegram' and i.subject=s.subject
  where s.token_hash=p_token_hash and s.subject=p_subject
   and s.revoked_at is null and s.expires_at>pg_catalog.clock_timestamp();
 if v_me is null then return null; end if;
 select c.account_id into v_other from clan_empire.characters c where clan_empire.player_key_v1(c.account_id)=p_key;
 if v_other is null or v_other=v_me then return '{"error":"player_unavailable"}'; end if;
 if not p_on then
  delete from clan_empire.friends where account_id=v_me and friend_id=v_other;
  return '{"friend":false}';
 end if;
 -- One at a time per player, so the limit holds for two devices as well.
 perform 1 from clan_empire.accounts where id=v_me for update;
 if exists(select 1 from clan_empire.friends where account_id=v_me and friend_id=v_other) then return '{"friend":true}'; end if;
 if (select count(*) from clan_empire.friends where account_id=v_me)>=100 then return '{"error":"friends_full"}'; end if;
 insert into clan_empire.friends(account_id,friend_id) values(v_me,v_other) on conflict do nothing;
 return '{"friend":true}';
end $$;
revoke all on function clan_empire.change_friend_v1(text,text,text,boolean) from public;
grant execute on function clan_empire.change_friend_v1(text,text,text,boolean) to clan_empire_runtime;
commit;
