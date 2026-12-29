-- Friends of friends: the second and the third circle of an invited wolf's
-- inviters get gold once it has grown. One referral row has one inviter in each
-- circle, so two marks on that row are enough. No existing value is touched.
begin;
set local lock_timeout='5s';
do $$ begin
 if to_regprocedure('clan_empire.claim_recorded_referral_v1(uuid,text,integer)') is null
 then raise exception 'welcome migration required'; end if;
end $$;
alter table clan_empire.referrals add column circle2_at timestamptz,add column circle3_at timestamptz;

create function clan_empire.pack_circles_v1(p_account uuid)
returns table(subject text,circle integer,grown boolean,paid_at timestamptz,came_at timestamptz)
language sql stable security invoker set search_path='' as $$
 with first as (
  select i.account_id from clan_empire.referrals f
  join clan_empire.identities i on i.provider='telegram' and i.subject=f.subject where f.inviter_id=p_account
 ), second as (
  select f.subject,i.account_id,f.circle2_at,f.created_at from first
  join clan_empire.referrals f on f.inviter_id=first.account_id
  join clan_empire.identities i on i.provider='telegram' and i.subject=f.subject
 ), third as (
  select f.subject,i.account_id,f.circle3_at,f.created_at from second
  join clan_empire.referrals f on f.inviter_id=second.account_id
  join clan_empire.identities i on i.provider='telegram' and i.subject=f.subject
 )
 select s.subject,2,clan_empire.reached_level_v1(s.account_id,5),s.circle2_at,s.created_at from second s where s.account_id<>p_account
 union all
 select t.subject,3,clan_empire.reached_level_v1(t.account_id,5),t.circle3_at,t.created_at from third t where t.account_id<>p_account;
$$;
revoke all on function clan_empire.pack_circles_v1(uuid) from public;

-- Marks as many grown wolves as the limits allow and says how many. The caller
-- holds the lock of the player's character row and pays in the same transaction.
create function clan_empire.claim_circles_v1(p_account uuid)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
 v_day timestamptz:=pg_catalog.date_trunc('day',pg_catalog.clock_timestamp(),'UTC');
 v_free integer; v_ready integer; v_second text[]; v_third text[];
begin
 if p_account is null or p_account::text is distinct from pg_catalog.current_setting('clan_empire.alpha_account',true)
 then raise exception 'account_scope_denied' using errcode='42501'; end if;
 select least(10-count(*) filter(where c.paid_at>=v_day),100-count(c.paid_at))::integer,
  count(*) filter(where c.grown and c.paid_at is null)::integer into v_free,v_ready from clan_empire.pack_circles_v1(p_account) c;
 if v_ready=0 then return '{"error":"reward_unavailable"}'; end if;
 if v_free<=0 then return '{"error":"reward_limit"}'; end if;
 select coalesce(pg_catalog.array_agg(n.subject) filter(where n.circle=2),'{}'),coalesce(pg_catalog.array_agg(n.subject) filter(where n.circle=3),'{}')
  into v_second,v_third from (select c.subject,c.circle from clan_empire.pack_circles_v1(p_account) c
   where c.grown and c.paid_at is null order by c.came_at,c.subject,c.circle limit v_free) n;
 -- Two inviters may share these rows: always lock them in one order.
 perform 1 from clan_empire.referrals f where f.subject=any(v_second||v_third) order by f.subject for update;
 update clan_empire.referrals set circle2_at=pg_catalog.clock_timestamp() where subject=any(v_second);
 update clan_empire.referrals set circle3_at=pg_catalog.clock_timestamp() where subject=any(v_third);
 return pg_catalog.jsonb_build_object('claimed',pg_catalog.cardinality(v_second)+pg_catalog.cardinality(v_third));
end $$;
revoke all on function clan_empire.claim_circles_v1(uuid) from public;
grant execute on function clan_empire.claim_circles_v1(uuid) to render_alpha_hunt;

-- Numbers only: nobody learns who the friends of their friends are.
create function clan_empire.read_circles_v1(p_token_hash text,p_subject text)
returns jsonb language sql stable security definer set search_path='' as $$
 select pg_catalog.jsonb_build_object('count',count(c.subject),'ready',count(*) filter(where c.grown and c.paid_at is null),
  'today',count(*) filter(where c.paid_at>=pg_catalog.date_trunc('day',pg_catalog.clock_timestamp(),'UTC')),'total',count(c.paid_at))
 from clan_empire.telegram_sessions s
 join clan_empire.identities i on i.provider='telegram' and i.subject=s.subject
 left join lateral clan_empire.pack_circles_v1(i.account_id) c on true
 where s.token_hash=p_token_hash and s.subject=p_subject
  and s.revoked_at is null and s.expires_at>pg_catalog.clock_timestamp()
 group by i.account_id;
$$;
revoke all on function clan_empire.read_circles_v1(text,text) from public;
grant execute on function clan_empire.read_circles_v1(text,text) to clan_empire_snapshot_v2_runtime;
commit;
