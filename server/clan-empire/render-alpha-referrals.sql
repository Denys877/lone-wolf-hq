-- Who invited whom. A link counts only for a Telegram account that has no wolf
-- yet; it is written down at the signed login, once and for good. Adds one
-- table; no existing row is touched.
begin;
set local lock_timeout='5s';
do $$ begin
 if to_regprocedure('clan_empire.player_key_v1(uuid)') is null
 then raise exception 'friends migration required'; end if;
end $$;

create table clan_empire.referrals(
 subject text primary key check(subject ~ '^[1-9][0-9]{0,15}$'),
 inviter_id uuid not null references clan_empire.accounts(id) on delete cascade,
 created_at timestamptz not null default clock_timestamp(),
 friend5_at timestamptz,
 friend15_at timestamptz,
 gift1_at timestamptz,
 gift5_at timestamptz
);
create index referrals_inviter on clan_empire.referrals(inviter_id);
alter table clan_empire.referrals enable row level security;
revoke all on clan_empire.referrals from public;

create function clan_empire.record_referral_v1(p_token_hash text,p_subject text,p_key text)
returns boolean language plpgsql volatile security definer set search_path='' as $$
declare v_inviter uuid;
begin
 if not exists(select 1 from clan_empire.telegram_sessions s where s.token_hash=p_token_hash and s.subject=p_subject
  and s.revoked_at is null and s.expires_at>pg_catalog.clock_timestamp()) then return false; end if;
 -- Whoever already plays cannot be invited, and so nobody invites themselves.
 if exists(select 1 from clan_empire.identities where provider='telegram' and subject=p_subject) then return false; end if;
 select c.account_id into v_inviter from clan_empire.characters c where clan_empire.player_key_v1(c.account_id)=p_key;
 if v_inviter is null then return false; end if;
 insert into clan_empire.referrals(subject,inviter_id) values(p_subject,v_inviter) on conflict do nothing;
 return found;
end $$;
revoke all on function clan_empire.record_referral_v1(text,text,text) from public;
grant execute on function clan_empire.record_referral_v1(text,text,text) to clan_empire_runtime;

create function clan_empire.reached_level_v1(p_account uuid,p_level integer)
returns boolean language sql stable strict security invoker set search_path='' as $$
 select exists(select 1 from clan_empire.characters c join clan_empire.rules r on r.version=c.rules_version
  where c.account_id=p_account and c.total_xp>=r.xp_base::bigint*p_level*(p_level-1)/2);
$$;
revoke all on function clan_empire.reached_level_v1(uuid,integer) from public;

-- With a key: the reward for that invited wolf. Without: the invited wolf's own
-- gift. The caller holds the lock of the player's character row, so the limits
-- hold for two devices, and pays in the same transaction.
create function clan_empire.claim_referral_v1(p_account uuid,p_key text,p_level integer)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
 no constant jsonb:='{"error":"reward_unavailable"}';
 v_row clan_empire.referrals%rowtype; v_guest uuid; v_today integer; v_total integer;
 v_day timestamptz:=pg_catalog.date_trunc('day',pg_catalog.clock_timestamp(),'UTC');
begin
 if p_account is null or p_account::text is distinct from pg_catalog.current_setting('clan_empire.alpha_account',true)
 then raise exception 'account_scope_denied' using errcode='42501'; end if;
 if p_key is null then
  if p_level is null or p_level not in (1,5) then return no; end if;
  select f.* into v_row from clan_empire.referrals f join clan_empire.identities i on i.provider='telegram' and i.subject=f.subject
   where i.account_id=p_account for update of f;
  if not found or not clan_empire.reached_level_v1(p_account,p_level)
   or (case p_level when 1 then v_row.gift1_at else v_row.gift5_at end) is not null then return no; end if;
  if p_level=1 then update clan_empire.referrals set gift1_at=pg_catalog.clock_timestamp() where subject=v_row.subject;
  else update clan_empire.referrals set gift5_at=pg_catalog.clock_timestamp() where subject=v_row.subject; end if;
  return '{"claimed":true}';
 end if;
 if p_level is null or p_level not in (5,15) then return no; end if;
 select i.account_id into v_guest from clan_empire.referrals f join clan_empire.identities i on i.provider='telegram' and i.subject=f.subject
  where f.inviter_id=p_account and clan_empire.player_key_v1(i.account_id)=p_key;
 if v_guest is null then return no; end if;
 select f.* into v_row from clan_empire.referrals f join clan_empire.identities i on i.provider='telegram' and i.subject=f.subject
  where i.account_id=v_guest for update of f;
 if not found or not clan_empire.reached_level_v1(v_guest,p_level)
  or (case p_level when 5 then v_row.friend5_at else v_row.friend15_at end) is not null then return no; end if;
 select coalesce(sum((f.friend5_at>=v_day)::integer),0)+coalesce(sum((f.friend15_at>=v_day)::integer),0),
  count(f.friend5_at)+count(f.friend15_at) into v_today,v_total from clan_empire.referrals f where f.inviter_id=p_account;
 if v_today>=3 or v_total>=30 then return '{"error":"reward_limit"}'; end if;
 if p_level=5 then update clan_empire.referrals set friend5_at=pg_catalog.clock_timestamp() where subject=v_row.subject;
 else update clan_empire.referrals set friend15_at=pg_catalog.clock_timestamp() where subject=v_row.subject; end if;
 return '{"claimed":true}';
