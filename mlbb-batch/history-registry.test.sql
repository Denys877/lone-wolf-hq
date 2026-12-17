begin;
do $$
declare m bigint; b1 uuid; b2 uuid; n integer;
begin
 select id into m from public."Members" order by id limit 1;
 insert into public.mlbb_history_batch(member_id,evidence_sha256) values(m,repeat('a',64)) returning id into b1;
 insert into public.mlbb_history_batch(member_id,evidence_sha256) values(m,repeat('a',64)) on conflict do nothing;
 get diagnostics n=row_count;
 if n<>0 then raise exception 'duplicate image accepted'; end if;
 insert into public.mlbb_history_batch(member_id,evidence_sha256) values(m,repeat('b',64)) returning id into b2;
 insert into public.mlbb_history_row(batch_id,member_id,played_at,hero,kills,deaths,assists,win,mvp)
 select b1,m,t,'fixture',1,2,3,true,true from generate_series('2026-12-16 19:00+00'::timestamptz,'2026-12-16 19:40+00'::timestamptz,interval '10 minutes') t;
 insert into public.mlbb_history_row(batch_id,member_id,played_at,hero,kills,deaths,assists,win,mvp)
 select b2,m,t,'fixture',1,2,3,true,true from generate_series('2026-12-16 19:10+00'::timestamptz,'2026-12-16 19:50+00'::timestamptz,interval '10 minutes') t on conflict(member_id,played_at) do nothing;
 get diagnostics n=row_count;
 if n<>1 then raise exception 'overlap failed: %',n; end if;
end $$;
rollback;