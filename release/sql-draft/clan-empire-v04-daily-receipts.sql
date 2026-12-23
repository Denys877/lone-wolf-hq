-- Private draft after daily-login. The server chooses the day when a request
-- first commits. The same request can never advance another day's streak.
begin;
create table clan_empire.daily_login_receipts(
 account_id uuid not null,
 request_id uuid not null,
 login_day date not null,
 already_claimed boolean not null,
 primary key(account_id,request_id),
 foreign key(account_id,login_day) references clan_empire.daily_login_claims(account_id,login_day)
);
alter table clan_empire.daily_login_receipts enable row level security;
revoke all on clan_empire.daily_login_receipts from public,anon,authenticated,service_role,clan_empire_runtime,clan_empire_hunt_runtime;
commit;
