-- Historical migration archive; do not replay on production.
do $guard$ begin if pg_get_functiondef('public.mlbb_reserve_upload(bigint,bigint)'::regprocedure) is distinct from $old$CREATE OR REPLACE FUNCTION public.mlbb_reserve_upload(p_member bigint, p_bytes bigint)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
 delete from private.mlbb_rate_events where created_at <= clock_timestamp()-interval '1 hour';
 if (select count(*) from private.mlbb_rate_events where member_id=p_member and created_at>clock_timestamp()-interval '1 minute')>=10 or (select count(*) from private.mlbb_rate_events where member_id=p_member)>=100 then raise exception 'rate_limit'; end if;
 insert into private.mlbb_rate_events(member_id) values(p_member);
 insert into public.mlbb_upload_reservations(member_id,bytes) values(p_member,p_bytes) returning id into ticket;
 return ticket;
end $function$
$old$ then raise exception 'definition changed'; end if; end $guard$;
CREATE OR REPLACE FUNCTION public.mlbb_reserve_upload(p_member bigint, p_bytes bigint)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.mlbb_guardian_state%rowtype; m jsonb; reserved numeric; ticket uuid;
begin
 if p_bytes is null or p_bytes not between 12 and 5242880 then raise exception 'invalid_size'; end if;
 select * into strict s from public.mlbb_guardian_state where id=1 for update;
 if s.paused or s.measured_at is null or s.measured_at<now()-interval '2 hours' then raise exception 'storage_paused'; end if;
 if not exists(select 1 from public."Members" where id=p_member and is_active) then raise exception 'inactive_member'; end if;
 -- Measure stored objects and outstanding reservations in one MVCC snapshot.
 -- A unique, size-matched STORED object already contributes to used bytes.
 select public.mlbb_storage_measure(),coalesce(sum(r.bytes),0)
 into m,reserved
 from public.mlbb_upload_reservations r
 where not exists (
  select 1 from private.mlbb_upload_operations o
  join storage.objects f on f.bucket_id='mlbb-evidence' and f.name=o.object_path
  where o.reservation_id=r.id and o.member_id=r.member_id
   and o.state='STORED' and f.metadata->>'size'=r.bytes::text
 );
 if (m->>'unknown_sizes')::bigint is distinct from 0 or (m->>'used')::bigint is null then raise exception 'unknown_capacity'; end if;
 if (m->>'used')::numeric+reserved+p_bytes>s.budget_bytes::numeric*0.95 then raise exception 'capacity_limit'; end if;
 delete from private.mlbb_rate_events where created_at <= clock_timestamp()-interval '1 hour';
 if (select count(*) from private.mlbb_rate_events where member_id=p_member and created_at>clock_timestamp()-interval '1 minute')>=10 or (select count(*) from private.mlbb_rate_events where member_id=p_member)>=100 then raise exception 'rate_limit'; end if;
 insert into private.mlbb_rate_events(member_id) values(p_member);
 insert into public.mlbb_upload_reservations(member_id,bytes) values(p_member,p_bytes) returning id into ticket;
 return ticket;
end $function$
;
