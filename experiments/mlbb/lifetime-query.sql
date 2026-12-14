begin;
create function public.mlbb_lifetime_stats(p_member bigint) returns jsonb language sql stable security invoker set search_path='' as $fn$
with counts as (
 select games,wins,losses,kills,deaths,assists,mvp from public.mlbb_monthly_archive where member_id=p_member
 union all
 select 1::bigint,win::int,(not win)::int,kills,deaths,assists,mvp::int from public.mlbb_battles where member_id=p_member and status='approved'
), t as (
 select coalesce(sum(games),0) games,coalesce(sum(wins),0) wins,coalesce(sum(losses),0) losses,coalesce(sum(kills),0) kills,coalesce(sum(deaths),0) deaths,coalesce(sum(assists),0) assists,coalesce(sum(mvp),0) mvp from counts
)
select to_jsonb(t)||jsonb_build_object('win_rate',100*wins/nullif(games,0),'kda',case when games>0 then (kills+assists)/greatest(deaths,1) end) from t;
$fn$;
revoke all on function public.mlbb_lifetime_stats(bigint) from public,anon,authenticated,service_role;
grant execute on function public.mlbb_lifetime_stats(bigint) to service_role;
commit;