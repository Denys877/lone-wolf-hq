-- Apply once as the table owner on the isolated Render alpha database.
-- Keeps an unfinished hunt in the character row, so a restart cannot lose it.
-- Adds one nullable column: existing rows are not rewritten, older code ignores it.
begin;
set local lock_timeout='5s';
alter table clan_empire.characters add column active_hunt jsonb
 constraint active_hunt_bounded check (active_hunt is null or
  (jsonb_typeof(active_hunt)='object' and octet_length(active_hunt::text)<=8192));
grant update(active_hunt) on clan_empire.characters to render_alpha_hunt;
commit;
