-- Apply once as the table owner on the isolated Render alpha database.
-- Keep original item IDs for shop and hunt receipt replays.
begin;
set local lock_timeout='5s';
alter table clan_empire.inventory_items add column sold_at timestamptz,
 add constraint sold_item_not_equipped check (sold_at is null or not equipped);
-- All runtime readers, including the snapshot and shop roles, use RLS.
create policy active_inventory_only on clan_empire.inventory_items
 as restrictive for select to public using (sold_at is null);

create function clan_empire.sell_bag_item_v1(p_account uuid,p_item uuid)
returns bigint language plpgsql security definer set search_path='' as $$
declare credit bigint;
begin
 if p_account is null or p_account::text is distinct from current_setting('clan_empire.alpha_account',true)
 or not exists(select 1 from clan_empire.identities where account_id=p_account
   and provider='telegram' and subject=current_setting('clan_empire.alpha_subject',true))
 then raise exception 'account_scope_denied'; end if;
 perform 1 from clan_empire.characters where account_id=p_account for update;
 update clan_empire.inventory_items i set sold_at=clock_timestamp()
 from clan_empire.item_templates t
 where i.account_id=p_account and i.id=p_item and i.template_id=t.id
 and not i.equipped and i.sold_at is null
 returning (case t.rarity when 'common' then 100 when 'uncommon' then 350
  when 'rare' then 1200 when 'epic' then 4500 when 'legendary' then 18000 end)/4 into credit;
 if credit is null then raise exception 'unknown_item'; end if;
 perform clan_empire.apply_wallet_event(p_account,'sale:'||p_item::text,credit,0::bigint);
 return credit;
end $$;
revoke all on function clan_empire.sell_bag_item_v1(uuid,uuid) from public;
grant execute on function clan_empire.sell_bag_item_v1(uuid,uuid) to render_alpha_inventory;
commit;
