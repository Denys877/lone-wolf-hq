-- Apply once as the table owner on the isolated Render alpha database,
-- after render-alpha-prices.sql.
-- A fourth look, the marked wolf ("marked"). It is only taken for crystals, so
-- the registration function stays as it is. No row changes: the column accepts
-- one more value.
begin;
set local lock_timeout='5s';
do $$ begin
 if not exists(select 1 from pg_catalog.pg_constraint where conrelid='clan_empire.characters'::regclass and conname='characters_form_check' and pg_catalog.pg_get_constraintdef(oid) like '%shadow%')
 then raise exception 'looks migration required'; end if;
end $$;
alter table clan_empire.characters drop constraint characters_form_check;
alter table clan_empire.characters add constraint characters_form_check check(form in ('black','silver','shadow','marked'));
commit;
