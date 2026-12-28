-- Apply once as the table owner on the isolated Render alpha database,
-- after render-alpha-forts.sql.
-- The first district grows from 30 by 30 to 200 by 200 cells. This file adds
-- the tables and readers of a district; lair/move-district.mjs then moves the
-- lairs inside the same transaction. The readers of the small map stop here,
-- so a server that still runs the old version cannot write old cells.
begin;
set local lock_timeout='5s';
do $$ begin
 if to_regprocedure('clan_empire.read_forts_v1(text,text)') is null
 then raise exception 'forts migration required'; end if;
end $$;

-- One row for every district that has been opened. Names live in the game.
create table clan_empire.districts(
 id integer primary key check(id between 1 and 99),
 size integer not null check(size between 30 and 1000),
 capacity integer not null check(capacity between 1 and 10000),
 opened_at timestamptz not null default clock_timestamp()
);
insert into clan_empire.districts(id,size,capacity) values(1,200,1000);
-- A place a squad has set out for. The key makes two takers impossible.
create table clan_empire.map_taken(
 district integer not null references clan_empire.districts(id),
 place text not null check(place ~ '^s[0-9]{1,2}\.[0-9]{1,2}\.[0-9]{1,6}$'),
 until bigint not null,
 primary key(district,place)
);
create index map_taken_until on clan_empire.map_taken(until);
-- Everything the move changes, exactly as it was before.
create table clan_empire.map_before(
 kind text not null check(kind in ('lair','fort')),
 id text not null,
 state jsonb not null,
 saved_at timestamptz not null default clock_timestamp(),
 primary key(kind,id)
);
alter table clan_empire.districts enable row level security;
alter table clan_empire.map_taken enable row level security;
alter table clan_empire.map_before enable row level security;
revoke all on clan_empire.districts,clan_empire.map_taken,clan_empire.map_before from public;
alter table clan_empire.forts add column district integer not null default 1 references clan_empire.districts(id);

