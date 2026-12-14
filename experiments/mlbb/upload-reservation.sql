begin;
create table public.mlbb_upload_reservations(
 id uuid primary key default gen_random_uuid(),
 member_id bigint not null unique references public."Members"(id),
 bytes bigint not null check(bytes between 12 and 5242880),
 created_at timestamptz not null default now()
);
alter table public.mlbb_upload_reservations enable row level security;
revoke all on public.mlbb_upload_reservations from public,anon,authenticated,service_role;
create function public.mlbb_reserve_upload(p_member bigint,p_bytes bigint) returns uuid language plpgsql security definer set search_path='' as $fn$
declare s public.mlbb_guardian_state%rowtype; m jsonb; reserved numeric; ticket uuid;
begin
 if p_bytes is null or p_bytes not between 12 and 5242880 then raise exception 'invalid_size'; end if;
 select * into strict s from public.mlbb_guardian_state where id=1 for update;
 if s.paused or s.measured_at is null or s.measured_at<now()-interval '2 hours' then raise exception 'storage_paused'; end if;
 if not exists(select 1 from public."Members" where id=p_member and is_active) then raise exception 'inactive_member'; end if;
 m:=public.mlbb_storage_measure();
 if (m->>'unknown_sizes')::bigint is distinct from 0 or (m->>'used')::bigint is null then raise exception 'unknown_capacity'; end if;
 select coalesce(sum(bytes),0) into reserved from public.mlbb_upload_reservations;
 if (m->>'used')::numeric+reserved+p_bytes>s.budget_bytes::numeric*0.95 then raise exception 'capacity_limit'; end if;
 insert into public.mlbb_upload_reservations(member_id,bytes) values(p_member,p_bytes) returning id into ticket;
 return ticket;
end $fn$;
revoke all on function public.mlbb_reserve_upload(bigint,bigint) from public,anon,authenticated,service_role;
grant execute on function public.mlbb_reserve_upload(bigint,bigint) to service_role;
commit;