end $$;
revoke all on function clan_empire.claim_referral_v1(uuid,text,integer) from public;
grant execute on function clan_empire.claim_referral_v1(uuid,text,integer) to render_alpha_hunt;

-- Both readers serve the holder of a live session; null means it is not valid.
create function clan_empire.read_referrals_v1(p_token_hash text,p_subject text)
returns jsonb language sql stable security definer set search_path='' as $$
 with who as (
  select i.account_id,s.subject from clan_empire.telegram_sessions s
  join clan_empire.identities i on i.provider='telegram' and i.subject=s.subject
  where s.token_hash=p_token_hash and s.subject=p_subject
   and s.revoked_at is null and s.expires_at>pg_catalog.clock_timestamp()
 ), mine as (
  select f.*,c.account_id,c.nickname,c.total_xp,r.xp_base,r.max_level from who
  join clan_empire.referrals f on f.inviter_id=who.account_id
  join clan_empire.identities i on i.provider='telegram' and i.subject=f.subject
  join clan_empire.characters c on c.account_id=i.account_id
  join clan_empire.rules r on r.version=c.rules_version
 ), day as (select pg_catalog.date_trunc('day',pg_catalog.clock_timestamp(),'UTC') as start)
 select pg_catalog.jsonb_build_object('key',clan_empire.player_key_v1(who.account_id),
  'count',(select count(*)::integer from mine),
  'grown',(select count(*)::integer from mine where clan_empire.reached_level_v1(mine.account_id,5)),
  'today',(select count(*) filter(where friend5_at>=day.start)+count(*) filter(where friend15_at>=day.start) from mine,day),
  'total',(select count(friend5_at)+count(friend15_at) from mine),
  'friends',coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('key',clan_empire.player_key_v1(m.account_id),'name',m.nickname,
    'xp',m.total_xp,'base',m.xp_base,'max',m.max_level,'five',m.friend5_at is not null,'fifteen',m.friend15_at is not null) order by m.created_at desc,m.subject)
   from (select * from mine order by created_at desc,subject limit 100) m),'[]'::jsonb),
  'gift',(select pg_catalog.jsonb_build_object('name',c.nickname,'one',f.gift1_at is not null,'five',f.gift5_at is not null,
    'grown',clan_empire.reached_level_v1(who.account_id,5))
   from clan_empire.referrals f join clan_empire.characters c on c.account_id=f.inviter_id where f.subject=who.subject))
 from who;
$$;
revoke all on function clan_empire.read_referrals_v1(text,text) from public;
grant execute on function clan_empire.read_referrals_v1(text,text) to clan_empire_snapshot_v2_runtime;

-- Wolves that brought five others who grew to level 5.
create function clan_empire.read_pack_leaders_v1(p_token_hash text,p_subject text)
returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce((select pg_catalog.jsonb_agg(clan_empire.player_key_v1(l.inviter_id)) from (
   select f.inviter_id from clan_empire.referrals f
   join clan_empire.identities i on i.provider='telegram' and i.subject=f.subject
   where clan_empire.reached_level_v1(i.account_id,5) group by f.inviter_id having count(*)>=5) l),'[]'::jsonb)
 from clan_empire.telegram_sessions s where s.token_hash=p_token_hash and s.subject=p_subject
  and s.revoked_at is null and s.expires_at>pg_catalog.clock_timestamp();
$$;
revoke all on function clan_empire.read_pack_leaders_v1(text,text) from public;
grant execute on function clan_empire.read_pack_leaders_v1(text,text) to clan_empire_snapshot_v2_runtime;
commit;