-- A lair without a district lives in the first one.
create unique index characters_district_home_v1 on clan_empire.characters ((coalesce(lair_state#>>'{map,d}','1')),(lair_state#>>'{map,home}'))
 where lair_state#>>'{map,home}' is not null;
drop index clan_empire.characters_map_home_v1;
-- The sector of a home: 25 by 25 cells, eight in a row.
create index characters_sector_v1 on clan_empire.characters ((coalesce(lair_state#>>'{map,d}','1')),
 ((((lair_state#>>'{map,home}')::integer/200)/25)*8+((lair_state#>>'{map,home}')::integer%200)/25)) where lair_state#>>'{map,home}' is not null;

create or replace function clan_empire.lock_world_v1(p_account uuid) returns jsonb language plpgsql volatile security definer set search_path='' as $$
begin raise exception 'small_map_closed'; end $$;
create or replace function clan_empire.lock_world_v2(p_account uuid) returns jsonb language plpgsql volatile security definer set search_path='' as $$
begin raise exception 'small_map_closed'; end $$;
create or replace function clan_empire.lock_forts_v1(p_account uuid,p_lock boolean) returns jsonb language plpgsql volatile security definer set search_path='' as $$
begin raise exception 'small_map_closed'; end $$;
create or replace function clan_empire.read_world_v1(p_token_hash text,p_subject text) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin raise exception 'small_map_closed'; end $$;
create or replace function clan_empire.read_world_v2(p_token_hash text,p_subject text) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin raise exception 'small_map_closed'; end $$;

create function clan_empire.own_account_v1(p_account uuid) returns void language plpgsql stable security definer set search_path='' as $$
begin
 if p_account is null or p_account::text is distinct from pg_catalog.current_setting('clan_empire.alpha_account',true)
 then raise exception 'account_scope_denied' using errcode='42501'; end if;
end $$;
revoke all on function clan_empire.own_account_v1(uuid) from public;

-- Settling and moving: one at a time in a district, then a fresh list of cells.
create function clan_empire.lock_homes_v1(p_account uuid,p_district integer)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
begin
 perform clan_empire.own_account_v1(p_account);
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('clan_empire:homes:'||p_district,0));
 return (select coalesce(pg_catalog.jsonb_agg((c.lair_state#>>'{map,home}')::integer),'[]'::jsonb) from clan_empire.characters c
  where coalesce(c.lair_state#>>'{map,d}','1')=p_district::text and c.lair_state#>>'{map,home}' is not null and c.account_id<>p_account);
end $$;
revoke all on function clan_empire.lock_homes_v1(uuid,integer) from public;
grant execute on function clan_empire.lock_homes_v1(uuid,integer) to render_alpha_hunt;

-- How many lairs stand in this sector and in the whole district.
create function clan_empire.count_homes_v1(p_account uuid,p_district integer,p_sector integer)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
begin
 perform clan_empire.own_account_v1(p_account);
 return pg_catalog.jsonb_build_object(
  'here',(select count(*) from clan_empire.characters c where coalesce(c.lair_state#>>'{map,d}','1')=p_district::text and c.lair_state#>>'{map,home}' is not null
   and (((c.lair_state#>>'{map,home}')::integer/200)/25)*8+((c.lair_state#>>'{map,home}')::integer%200)/25=p_sector),
  'all',(select count(*) from clan_empire.characters c where coalesce(c.lair_state#>>'{map,d}','1')=p_district::text and c.lair_state#>>'{map,home}' is not null));
end $$;
revoke all on function clan_empire.count_homes_v1(uuid,integer,integer) from public;
grant execute on function clan_empire.count_homes_v1(uuid,integer,integer) to render_alpha_hunt;

-- False when somebody else was first. Marks nobody needs any more go away.
create function clan_empire.take_place_v1(p_account uuid,p_district integer,p_place text,p_until bigint)
returns boolean language plpgsql volatile security definer set search_path='' as $$
declare v_now bigint:=(extract(epoch from pg_catalog.clock_timestamp())*1000)::bigint;
begin
 perform clan_empire.own_account_v1(p_account);
 if p_until<=v_now or p_until>v_now+86400000 then return false; end if;
 delete from clan_empire.map_taken t using (select x.district,x.place from clan_empire.map_taken x where x.until<v_now-3600000 order by x.until limit 20 for update skip locked) old
  where t.district=old.district and t.place=old.place;
 insert into clan_empire.map_taken(district,place,until) values(p_district,p_place,p_until) on conflict do nothing;
 return found;
end $$;
revoke all on function clan_empire.take_place_v1(uuid,integer,text,bigint) from public;
grant execute on function clan_empire.take_place_v1(uuid,integer,text,bigint) to render_alpha_hunt;

-- The neighbour on this cell and the raids on its way there. Raids on one lair
-- wait for each other; raids on different lairs do not.
create function clan_empire.lock_target_v1(p_account uuid,p_district integer,p_home integer)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare v_row jsonb; v_key uuid;
begin
 perform clan_empire.own_account_v1(p_account);
 perform pg_catalog.pg_advisory_xact_lock_shared(pg_catalog.hashtextextended('clan_empire:homes:'||p_district,0));
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('clan_empire:target:'||p_district||':'||p_home,0));
 select c.account_id,pg_catalog.jsonb_build_object('key',c.account_id,'name',c.nickname,'den',c.lair_state#>'{levels,den}','build',c.lair_state->'build','home',c.lair_state#>'{map,home}',
   'shield',c.lair_state#>'{map,shield}','struck',c.lair_state#>'{map,struck}') into v_key,v_row
  from clan_empire.characters c where coalesce(c.lair_state#>>'{map,d}','1')=p_district::text and c.lair_state#>>'{map,home}'=p_home::text and c.account_id<>p_account;
 if v_key is null then return null; end if;
 return pg_catalog.jsonb_build_object('row',v_row,'strikes',(select coalesce(pg_catalog.jsonb_agg(c.lair_state#>'{army,strike}'),'[]'::jsonb)
  from clan_empire.characters c where c.lair_state#>>'{army,strike,v}'=v_key::text and c.account_id<>p_account));
end $$;
revoke all on function clan_empire.lock_target_v1(uuid,integer,integer) from public;
grant execute on function clan_empire.lock_target_v1(uuid,integer,integer) to render_alpha_hunt;

-- The strongholds as before, but only with the wolves and clans they name.
create or replace function clan_empire.forts_world_v1(p_account uuid)
returns jsonb language sql stable security definer set search_path='' as $$
 with named as (select distinct s->>'k' as k from clan_empire.forts f,
   lateral pg_catalog.jsonb_array_elements(coalesce(f.state->'squads','[]'::jsonb)||coalesce(f.state->'coming','[]'::jsonb)) s),
  wolves as (select m.account_id,m.clan_id,p.nickname from clan_empire.clan_members m join clan_empire.characters p on p.account_id=m.account_id
   where m.account_id=p_account or m.account_id in (select k::uuid from named)),
  own as (select clan_id from clan_empire.clan_members where account_id=p_account)
 select pg_catalog.jsonb_build_object('me',p_account,'clan',(select clan_id from own),
  'forts',(select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id',f.id,'state',f.state) order by f.id) from clan_empire.forts f where f.district=1),
  'clans',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id',c.id,'name',c.name,'crest',c.crest)),'[]'::jsonb) from clan_empire.clans c
   where c.id in (select clan_id from wolves) or c.id::text in (select f.state->>'clan' from clan_empire.forts f where f.state->>'clan' is not null)),
  'members',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('k',account_id,'c',clan_id,'n',nickname)),'[]'::jsonb) from wolves));
$$;
revoke all on function clan_empire.forts_world_v1(uuid) from public;
create function clan_empire.lock_forts_v2(p_account uuid,p_lock boolean)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
begin
 perform clan_empire.own_account_v1(p_account);
 if p_lock then perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('clan_empire:forts:v1',0)); end if;
 return clan_empire.forts_world_v1(p_account);
end $$;
revoke all on function clan_empire.lock_forts_v2(uuid,boolean) from public;
grant execute on function clan_empire.lock_forts_v2(uuid,boolean) to render_alpha_hunt;

-- The whole district for the memory of the server, which shows every player
-- only a part of it. Needs a live session; null means it is not valid.
create function clan_empire.read_district_v1(p_token_hash text,p_subject text,p_district integer)
returns jsonb language sql stable security definer set search_path='' as $$
 select pg_catalog.jsonb_build_object(
  'now',floor(extract(epoch from pg_catalog.clock_timestamp())*1000)::bigint,
  'players',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
    'key',w.account_id,'subject',i.subject,'name',w.nickname,'den',w.l#>'{levels,den}','build',w.l->'build','home',w.l#>'{map,home}',
    'shield',w.l#>'{map,shield}','struck',w.l#>'{map,struck}','march',w.march-'units'-'loot','strike',w.strike-'units',
    'squad',w.squad-'units','boss',w.l#>'{map,boss}','clan',m.clan_id,'role',m.role)),'[]'::jsonb)
   from (select c.account_id,c.nickname,c.lair_state||'{}'::jsonb as l,nullif(c.lair_state#>'{army,march}','null'::jsonb) as march,
      nullif(c.lair_state#>'{army,strike}','null'::jsonb) as strike,nullif(c.lair_state#>'{army,boss}','null'::jsonb) as squad from clan_empire.characters c
     where coalesce(c.lair_state#>>'{map,d}','1')=p_district::text and c.lair_state#>>'{map,home}' is not null offset 0) w
   join clan_empire.identities i on i.account_id=w.account_id and i.provider='telegram'
   left join clan_empire.clan_members m on m.account_id=w.account_id),
  'clans',(select coalesce(pg_catalog.jsonb_object_agg(c.id,pg_catalog.jsonb_build_object('name',c.name,'crest',c.crest)),'{}'::jsonb) from clan_empire.clans c),
  'forts',(select clan_empire.forts_world_v1(null)),
  'taken',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(t.place,t.until)),'[]'::jsonb) from clan_empire.map_taken t
   where t.district=p_district and t.until>extract(epoch from pg_catalog.clock_timestamp())*1000))
 from clan_empire.telegram_sessions s
 where s.token_hash=p_token_hash and s.subject=p_subject and s.revoked_at is null and s.expires_at>pg_catalog.clock_timestamp();
$$;
revoke all on function clan_empire.read_district_v1(text,text,integer) from public;
grant execute on function clan_empire.read_district_v1(text,text,integer) to clan_empire_snapshot_v2_runtime;
commit;
