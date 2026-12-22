-- Draft only. No runtime or shop owner grants until privilege review.
begin;
create function clan_empire.debit_shop_gold(p_account uuid,p_request uuid,p_template text)
returns bigint language plpgsql security definer set search_path='' as $$
declare price bigint;
begin
 if p_account is null or p_request is null or p_template is null then raise exception 'invalid_purchase'; end if;
 select case rarity when 'common' then 100 when 'uncommon' then 350 when 'rare' then 1200 when 'epic' then 4500 when 'legendary' then 18000 end into price
 from clan_empire.item_templates where id=p_template;
 if price is null or price<=0 then raise exception 'item_unavailable'; end if;
 return (clan_empire.apply_wallet_event(p_account,'shop:'||p_request::text,-price,0)->>'gold')::bigint;
end $$;
revoke all on function clan_empire.debit_shop_gold(uuid,uuid,text) from public,anon,authenticated,service_role,clan_empire_runtime,clan_empire_shop_runtime,clan_empire_shop_owner;
-- This internal helper must never be exposed as an independent API.
commit;
