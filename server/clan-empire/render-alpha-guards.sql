-- Apply once as the table owner on the isolated Render alpha database,
-- after render-alpha-clan-work.sql.
-- Squads that guard the lair of a clanmate. Like a raid, such a squad lives in
-- the row of its owner: no table, column or row changes. Three readers of raids
-- also list the guards now; servers before this one skip what they do not know.
begin;
set local lock_timeout='5s';
do $$ begin
 if to_regprocedure('clan_empire.read_clan_work_v1(text,text)') is null
 then raise exception 'clan work migration required'; end if;
end $$;

create index characters_guard_v1 on clan_empire.characters ((lair_state#>>'{army,guard,v}'))
 where lair_state#>>'{army,guard,v}' is not null;

-- Raids on a lair and the squads of clanmates that protect it. Whoever leaves
-- the clan stops protecting at once. For the functions below only.
create function clan_empire.lair_raids_v1(p_lair uuid)
returns jsonb language sql stable set search_path='' as $$
 select (select coalesce(pg_catalog.jsonb_agg(x.r),'[]'::jsonb) from (
   select pg_catalog.jsonb_build_object('name',c.nickname,'strike',c.lair_state#>'{army,strike}') as r
    from clan_empire.characters c where c.lair_state#>>'{army,strike,v}'=p_lair::text
   union all
   select pg_catalog.jsonb_build_object('name',c.nickname,'guard',c.lair_state#>'{army,guard}')
    from clan_empire.characters c join clan_empire.clan_members h on h.account_id=c.account_id join clan_empire.clan_members o on o.clan_id=h.clan_id
    where c.lair_state#>>'{army,guard,v}'=p_lair::text and o.account_id::text=p_lair::text) x);
$$;
revoke all on function clan_empire.lair_raids_v1(uuid) from public;

create or replace function clan_empire.read_strikes_v1(p_account uuid)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
begin
 if p_account is null or p_account::text is distinct from pg_catalog.current_setting('clan_empire.alpha_account',true)
 then raise exception 'account_scope_denied' using errcode='42501'; end if;
 return clan_empire.lair_raids_v1(p_account);
end $$;

create or replace function clan_empire.lock_rival_v1(p_account uuid,p_rival uuid)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare v_state jsonb;
begin
 if p_account is null or p_rival is null or p_account=p_rival or p_account::text is distinct from pg_catalog.current_setting('clan_empire.alpha_account',true)
 then raise exception 'account_scope_denied' using errcode='42501'; end if;
 select c.lair_state into v_state from clan_empire.characters c where c.account_id=p_rival for update nowait;
 return pg_catalog.jsonb_build_object('state',v_state,'strikes',clan_empire.lair_raids_v1(p_rival));
end $$;

create or replace function clan_empire.read_lair_strikes_v1(p_token_hash text,p_subject text)
returns jsonb language sql stable security definer set search_path='' as $$
 select clan_empire.lair_raids_v1(i.account_id)
 from clan_empire.telegram_sessions s
 join clan_empire.identities i on i.provider='telegram' and i.subject=s.subject
 where s.token_hash=p_token_hash and s.subject=p_subject
  and s.revoked_at is null and s.expires_at>pg_catalog.clock_timestamp();
$$;

-- Only the owner of a squad that has come home from this very lair may write
-- there: the raids it has seen are counted before the squad is taken back.
create function clan_empire.save_guarded_v1(p_account uuid,p_host uuid,p_state jsonb)
returns boolean language plpgsql volatile security definer set search_path='' as $$
begin
 if p_account is null or p_host is null or p_account=p_host or p_account::text is distinct from pg_catalog.current_setting('clan_empire.alpha_account',true)
  or not exists(select 1 from clan_empire.characters c where c.account_id=p_account
   and c.lair_state#>>'{army,guard,v}'=p_host::text
   and (c.lair_state#>>'{army,guard,end}')::bigint<=extract(epoch from pg_catalog.clock_timestamp())*1000)
 then raise exception 'account_scope_denied' using errcode='42501'; end if;
 update clan_empire.characters c set lair_state=p_state
  where c.account_id=p_host and c.lair_state#>'{map,home}'=p_state#>'{map,home}';
 return found;
end $$;
revoke all on function clan_empire.save_guarded_v1(uuid,uuid,jsonb) from public;
grant execute on function clan_empire.save_guarded_v1(uuid,uuid,jsonb) to render_alpha_hunt;
commit;
