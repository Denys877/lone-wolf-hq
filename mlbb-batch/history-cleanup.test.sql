begin;
do $$
declare m bigint; n integer;
begin
select id into m from public."Members" order by id limit 1;
insert into public.mlbb_history_batch(member_id,evidence_sha256,review_status,reviewed_at,evidence_path,evidence_deleted_at) values
(m,repeat('1',64),'approved',now()-interval '61 minutes','fixture/old',null),
(m,repeat('2',64),'approved',now()-interval '59 minutes','fixture/new',null),
(m,repeat('3',64),'pending',null,'fixture/pending',null),
(m,repeat('4',64),'approved',now()-interval '2 hours','fixture/deleted',now());
select count(*) into n from public.mlbb_history_cleanup_due where evidence_path like 'fixture/%';
if n<>1 or not exists(select 1 from public.mlbb_history_cleanup_due where evidence_path='fixture/old') then raise exception 'cleanup eligibility failed'; end if;
end $$;
rollback;