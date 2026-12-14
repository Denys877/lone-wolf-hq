begin;
create table public.mlbb_monthly_archive (
 member_id bigint not null references public."Members"(id),
 month date not null,
 games bigint not null check(games>=0),
 wins bigint not null check(wins>=0),
 losses bigint not null check(losses>=0),
 kills bigint not null check(kills>=0),
 deaths bigint not null check(deaths>=0),
 assists bigint not null check(assists>=0),
 mvp bigint not null check(mvp>=0 and mvp<=games),
 check(games=wins+losses), primary key(member_id,month)
);
alter table public.mlbb_monthly_archive enable row level security;
revoke all on public.mlbb_monthly_archive from public,anon,authenticated,service_role;
grant select on public.mlbb_monthly_archive to service_role;
create function public.mlbb_archive_batch() returns integer language plpgsql security definer set search_path='' as $fn$
declare b record; n integer:=0;
begin
 for b in select * from public.mlbb_battles where status in ('approved','rejected') and reviewed_at<=now()-interval '90 days' and evidence_deleted_at is not null order by reviewed_at,id limit 500 for update skip locked loop
 if b.status='approved' then
 if not exists(select 1 from public.mlbb_award_ledger where match_id=b.id) then raise exception 'missing ledger'; end if;
 insert into public.mlbb_monthly_archive as a values(b.member_id,date_trunc('month',b.reviewed_at at time zone 'UTC')::date,1,b.win::int,(not b.win)::int,b.kills,b.deaths,b.assists,b.mvp::int)
 on conflict(member_id,month) do update set games=a.games+excluded.games,wins=a.wins+excluded.wins,losses=a.losses+excluded.losses,kills=a.kills+excluded.kills,deaths=a.deaths+excluded.deaths,assists=a.assists+excluded.assists,mvp=a.mvp+excluded.mvp;
 end if;
 delete from public.mlbb_battles where id=b.id;
 n:=n+1;
 end loop;
 return n;
end $fn$;
revoke all on function public.mlbb_archive_batch() from public,anon,authenticated,service_role;
grant execute on function public.mlbb_archive_batch() to service_role;
commit;