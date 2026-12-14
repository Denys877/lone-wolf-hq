begin;
create function public.mlbb_release_upload(p_member bigint,p_ticket uuid) returns boolean language plpgsql security definer set search_path='' as $fn$
begin
 perform 1 from public.mlbb_guardian_state where id=1 for update;
 delete from public.mlbb_upload_reservations where id=p_ticket and member_id=p_member;
 return found;
end $fn$;
revoke all on function public.mlbb_release_upload(bigint,uuid) from public,anon,authenticated,service_role;
grant execute on function public.mlbb_release_upload(bigint,uuid) to service_role;
commit;