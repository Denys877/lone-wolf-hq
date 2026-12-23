-- Disposable CI only: assert private tables cannot be accessed by client or existing game roles.
do $$
declare t text; r text; p text;
begin
 foreach t in array array['daily_login_claims','daily_login_receipts','forge_receipts','potion_stock','potion_receipts','material_stock','material_hunt_receipts','craft_receipts','character_achievement_events','character_achievements','character_chronicle','boss_receipts'] loop
  if not exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='clan_empire' and c.relname=t and c.relrowsecurity) then raise exception 'Missing RLS: %',t; end if;
  foreach r in array array['anon','authenticated','service_role','clan_empire_runtime','clan_empire_hunt_runtime',
   'clan_empire_login','clan_empire_training_runtime','clan_empire_shop_runtime','clan_empire_shop_owner'] loop
   foreach p in array array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER'] loop
    if has_table_privilege(r,format('clan_empire.%I',t),p) then raise exception 'Unexpected privilege: % % %',r,t,p; end if;
   end loop;
  end loop;
 end loop;
end $$;
