-- Apply once as the table owner on the isolated Render alpha database,
-- after render-alpha-clan-levels.sql.
-- Clanmates help each other to build and share three tasks a week. Three new
-- tables; no existing table, row or function is changed.
begin;
set local lock_timeout='5s';
do $$ begin
 if to_regprocedure('clan_empire.clan_size_v1(integer)') is null
 then raise exception 'clan levels migration required'; end if;
end $$;
-- One wolf helps one construction once. "started" tells two constructions of the same level apart.
create table clan_empire.clan_helps(
 owner_id uuid not null references clan_empire.accounts(id),
 work text not null check(work ~ '^[a-z]{3,8}\.[0-9]{1,2}$'),
 started bigint not null,
 helper_id uuid not null references clan_empire.accounts(id),
 created_at timestamptz not null default clock_timestamp(),
 primary key(owner_id,work,started,helper_id)
);
-- What every wolf did for its clan in a week (weeks begin on Monday, UTC).
create table clan_empire.clan_weeks(
 clan_id uuid not null references clan_empire.clans(id) on delete cascade,
 week integer not null check(week>0),
 account_id uuid not null references clan_empire.accounts(id),
 places integer not null default 0 check(places>=0),
 beasts integer not null default 0 check(beasts>=0),
 helps integer not null default 0 check(helps>=0),
 primary key(clan_id,week,account_id)
);
create table clan_empire.clan_prizes(
 account_id uuid not null references clan_empire.accounts(id),
 week integer not null check(week>0),
 task text not null check(task in ('places','beasts','helps')),
 created_at timestamptz not null default clock_timestamp(),
 primary key(account_id,week,task)
);
alter table clan_empire.clan_helps enable row level security;
alter table clan_empire.clan_weeks enable row level security;
alter table clan_empire.clan_prizes enable row level security;
revoke all on clan_empire.clan_helps,clan_empire.clan_weeks,clan_empire.clan_prizes from public;

create function clan_empire.clan_week_v1(p_at timestamptz) returns integer language sql immutable set search_path='' as $$
 select ((floor(extract(epoch from p_at)/86400)::bigint+3)/7)::integer;
$$;
revoke all on function clan_empire.clan_week_v1(timestamptz) from public;

create function clan_empire.count_clan_work_v1(p_account uuid,p_task text,p_n integer)
returns boolean language plpgsql volatile security definer set search_path='' as $$
begin
 if p_account is null or p_account::text is distinct from pg_catalog.current_setting('clan_empire.alpha_account',true)
 then raise exception 'account_scope_denied' using errcode='42501'; end if;
 if p_task not in ('places','beasts','helps') or p_n is null or p_n<1 then raise exception 'unknown_clan_task'; end if;
 insert into clan_empire.clan_weeks as w(clan_id,week,account_id,places,beasts,helps)
  select m.clan_id,clan_empire.clan_week_v1(pg_catalog.clock_timestamp()),p_account,
   case p_task when 'places' then p_n else 0 end,case p_task when 'beasts' then p_n else 0 end,case p_task when 'helps' then p_n else 0 end
  from clan_empire.clan_members m where m.account_id=p_account
 on conflict(clan_id,week,account_id) do update set places=w.places+excluded.places,beasts=w.beasts+excluded.beasts,helps=w.helps+excluded.helps;
 return found;
end $$;
revoke all on function clan_empire.count_clan_work_v1(uuid,text,integer) from public;
grant execute on function clan_empire.count_clan_work_v1(uuid,text,integer) to render_alpha_hunt;

-- Helps every construction of the clan that this wolf has not helped yet.
-- Only the end of a construction moves, and a lair that is busy right now is
-- skipped instead of waited for, so two helpers can never block each other.
create function clan_empire.help_clan_v1(p_account uuid)
returns integer language plpgsql volatile security definer set search_path='' as $$
declare
 v_clan uuid; v_now bigint; v_mate uuid; v_state jsonb; v_old jsonb; v_slot text; v_work text; v_start bigint; v_end bigint; v_step bigint; v_done integer:=0;
