-- Run after shop-role draft on disposable PostgreSQL only.
do $$
declare t text; p text;
begin
 foreach t in array array['wallets','wallet_events','characters','inventory_items','shop_receipts'] loop
  foreach p in array array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER'] loop
   if has_table_privilege('clan_empire_shop_runtime','clan_empire.'||t,p) then raise exception 'unexpected shop privilege: % %',t,p; end if;
  end loop;
 end loop;
 if has_function_privilege('clan_empire_shop_runtime','clan_empire.apply_wallet_event(uuid,text,bigint,bigint)','EXECUTE') then raise exception 'generic wallet mutation exposed'; end if;
 if pg_has_role('clan_empire_login','clan_empire_shop_runtime','MEMBER') then raise exception 'premature shop activation'; end if;
end $$;
