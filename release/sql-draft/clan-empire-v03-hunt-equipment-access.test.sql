-- Disposable CI only.
begin;
do $audit$
declare t text; p text;
begin
 foreach t in array array['clan_empire.inventory_items','clan_empire.item_templates'] loop
  foreach p in array array['INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER'] loop
   if has_table_privilege('clan_empire_hunt_runtime',t,p) then raise exception 'unexpected equipment privilege: % %',t,p; end if;
  end loop;
  foreach p in array array['INSERT','UPDATE','REFERENCES'] loop
   if has_any_column_privilege('clan_empire_hunt_runtime',t,p) then raise exception 'unexpected equipment column privilege: % %',t,p; end if;
  end loop;
  if not has_column_privilege('clan_empire_hunt_runtime',t,'id','SELECT') then raise exception 'missing equipment read: %',t; end if;
 end loop;
 if has_column_privilege('clan_empire_hunt_runtime','clan_empire.inventory_items','acquired_at','SELECT') then raise exception 'unnecessary inventory timestamp access'; end if;
end $audit$;
set local role clan_empire_hunt_runtime;
do $visibility$
begin
 if exists(select id from clan_empire.inventory_items where not equipped) then raise exception 'unequipped inventory exposed'; end if;
 if (select count(id) from clan_empire.item_templates)<>45 then raise exception 'catalog unavailable'; end if;
end $visibility$;
rollback;
