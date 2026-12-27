-- Apply once as the table owner on the isolated Render alpha database,
-- after render-alpha-hero.sql.
-- A third look, the black she-wolf ("shadow"). No row changes: the column and
-- the registration function accept one more value. The function keeps its owner,
-- rights and everything else, only its list of looks grows.
begin;
set local lock_timeout='5s';
do $$
declare v_old text; v_new text;
begin
 if to_regprocedure('clan_empire.change_hero_v1(uuid,text,text)') is null
 then raise exception 'hero migration required'; end if;
 v_old:=pg_catalog.pg_get_functiondef('clan_empire.register_verified_identity(text,text,text,text)'::regprocedure);
 v_new:=replace(v_old,'(''black'',''silver'')','(''black'',''silver'',''shadow'')');
 if length(v_new)-length(v_old)<>length(',''shadow''') then raise exception 'unexpected registration function'; end if;
 execute v_new;
end $$;
alter table clan_empire.characters drop constraint characters_form_check;
alter table clan_empire.characters add constraint characters_form_check check(form in ('black','silver','shadow'));
commit;
