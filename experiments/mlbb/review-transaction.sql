begin;
create table public.mlbb_review_config (
 id integer primary key check(id=1),
 officer_id bigint references public."Members"(id)
);
insert into public.mlbb_review_config(id) values(1);
create table public.mlbb_award_ledger (
 match_id uuid primary key references public.mlbb_battles(id),
 points integer not null check(points in (0,5,10,15)),
 created_at timestamptz not null default now()
);
alter table public.mlbb_review_config enable row level security;
alter table public.mlbb_award_ledger enable row level security;
revoke all on public.mlbb_review_config,public.mlbb_award_ledger from public,anon,authenticated,service_role;
grant select on public.mlbb_review_config,public.mlbb_award_ledger to service_role;
-- Ledger and configuration writes are reserved for privileged routines.
create function public.mlbb_review_match(p_actor bigint,p_match uuid,p_decision text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 b public.mlbb_battles%rowtype;
 a public."Members"%rowtype;
 m public."Members"%rowtype;
 designated bigint;
 locked boolean;
 delta integer;
begin
 if p_actor is null or p_match is null then raise exception 'invalid match'; end if;
 if p_decision is null or p_decision not in ('approved','rejected') then raise exception 'invalid decision'; end if;
 select f.locked into locked from public.fortress_state f where id=1 for share;
 if locked is distinct from false then raise exception 'locked'; end if;
 select officer_id into designated from public.mlbb_review_config where id=1 for share;
 select * into b from public.mlbb_battles where id=p_match for update;
 if not found or b.member_id=p_actor then raise exception 'invalid match'; end if;
 perform id from public."Members" where id in (p_actor,b.member_id) order by id for update;
 select * into a from public."Members" where id=p_actor;
 select * into m from public."Members" where id=b.member_id;
 if a.is_active is distinct from true or m.is_active is distinct from true or a.telegram_id is null then raise exception 'inactive'; end if;
 if a.rank is null or a.rank not in ('ALPHA','OFFICER') then raise exception 'forbidden'; end if;
 if a.rank='OFFICER' and (m.rank is null or m.rank not in ('ALPHA','ELITA','VÉTÉRAN','RECRUE') or (m.rank='ALPHA' and designated is distinct from a.id)) then raise exception 'forbidden'; end if;
 if a.rank<>'ALPHA' and exists(select 1 from public.fortress_blocks where member_id=a.id and until_at>now()) then raise exception 'blocked'; end if;
 if b.status<>'pending' then raise exception 'already reviewed'; end if;
 if p_decision='approved' then
 if b.evidence_sha256 is null then raise exception 'evidence required'; end if;
 delta := (case when b.win then 10 else 0 end)+(case when b.mvp then 5 else 0 end);
 insert into public.mlbb_award_ledger(match_id,points) values(b.id,delta);
 if delta>0 then
 if m.points is null or m.points<0 or m.points::bigint+delta>2147483647 then raise exception 'invalid balance'; end if;
 perform set_config('app.actor_id',a.telegram_id::text,true);
 perform set_config('app.actor_name',a.name,true);
 perform set_config('app.points_reason','MLBB match '||b.battle_id,true);
 update public."Members" set points=points+delta where id=m.id;
 end if;
 end if;
 update public.mlbb_battles set status=p_decision,reviewer_id=a.id,reviewed_at=now() where id=b.id;
 return jsonb_build_object('status',p_decision,'points',coalesce(delta,0));
end;
$$;
revoke all on function public.mlbb_review_match(bigint,uuid,text) from public,anon,authenticated;
grant execute on function public.mlbb_review_match(bigint,uuid,text) to service_role;
-- Prevent direct status changes through the server role; review RPC is the only writer.
revoke update on public.mlbb_battles from service_role;
commit;
