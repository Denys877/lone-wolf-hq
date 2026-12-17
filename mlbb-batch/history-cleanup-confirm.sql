create function public.mlbb_history_cleanup_confirm(p_batch uuid,p_path text) returns boolean language plpgsql security invoker set search_path='' as $$
begin
 update public.mlbb_history_batch set evidence_deleted_at=now()
 where id=p_batch and evidence_path=p_path and review_status='approved' and reviewed_at<=now()-interval '1 hour' and evidence_deleted_at is null;
 return found;
end $$;
revoke all on function public.mlbb_history_cleanup_confirm(uuid,text) from public,anon,authenticated;
grant execute on function public.mlbb_history_cleanup_confirm(uuid,text) to service_role;
grant update(evidence_deleted_at) on public.mlbb_history_batch to service_role;