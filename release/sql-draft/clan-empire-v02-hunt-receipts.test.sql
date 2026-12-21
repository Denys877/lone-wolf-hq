-- Run after accounts/runtime and hunt receipt drafts in disposable database.
begin;
do $$
declare a uuid; b uuid; k uuid:='00000000-0000-4000-8000-000000000001';
begin
 a:=clan_empire.register_verified_identity('telegram','987654321','Hunt test A','black');
 b:=clan_empire.register_verified_identity('telegram','987654322','Hunt test B','silver');
 insert into clan_empire.hunt_receipts(account_id,request_id,enemy_id,result) values(a,k,'forest_beast','{"enemyId":"forest_beast"}'),(b,k,'forest_beast','{"enemyId":"forest_beast"}');
 begin
 insert into clan_empire.hunt_receipts(account_id,request_id,enemy_id,result) values(a,k,'forest_beast','{"enemyId":"forest_beast"}');
 raise exception 'duplicate accepted';
 exception when unique_violation then null; end;
 begin
 insert into clan_empire.hunt_receipts(account_id,request_id,enemy_id,result) values(a,gen_random_uuid(),'wild_wolf','{"enemyId":"forest_beast"}');
 raise exception 'mismatch accepted';
 exception when check_violation then null; end;
 if exists(select 1 from unnest(array['anon','authenticated','service_role','clan_empire_runtime']) r(role_name) where has_table_privilege(r.role_name,'clan_empire.hunt_receipts','SELECT,INSERT,UPDATE,DELETE,TRUNCATE')) then raise exception 'unexpected receipt grant'; end if;
end $$;
rollback;
