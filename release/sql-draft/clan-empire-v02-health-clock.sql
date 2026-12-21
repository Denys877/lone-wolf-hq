-- Disposable database draft only. Existing health starts recovery at migration time.
begin;
alter table clan_empire.characters add column health_at timestamptz not null default clock_timestamp();
commit;
