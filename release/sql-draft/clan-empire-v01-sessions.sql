-- Review draft: independent Telegram game sessions, not HQ device_sessions.
begin;
create table clan_empire.telegram_sessions (
 token_hash text primary key check(token_hash ~ '^[0-9a-f]{64}$'),
 proof_hash text not null unique check(proof_hash ~ '^[0-9a-f]{64}$'),
 subject text not null check(subject ~ '^[1-9][0-9]{0,15}$' and case when subject ~ '^[1-9][0-9]{0,15}$' then subject::bigint <= 4503599627370495 else false end),
 issued_at timestamptz not null,
 expires_at timestamptz not null check(expires_at=issued_at+interval '8 hours'),
 revoked_at timestamptz
);
create index clan_empire_telegram_sessions_subject on clan_empire.telegram_sessions(subject,issued_at);
create index clan_empire_telegram_sessions_expiry on clan_empire.telegram_sessions(expires_at);
alter table clan_empire.telegram_sessions enable row level security;
revoke all on clan_empire.telegram_sessions from public,anon,authenticated,service_role;
grant select,insert on clan_empire.telegram_sessions to service_role;
grant update(revoked_at) on clan_empire.telegram_sessions to service_role;
create function clan_empire.issue_telegram_session(p_token_hash text,p_proof_hash text,p_subject text,p_auth_date bigint)
returns timestamptz language plpgsql volatile security invoker set search_path='' as $$
declare t timestamptz;
begin
 if p_subject is null or p_subject !~ '^[1-9][0-9]{0,15}$' or p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' or p_proof_hash is null or p_proof_hash !~ '^[0-9a-f]{64}$' or p_auth_date is null then
  raise exception 'invalid_session' using errcode='22023';
 end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('clan_empire:telegram_session:'||p_subject,0));
 t:=pg_catalog.clock_timestamp();
 if p_auth_date < floor(extract(epoch from t))::bigint-300 or p_auth_date > floor(extract(epoch from t))::bigint+30 then return null; end if;
 if exists(select 1 from clan_empire.telegram_sessions where proof_hash=p_proof_hash) then return null; end if;
 if (select count(*) from clan_empire.telegram_sessions where subject=p_subject and issued_at>t-interval '10 minutes')>=5 then return null; end if;
 if (select count(*) from clan_empire.telegram_sessions where subject=p_subject and revoked_at is null and expires_at>t)>=5 then return null; end if;
 insert into clan_empire.telegram_sessions(token_hash,proof_hash,subject,issued_at,expires_at) values(p_token_hash,p_proof_hash,p_subject,t,t+interval '8 hours')
 on conflict do nothing;
 if not found then return null; end if;
 return t+interval '8 hours';
end $$;
create function clan_empire.read_telegram_session(p_token_hash text)
returns text language sql volatile security invoker set search_path='' as $$
 select subject from clan_empire.telegram_sessions where token_hash=p_token_hash and revoked_at is null and expires_at>pg_catalog.clock_timestamp();
$$;
create function clan_empire.revoke_telegram_session(p_token_hash text)
returns void language sql volatile security invoker set search_path='' as $$
 update clan_empire.telegram_sessions set revoked_at=pg_catalog.clock_timestamp() where token_hash=p_token_hash and revoked_at is null;
$$;
revoke all on function clan_empire.issue_telegram_session(text,text,text,bigint),clan_empire.read_telegram_session(text),clan_empire.revoke_telegram_session(text) from public,anon,authenticated,service_role;
grant execute on function clan_empire.issue_telegram_session(text,text,text,bigint),clan_empire.read_telegram_session(text),clan_empire.revoke_telegram_session(text) to service_role;
commit;
