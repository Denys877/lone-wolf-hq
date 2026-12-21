-- Review draft. No login password or hosted change. Run after sessions draft.
begin;
create role clan_empire_runtime nologin nosuperuser nocreatedb nocreaterole noinherit noreplication nobypassrls;
grant usage on schema clan_empire to clan_empire_runtime;
grant select on clan_empire.rules,clan_empire.accounts,clan_empire.identities,clan_empire.characters,clan_empire.telegram_sessions to clan_empire_runtime;
grant insert on clan_empire.accounts,clan_empire.identities,clan_empire.characters,clan_empire.telegram_sessions to clan_empire_runtime;
grant update(revoked_at) on clan_empire.telegram_sessions to clan_empire_runtime;
-- Trusted backend only; no browser membership or grants. No linking, XP writes, or HQ privileges.
create policy runtime_read on clan_empire.rules for select to clan_empire_runtime using(true);
create policy runtime_read on clan_empire.accounts for select to clan_empire_runtime using(true);
create policy runtime_insert on clan_empire.accounts for insert to clan_empire_runtime with check(true);
create policy runtime_read on clan_empire.identities for select to clan_empire_runtime using(true);
create policy runtime_insert on clan_empire.identities for insert to clan_empire_runtime with check(true);
create policy runtime_read on clan_empire.characters for select to clan_empire_runtime using(true);
create policy runtime_insert on clan_empire.characters for insert to clan_empire_runtime with check(true);
create policy runtime_read on clan_empire.telegram_sessions for select to clan_empire_runtime using(true);
create policy runtime_insert on clan_empire.telegram_sessions for insert to clan_empire_runtime with check(true);
create policy runtime_revoke on clan_empire.telegram_sessions for update to clan_empire_runtime using(true) with check(true);
grant execute on function clan_empire.register_verified_identity(text,text,text,text),clan_empire.read_verified_character(text,text),clan_empire.issue_telegram_session(text,text,text,bigint),clan_empire.read_telegram_session(text),clan_empire.revoke_telegram_session(text) to clan_empire_runtime;

-- Shared fixed-window limiter: provisional closed-alpha limits.
-- Store keyed hashes, not IP addresses. A global cap bounds bucket cardinality.
create table clan_empire.rate_windows(
 bucket text not null check(bucket='global' or bucket ~ '^[0-9a-f]{64}$'),
 minute bigint not null check(minute>=0),
 hits integer not null check(hits between 1 and 300),
 primary key(bucket,minute)
);
create index clan_empire_rate_windows_minute on clan_empire.rate_windows(minute);
alter table clan_empire.rate_windows enable row level security;
revoke all on clan_empire.rate_windows from public,anon,authenticated,service_role;
grant select,insert,update(hits),delete on clan_empire.rate_windows to clan_empire_runtime;
create policy runtime_limit on clan_empire.rate_windows for all to clan_empire_runtime using(true) with check(true);
create function clan_empire.consume_rate_limit(p_key text)
returns boolean language plpgsql volatile security invoker set search_path='' as $$
declare m bigint; n integer;
begin
 if p_key is null or p_key !~ '^[0-9a-f]{64}$' then raise exception 'invalid_rate_key' using errcode='22023'; end if;
 -- Serialize only short limiter transactions, across all instances.
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('clan_empire:rate_limit:v1',0));
 m:=floor(extract(epoch from pg_catalog.clock_timestamp())/60)::bigint;
 delete from clan_empire.rate_windows where minute<m-1;
 if coalesce((select hits from clan_empire.rate_windows where bucket='global' and minute=m),0)>=300 then return false; end if;
 if coalesce((select hits from clan_empire.rate_windows where bucket=p_key and minute=m),0)>=30 then return false; end if;
 insert into clan_empire.rate_windows(bucket,minute,hits) values('global',m,1)
 on conflict(bucket,minute) do update set hits=clan_empire.rate_windows.hits+1;
 insert into clan_empire.rate_windows(bucket,minute,hits) values(p_key,m,1)
 on conflict(bucket,minute) do update set hits=clan_empire.rate_windows.hits+1;
 return true;
end $$;
revoke all on function clan_empire.consume_rate_limit(text) from public,anon,authenticated,service_role;
grant execute on function clan_empire.consume_rate_limit(text) to clan_empire_runtime;
commit;
