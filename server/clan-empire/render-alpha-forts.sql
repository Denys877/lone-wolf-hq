-- Apply once as the table owner on the isolated Render alpha database,
-- after render-alpha-marked.sql.
-- Four strongholds in the middle of the map, one row each, empty at first. No
-- existing table, row or function is changed. The game role never touches the
-- table, only the functions below; the treasury of a clan grows through them.
begin;
set local lock_timeout='5s';
do $$ begin
 if to_regprocedure('clan_empire.read_banners_v1(text,text)') is null
 then raise exception 'clans migration required'; end if;
end $$;
create table clan_empire.forts(
 id integer primary key check(id between 1 and 4),
 state jsonb not null default '{}'::jsonb check(jsonb_typeof(state)='object' and octet_length(state::text)<131072),
 updated_at timestamptz not null default clock_timestamp()
);
insert into clan_empire.forts(id) select generate_series(1,4);
alter table clan_empire.forts enable row level security;
revoke all on clan_empire.forts from public;

-- Internal: the strongholds, the banners and who belongs to which clan.
create function clan_empire.forts_world_v1(p_account uuid)
returns jsonb language sql stable security definer set search_path='' as $$
 select pg_catalog.jsonb_build_object('me',p_account,
  'clan',(select clan_id from clan_empire.clan_members where account_id=p_account),
  'forts',(select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id',f.id,'state',f.state) order by f.id) from clan_empire.forts f),
  'clans',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id',c.id,'name',c.name,'crest',c.crest)),'[]'::jsonb) from clan_empire.clans c),
  'members',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('k',m.account_id,'c',m.clan_id,'n',p.nickname)),'[]'::jsonb)
   from clan_empire.clan_members m join clan_empire.characters p on p.account_id=m.account_id));
$$;
revoke all on function clan_empire.forts_world_v1(uuid) from public;

-- For a player's own transaction. With the lock everybody else waits until the
-- battles counted here are saved; without it the answer is only looked at.
create function clan_empire.lock_forts_v1(p_account uuid,p_lock boolean)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
begin
 if p_account is null or p_account::text is distinct from pg_catalog.current_setting('clan_empire.alpha_account',true)
 then raise exception 'account_scope_denied' using errcode='42501'; end if;
 if p_lock then perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('clan_empire:forts:v1',0)); end if;
 return clan_empire.forts_world_v1(p_account);
end $$;
revoke all on function clan_empire.lock_forts_v1(uuid,boolean) from public;
grant execute on function clan_empire.lock_forts_v1(uuid,boolean) to render_alpha_hunt;

-- All four at once, and what they earned for the treasuries meanwhile.
create function clan_empire.save_forts_v1(p_account uuid,p_data jsonb)
returns boolean language plpgsql volatile security definer set search_path='' as $$
declare n integer;
begin
 if p_account is null or p_account::text is distinct from pg_catalog.current_setting('clan_empire.alpha_account',true)
 then raise exception 'account_scope_denied' using errcode='42501'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('clan_empire:forts:v1',0));
 update clan_empire.forts f set state=e->'state',updated_at=pg_catalog.clock_timestamp()
  from pg_catalog.jsonb_array_elements(p_data->'forts') e where f.id=(e->>'id')::integer;
 get diagnostics n=row_count;
 if n<>4 then return false; end if;
 if exists(select 1 from pg_catalog.jsonb_array_elements(p_data->'income') e where (e->>'gold')::bigint not between 0 and 10000000 or (e->>'wood')::bigint not between 0 and 10000000)
 then return false; end if;
 perform 1 from clan_empire.clans where id in (select (e->>'c')::uuid from pg_catalog.jsonb_array_elements(p_data->'income') e) order by id for update;
 update clan_empire.clans c set gold=c.gold+(e->>'gold')::bigint,wood=c.wood+(e->>'wood')::bigint
  from pg_catalog.jsonb_array_elements(p_data->'income') e where c.id=(e->>'c')::uuid;
 return true;
end $$;
revoke all on function clan_empire.save_forts_v1(uuid,jsonb) from public;
grant execute on function clan_empire.save_forts_v1(uuid,jsonb) to render_alpha_hunt;

-- For the holder of a live session only; null means the session is not valid.
create function clan_empire.read_forts_v1(p_token_hash text,p_subject text)
returns jsonb language sql stable security definer set search_path='' as $$
 select clan_empire.forts_world_v1(i.account_id)
 from clan_empire.telegram_sessions s
 join clan_empire.identities i on i.provider='telegram' and i.subject=s.subject
 where s.token_hash=p_token_hash and s.subject=p_subject
  and s.revoked_at is null and s.expires_at>pg_catalog.clock_timestamp();
$$;
revoke all on function clan_empire.read_forts_v1(text,text) from public;
grant execute on function clan_empire.read_forts_v1(text,text) to clan_empire_snapshot_v2_runtime;
commit;
