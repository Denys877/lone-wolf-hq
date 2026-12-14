begin;
create function public.mlbb_guardian_refresh() returns jsonb language plpgsql security definer set search_path='' as $fn$
declare s public.mlbb_guardian_state%rowtype; m jsonb; u bigint; pct numeric; lvl integer;
begin
 select * into strict s from public.mlbb_guardian_state where id=1 for update;
 begin
 m:=public.mlbb_storage_measure();
 u:=(m->>'used')::bigint;
 if u is null or u<0 or (m->>'unknown_sizes')::bigint is distinct from 0 then raise exception 'invalid measurement'; end if;
 exception when others then
 update public.mlbb_guardian_state set paused=true,measured_at=null where id=1;
 return jsonb_build_object('ok',false,'paused',true);
 end;
 pct:=100::numeric*u/s.budget_bytes;
 lvl:=case when pct>=95 then 95 when pct>=85 then 85 when pct>=70 then 70 else 0 end;
 update public.mlbb_guardian_state set used_bytes=u,paused=(pct>=95 or (s.paused and pct>=85)),measured_at=clock_timestamp() where id=1 returning * into s;
 return to_jsonb(s)||jsonb_build_object('ok',true,'percent',pct,'level',lvl,'alert',case when lvl>s.notified_level then 'warning' when lvl<s.notified_level then 'recovery' end);
end $fn$;
revoke all on function public.mlbb_guardian_refresh() from public,anon,authenticated,service_role;
grant execute on function public.mlbb_guardian_refresh() to service_role;
commit;