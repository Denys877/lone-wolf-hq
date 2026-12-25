-- REVIEW ONLY. Existing isolated Render alpha; never run on Supabase/HQ.
-- Backup and test this on a disposable clone before applying. Do not rerun installer.
begin;
set local statement_timeout='30s';
set local lock_timeout='3s';
do $$ begin
 if current_database()<>'empire_alpha_test' or session_user<>'empire_alpha_owner' or current_user<>session_user then raise exception 'isolated Render alpha owner only'; end if;
 if not pg_catalog.pg_try_advisory_xact_lock(pg_catalog.hashtextextended('empire_alpha_test:provision:v1',0)) then raise exception 'another operation is in progress'; end if;
 if current_setting('server_version_num')::int not between 170000 and 179999 then raise exception 'unexpected database version'; end if;
 if not exists(select 1 from pg_catalog.pg_roles where rolname='render_alpha_login' and rolcanlogin and not (rolsuper or rolinherit or rolcreaterole or rolcreatedb or rolreplication or rolbypassrls)) or exists(select 1 from pg_catalog.pg_roles where rolname='render_alpha_potion') then raise exception 'unexpected existing roles'; end if;
 if (select count(*) from pg_catalog.pg_auth_members m join pg_catalog.pg_roles r on r.oid=m.member where r.rolname='render_alpha_login')<>9 or (select count(*) from pg_catalog.pg_auth_members m join pg_catalog.pg_roles r on r.oid=m.member join pg_catalog.pg_roles a on a.oid=m.roleid where r.rolname='render_alpha_login' and a.rolname in ('clan_empire_runtime','clan_empire_snapshot_runtime','clan_empire_snapshot_v2_runtime','clan_empire_shop_runtime','render_alpha_hunt','render_alpha_inventory','render_alpha_craft','render_alpha_daily','render_alpha_training') and not m.inherit_option and m.set_option and not m.admin_option)<>9 then raise exception 'unexpected runtime memberships'; end if;
 if (select count(*) from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace where n.nspname='clan_empire' and c.relkind in ('r','p'))<>29 or exists(select 1 from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace where n.nspname='clan_empire' and c.relkind in ('r','p') and not c.relrowsecurity) then raise exception 'unexpected existing schema'; end if;
 if exists(select 1 from pg_catalog.pg_namespace where nspname not in ('pg_catalog','information_schema','public','clan_empire') and nspname not like 'pg_toast%' and nspname not like 'pg_temp_%') then raise exception 'unexpected schemas'; end if;
end $$;
create role render_alpha_potion nologin noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls;
grant usage on schema clan_empire to render_alpha_potion;
grant select,update(health,energy,health_at,energy_at) on clan_empire.characters to render_alpha_potion;
grant select on clan_empire.identities,clan_empire.rules to render_alpha_potion;
grant select,insert,update(gold,crystals) on clan_empire.wallets to render_alpha_potion;
grant select,insert on clan_empire.wallet_events,clan_empire.potion_receipts to render_alpha_potion;
grant select(account_id,request_id,result) on clan_empire.hunt_receipts to render_alpha_potion;
create policy render_alpha_potion on clan_empire.hunt_receipts for select to render_alpha_potion using(account_id::text=pg_catalog.current_setting('clan_empire.alpha_account',true));
grant select,insert,update(quantity) on clan_empire.potion_stock to render_alpha_potion;
grant execute on function clan_empire.apply_wallet_event(uuid,text,bigint,bigint) to render_alpha_potion;
create policy render_alpha_potion on clan_empire.rules for select to render_alpha_potion using(true);
create policy render_alpha_potion on clan_empire.characters for all to render_alpha_potion using(account_id::text=pg_catalog.current_setting('clan_empire.alpha_account',true)) with check(account_id::text=pg_catalog.current_setting('clan_empire.alpha_account',true));
create policy render_alpha_potion on clan_empire.identities for all to render_alpha_potion using(account_id::text=pg_catalog.current_setting('clan_empire.alpha_account',true) and provider='telegram' and subject=pg_catalog.current_setting('clan_empire.alpha_subject',true)) with check(account_id::text=pg_catalog.current_setting('clan_empire.alpha_account',true) and provider='telegram' and subject=pg_catalog.current_setting('clan_empire.alpha_subject',true));
create policy render_alpha_potion on clan_empire.wallets for all to render_alpha_potion using(account_id::text=pg_catalog.current_setting('clan_empire.alpha_account',true)) with check(account_id::text=pg_catalog.current_setting('clan_empire.alpha_account',true));
create policy render_alpha_potion on clan_empire.wallet_events for all to render_alpha_potion using(account_id::text=pg_catalog.current_setting('clan_empire.alpha_account',true)) with check(account_id::text=pg_catalog.current_setting('clan_empire.alpha_account',true));
create policy render_alpha_potion on clan_empire.potion_stock for all to render_alpha_potion using(account_id::text=pg_catalog.current_setting('clan_empire.alpha_account',true)) with check(account_id::text=pg_catalog.current_setting('clan_empire.alpha_account',true));
create policy render_alpha_potion on clan_empire.potion_receipts for all to render_alpha_potion using(account_id::text=pg_catalog.current_setting('clan_empire.alpha_account',true)) with check(account_id::text=pg_catalog.current_setting('clan_empire.alpha_account',true));
grant render_alpha_potion to render_alpha_login with inherit false, set true;
commit;
