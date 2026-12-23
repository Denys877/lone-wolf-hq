-- Disposable CI only, after training receipt draft.
begin;
do $$
declare a uuid; b uuid; k uuid:='00000000-0000-4000-8000-000000000001'; bad jsonb;
begin
 a:=clan_empire.register_verified_identity('telegram','987654321','Training test A','black');
 b:=clan_empire.register_verified_identity('telegram','987654322','Training test B','silver');
 insert into clan_empire.training_receipts(account_id,request_id,result) values(a,k,'{"xp":5,"level":1,"energy":95}'),(b,k,'{"xp":5,"level":1,"energy":95}');
 begin
 insert into clan_empire.training_receipts(account_id,request_id,result) values(a,k,'{"xp":5,"level":1,"energy":95}');
 raise exception 'duplicate accepted';
 exception when unique_violation then null; end;
 for bad in select value from jsonb_array_elements('[{},{"xp":500,"level":1,"energy":95},{"xp":5,"level":101,"energy":95},{"xp":5,"level":1,"energy":-1},{"xp":5,"level":null,"energy":95}]') loop
 begin
 insert into clan_empire.training_receipts(account_id,request_id,result) values(a,gen_random_uuid(),bad);
 raise exception 'invalid receipt accepted';
 exception when check_violation then null; end;
 end loop;
 if exists(select 1 from unnest(array['anon','authenticated','service_role','clan_empire_runtime']) r(role_name) where has_table_privilege(r.role_name,'clan_empire.training_receipts','SELECT,INSERT,UPDATE,DELETE,TRUNCATE')) then raise exception 'unexpected receipt grant'; end if;
 if not (select relrowsecurity from pg_class where oid='clan_empire.training_receipts'::regclass) then raise exception 'RLS missing'; end if;
end $$;
rollback;
