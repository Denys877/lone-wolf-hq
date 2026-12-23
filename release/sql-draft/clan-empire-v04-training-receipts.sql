-- Review and disposable CI only. No hosted deployment or runtime grants.
begin;
create table clan_empire.training_receipts (
 account_id uuid not null references clan_empire.characters(account_id) on delete restrict,
 request_id uuid not null,
 result jsonb not null check (
 jsonb_typeof(result)='object' and octet_length(result::text)<=1024
 and result ?& array['xp','level','energy']
 and jsonb_typeof(result->'xp')='number'
 and jsonb_typeof(result->'level')='number'
 and jsonb_typeof(result->'energy')='number'
 and result->>'xp'='5'
 and result->>'level' ~ '^[0-9]{1,3}$'
 and (result->>'level')::integer between 1 and 100
 and result->>'energy' ~ '^[0-9]{1,7}$'
 and (result->>'energy')::integer between 0 and 1000000
 ),
 created_at timestamptz not null default clock_timestamp(),
 primary key(account_id,request_id)
);
alter table clan_empire.training_receipts enable row level security;
revoke all on clan_empire.training_receipts from public,anon,authenticated,service_role,clan_empire_runtime;
commit;