begin
 if p_account is null or p_account::text is distinct from pg_catalog.current_setting('clan_empire.alpha_account',true)
 then raise exception 'account_scope_denied' using errcode='42501'; end if;
 select clan_id into v_clan from clan_empire.clan_members where account_id=p_account;
 if not found then return 0; end if;
 v_now:=floor(extract(epoch from pg_catalog.clock_timestamp())*1000)::bigint;
 for v_mate in select m.account_id from clan_empire.clan_members m join clan_empire.characters c on c.account_id=m.account_id
  where m.clan_id=v_clan and m.account_id<>p_account and pg_catalog.jsonb_typeof(c.lair_state->'build')='object' order by m.account_id
 loop
  select c.lair_state into v_state from clan_empire.characters c where c.account_id=v_mate for update skip locked;
  if not found then continue; end if;
  v_old:=v_state;
  foreach v_slot in array array['build','second'] loop
   if pg_catalog.jsonb_typeof(v_state->v_slot) is distinct from 'object' then continue; end if;
   v_start:=(v_state#>>array[v_slot,'start'])::bigint; v_end:=(v_state#>>array[v_slot,'end'])::bigint;
   if v_end-v_now<=60000 then continue; end if;
   v_work:=(v_state#>>array[v_slot,'id'])||'.'||(v_state#>>array[v_slot,'to']);
   if (select count(*) from clan_empire.clan_helps h where h.owner_id=v_mate and h.work=v_work and h.started=v_start)>=10 then continue; end if;
   insert into clan_empire.clan_helps(owner_id,work,started,helper_id) values(v_mate,v_work,v_start,p_account) on conflict do nothing;
   if not found then continue; end if;
   -- One hundredth of the construction, from a minute to an hour.
   v_step:=least(3600000,greatest(60000,(v_end-v_start)/100));
   v_state:=pg_catalog.jsonb_set(v_state,array[v_slot,'end'],pg_catalog.to_jsonb(greatest(v_now,v_end-v_step)));
   v_done:=v_done+1;
  end loop;
  if v_state is distinct from v_old then update clan_empire.characters set lair_state=v_state where account_id=v_mate; end if;
 end loop;
 if v_done>0 then perform clan_empire.count_clan_work_v1(p_account,'helps',v_done); end if;
 return v_done;
end $$;
revoke all on function clan_empire.help_clan_v1(uuid) from public;
grant execute on function clan_empire.help_clan_v1(uuid) to render_alpha_hunt;

-- How far the clan is: the goal grows with the wolves that were in the clan
-- when the week began (never fewer than three), so a newcomer only helps.
create function clan_empire.clan_week_state_v1(p_clan uuid,p_account uuid,p_week integer)
returns jsonb language sql stable set search_path='' as $$
 select pg_catalog.jsonb_build_object('week',p_week,
  'wolves',greatest(3,(select count(*) from clan_empire.clan_members m where m.clan_id=p_clan and clan_empire.clan_week_v1(m.joined_at)<p_week)),
  'all',(select pg_catalog.jsonb_build_object('places',coalesce(sum(w.places),0),'beasts',coalesce(sum(w.beasts),0),'helps',coalesce(sum(w.helps),0)) from clan_empire.clan_weeks w where w.clan_id=p_clan and w.week=p_week),
  'own',coalesce((select pg_catalog.jsonb_build_object('places',w.places,'beasts',w.beasts,'helps',w.helps) from clan_empire.clan_weeks w where w.clan_id=p_clan and w.week=p_week and w.account_id=p_account),'{"places":0,"beasts":0,"helps":0}'::jsonb),
  'paid',(select coalesce(pg_catalog.jsonb_agg(p.task order by p.task),'[]'::jsonb) from clan_empire.clan_prizes p where p.account_id=p_account and p.week=p_week));
$$;
revoke all on function clan_empire.clan_week_state_v1(uuid,uuid,integer) from public;

-- Marks the reward of this or the last week as taken. The game pays in the same transaction.
create function clan_empire.claim_clan_prize_v1(p_account uuid,p_week integer,p_task text)
returns boolean language plpgsql volatile security definer set search_path='' as $$
declare v_clan uuid; v jsonb; v_now integer; v_each integer;
begin
 if p_account is null or p_account::text is distinct from pg_catalog.current_setting('clan_empire.alpha_account',true)
 then raise exception 'account_scope_denied' using errcode='42501'; end if;
 v_now:=clan_empire.clan_week_v1(pg_catalog.clock_timestamp());
 v_each:=case p_task when 'places' then 6 when 'beasts' then 3 when 'helps' then 5 end;
 if v_each is null or p_week is null or p_week not in (v_now,v_now-1) then return false; end if;
 select clan_id into v_clan from clan_empire.clan_members where account_id=p_account;
 if not found then return false; end if;
 v:=clan_empire.clan_week_state_v1(v_clan,p_account,p_week);
 if (v#>>array['own',p_task])::bigint<1 or (v#>>array['all',p_task])::bigint<v_each*(v->>'wolves')::bigint then return false; end if;
 insert into clan_empire.clan_prizes(account_id,week,task) values(p_account,p_week,p_task) on conflict do nothing;
 return found;
end $$;
revoke all on function clan_empire.claim_clan_prize_v1(uuid,integer,text) from public;
grant execute on function clan_empire.claim_clan_prize_v1(uuid,integer,text) to render_alpha_hunt;

-- For the holder of a live session only; null means no session or no clan.
create function clan_empire.read_clan_work_v1(p_token_hash text,p_subject text)
returns jsonb language sql stable security definer set search_path='' as $$
 select pg_catalog.jsonb_build_object(
  'works',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('key',m.key,'id',b.b->'id','to',b.b->'to','start',b.b->'start','end',b.b->'end',
     'n',(select count(*) from clan_empire.clan_helps h where h.owner_id=m.account_id and h.work=(b.b->>'id')||'.'||(b.b->>'to') and h.started=(b.b->>'start')::bigint),
     'done',exists(select 1 from clan_empire.clan_helps h where h.owner_id=m.account_id and h.work=(b.b->>'id')||'.'||(b.b->>'to') and h.started=(b.b->>'start')::bigint and h.helper_id=own.account_id)) order by b.b->'end'),'[]'::jsonb)
   from clan_empire.clan_members m join clan_empire.characters c on c.account_id=m.account_id
   cross join lateral (values(c.lair_state->'build'),(c.lair_state->'second')) b(b)
   where m.clan_id=own.clan_id and pg_catalog.jsonb_typeof(b.b)='object' and (b.b->>'end')::bigint>extract(epoch from pg_catalog.clock_timestamp())*1000),
  'weeks',pg_catalog.jsonb_build_array(clan_empire.clan_week_state_v1(own.clan_id,own.account_id,clan_empire.clan_week_v1(pg_catalog.clock_timestamp())),
   clan_empire.clan_week_state_v1(own.clan_id,own.account_id,clan_empire.clan_week_v1(pg_catalog.clock_timestamp())-1)))
 from clan_empire.telegram_sessions s
 join clan_empire.identities i on i.provider='telegram' and i.subject=s.subject
 join clan_empire.clan_members own on own.account_id=i.account_id
 where s.token_hash=p_token_hash and s.subject=p_subject
  and s.revoked_at is null and s.expires_at>pg_catalog.clock_timestamp();
$$;
revoke all on function clan_empire.read_clan_work_v1(text,text) from public;
grant execute on function clan_empire.read_clan_work_v1(text,text) to clan_empire_snapshot_v2_runtime;
commit;
