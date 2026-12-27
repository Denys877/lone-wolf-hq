-- One question for wolves that came before personal links existed: who invited
-- you? Everybody answers once, or says "nobody". Adds one table; no existing
-- row is touched.
begin;
set local lock_timeout='5s';
do $$ begin
 if to_regprocedure('clan_empire.read_pack_leaders_v1(text,text)') is null
 then raise exception 'referrals migration required'; end if;
end $$;

create table clan_empire.referral_answers(
 account_id uuid primary key references clan_empire.accounts(id) on delete cascade,
 answered_at timestamptz not null default clock_timestamp()
);
alter table clan_empire.referral_answers enable row level security;
revoke all on clan_empire.referral_answers from public;

create function clan_empire.inviter_question_until_v1()
returns timestamptz language sql immutable security invoker set search_path='' as $$ select '2027-01-11T00:00:00Z'::timestamptz; $$;
revoke all on function clan_empire.inviter_question_until_v1() from public;

-- The account behind a live session, if the question is still open for it.
create function clan_empire.inviter_question_v1(p_token_hash text,p_subject text)
returns uuid language sql stable security invoker set search_path='' as $$
 select a.id from clan_empire.telegram_sessions s
 join clan_empire.identities i on i.provider='telegram' and i.subject=s.subject
 join clan_empire.accounts a on a.id=i.account_id
 where s.token_hash=p_token_hash and s.subject=p_subject
  and s.revoked_at is null and s.expires_at>pg_catalog.clock_timestamp()
  and pg_catalog.clock_timestamp()<clan_empire.inviter_question_until_v1()
  -- The moment personal links went live.
  and a.created_at<'2026-12-27T16:21:43Z'::timestamptz
  and not exists(select 1 from clan_empire.referral_answers q where q.account_id=a.id)
  and not exists(select 1 from clan_empire.referrals f where f.subject=s.subject);
$$;
revoke all on function clan_empire.inviter_question_v1(text,text) from public;

-- Only wolves that began earlier can have invited, so two never name each other.
create function clan_empire.read_inviter_question_v1(p_token_hash text,p_subject text)
returns jsonb language sql stable security definer set search_path='' as $$
 select pg_catalog.jsonb_build_object('until',floor(extract(epoch from clan_empire.inviter_question_until_v1())*1000)::bigint,
  'wolves',coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('key',clan_empire.player_key_v1(w.account_id),'name',w.nickname,
    'xp',w.total_xp,'base',w.xp_base,'max',w.max_level) order by pg_catalog.lower(w.nickname),w.account_id)
   from (select c.account_id,c.nickname,c.total_xp,r.xp_base,r.max_level from clan_empire.accounts me
    join clan_empire.accounts o on o.created_at<me.created_at join clan_empire.characters c on c.account_id=o.id
    join clan_empire.rules r on r.version=c.rules_version
    where me.id=clan_empire.inviter_question_v1(p_token_hash,p_subject) order by o.created_at,o.id limit 500) w),'[]'::jsonb));
$$;
revoke all on function clan_empire.read_inviter_question_v1(text,text) from public;
grant execute on function clan_empire.read_inviter_question_v1(text,text) to clan_empire_snapshot_v2_runtime;

-- p_key null means "nobody". The newcomer's gifts are not for old players: they
-- are marked as taken, so an answer brings its author nothing.
create function clan_empire.answer_inviter_v1(p_token_hash text,p_subject text,p_key text)
returns boolean language plpgsql volatile security definer set search_path='' as $$
declare v_me uuid; v_inviter uuid;
begin
 v_me:=clan_empire.inviter_question_v1(p_token_hash,p_subject);
 if v_me is null then return false; end if;
 if p_key is not null then
  select o.id into v_inviter from clan_empire.accounts me join clan_empire.accounts o on o.created_at<me.created_at
   join clan_empire.characters c on c.account_id=o.id where me.id=v_me and clan_empire.player_key_v1(o.id)=p_key;
  if v_inviter is null then return false; end if;
 end if;
 insert into clan_empire.referral_answers(account_id) values(v_me) on conflict do nothing;
 if not found then return false; end if;
 if v_inviter is not null then
  insert into clan_empire.referrals(subject,inviter_id,gift1_at,gift5_at)
   values(p_subject,v_inviter,pg_catalog.clock_timestamp(),pg_catalog.clock_timestamp());
 end if;
 return true;
end $$;
revoke all on function clan_empire.answer_inviter_v1(text,text,text) from public;
grant execute on function clan_empire.answer_inviter_v1(text,text,text) to clan_empire_runtime;
commit;
