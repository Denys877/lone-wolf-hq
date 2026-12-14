-- Run ONLY on disposable database after schema and review transaction.
begin;
insert into public."Members"(id,name,rank,points,is_active,telegram_id) values
(910001,'TEST ALPHA','ALPHA',100,true,910001),(910002,'TEST OFFICER','OFFICER',100,true,910002),(910003,'TEST MEMBER','RECRUE',0,true,910003);
update public.mlbb_review_config set officer_id=910002 where id=1;
insert into public.mlbb_battles(id,member_id,battle_id,hero,kills,deaths,assists,win,mvp,evidence_sha256) values
('00000000-0000-4000-8000-000000000001',910003,'910001','Belerick',1,5,10,true,true,repeat('a',64)),
('00000000-0000-4000-8000-000000000002',910001,'910002','Belerick',1,5,10,false,true,repeat('b',64)),
('00000000-0000-4000-8000-000000000003',910003,'910003','Belerick',1,5,10,false,false,repeat('c',64));
insert into public.mlbb_battles(id,member_id,battle_id,hero,kills,deaths,assists,win,mvp,evidence_sha256) values
('00000000-0000-4000-8000-000000000004',910003,'910004','Belerick',1,5,10,true,false,repeat('d',64));
do $test$
begin
 begin
 perform public.mlbb_review_match(910003,'00000000-0000-4000-8000-000000000004','approved');
 raise exception 'self accepted';
 exception when raise_exception then if sqlerrm<>'invalid match' then raise; end if;
 end;
 update public.mlbb_review_config set officer_id=null where id=1;
 begin
 perform public.mlbb_review_match(910002,'00000000-0000-4000-8000-000000000002','approved');
 raise exception 'unauthorized accepted';
 exception when raise_exception then if sqlerrm<>'forbidden' then raise; end if;
 end;
 update public.mlbb_review_config set officer_id=910002 where id=1;
 update public.fortress_state set locked=true where id=1;
 begin
 perform public.mlbb_review_match(910001,'00000000-0000-4000-8000-000000000004','approved');
 raise exception 'lockdown bypass';
 exception when raise_exception then if sqlerrm<>'locked' then raise; end if;
 end;
 update public.fortress_state set locked=false where id=1;
 perform public.mlbb_review_match(910001,'00000000-0000-4000-8000-000000000004','approved');
 perform public.mlbb_review_match(910002,'00000000-0000-4000-8000-000000000001','approved');
 begin
 perform public.mlbb_review_match(910002,'00000000-0000-4000-8000-000000000001','approved');
 raise exception 'duplicate accepted';
 exception when raise_exception then if sqlerrm<>'already reviewed' then raise; end if;
 end;
 perform public.mlbb_review_match(910002,'00000000-0000-4000-8000-000000000002','approved');
 perform public.mlbb_review_match(910001,'00000000-0000-4000-8000-000000000003','approved');
 if (select points from public."Members" where id=910003)<>25 then raise exception 'member balance'; end if;
 if (select points from public."Members" where id=910001)<>105 then raise exception 'alpha balance'; end if;
 if (select count(*) from public.mlbb_award_ledger where match_id in ('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000004'))<>4 then raise exception 'ledger count'; end if;
end $test$;
rollback;
