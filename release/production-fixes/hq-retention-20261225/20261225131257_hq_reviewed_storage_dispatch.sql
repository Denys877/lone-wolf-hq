-- Historical migration archive; do not replay on production.
create table hq_retention.ticket(digest bytea primary key,expires timestamptz not null,n integer not null);
create table hq_retention.queue(path text primary key,kind text,ref text,bytes bigint,done timestamptz);
create function hq_retention.dispatch(n integer default 400) returns bigint language plpgsql security definer set search_path='' as $$
declare t text:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','');
begin
delete from hq_retention.ticket where expires<now();
insert into hq_retention.ticket values(sha256(convert_to(t,'UTF8')),now()+interval '2 minutes',n);
return net.http_post(url:='https://ncbsueoengjrqeovushl.supabase.co/functions/v1/mlbb-reviewed-cleanup',headers:=jsonb_build_object('Content-Type','application/json','x-cleanup-token',t),body:='{}'::jsonb,timeout_milliseconds:=80000);
end$$;
create function hq_retention.take(t text) returns jsonb language plpgsql security definer set search_path='' as $$
declare lim integer;res jsonb;
begin
delete from hq_retention.ticket where digest=sha256(convert_to(t,'UTF8')) and expires>now() returning n into lim;
if not found then return null; end if;
with chosen as (
select d.path,d.kind,d.ref,(s.metadata->>'size')::bigint bytes from hq_retention.due d join storage.objects s on s.bucket_id='mlbb-evidence' and s.name=d.path
where not held and greatest(d.decided,s.created_at,s.updated_at)+d.delay<=now()
order by d.decided limit lim
),queued as (insert into hq_retention.queue(path,kind,ref,bytes) select * from chosen on conflict(path) do update set bytes=excluded.bytes where queue.ref=excluded.ref and queue.done is null returning path)
select coalesce(jsonb_agg(path),'[]'::jsonb) into res from queued;return res;end$$;
create function hq_retention.finish() returns integer language plpgsql security definer set search_path='' as $$
declare row_data record; n integer:=0;
begin
for row_data in select q.* from hq_retention.queue q join hq_retention.due d using(path,kind,ref) where q.done is null and not d.held and d.decided+d.delay<=now() and not exists(select from storage.objects s where s.bucket_id='mlbb-evidence' and s.name=q.path) for update of q loop
case row_data.kind
when 'single' then update public.mlbb_battles set evidence_deleted_at=now() where id::text=row_data.ref and status in ('approved','rejected') and evidence_deleted_at is null;
when 'history' then update public.mlbb_history_batch set evidence_deleted_at=now() where id::text=row_data.ref and review_status in ('approved','rejected') and evidence_deleted_at is null;
when 'compact' then update hq_retention.compact set removed=now() where id::text=row_data.ref and removed is null;
end case;
if found then update hq_retention.queue set done=now() where path=row_data.path;n:=n+1;end if;
end loop;return n;end$$;
revoke all on all functions in schema hq_retention from public,anon,authenticated,service_role;
grant execute on function hq_retention.take(text),hq_retention.finish() to service_role;
create function public.hq_cleanup_take(p_token text) returns jsonb language sql security invoker set search_path='' as $$select hq_retention.take(p_token)$$;
create function public.hq_cleanup_finish() returns integer language sql security invoker set search_path='' as $$select hq_retention.finish()$$;
revoke all on function public.hq_cleanup_take(text),public.hq_cleanup_finish() from public,anon,authenticated;
grant execute on function public.hq_cleanup_take(text),public.hq_cleanup_finish() to service_role;
notify pgrst,'reload schema';
