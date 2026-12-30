-- Apply once as the table owner on the isolated Render alpha database,
-- after render-alpha-clan-hosts.sql.
-- The outer market: wolves sell resources to each other. One new table; the
-- reader of the lair also tells how much is waiting on the market. No existing
-- row is changed.
begin;
set local lock_timeout='5s';
do $$ begin
 if to_regprocedure('clan_empire.clan_perk_v1(uuid)') is null
 then raise exception 'clan hosts migration required'; end if;
end $$;
-- The goods of a lot have already left the backpack of the seller.
-- goods_out: collected by the buyer, or taken back by the seller of an unsold lot.
create table clan_empire.market_lots(
 id bigint generated always as identity primary key,
 seller uuid not null references clan_empire.accounts(id),
 item text not null check(item in ('wood','hide','bone','fang','ore','meat','claw')),
 n integer not null check(n between 1 and 10000),
 price integer not null check(price between 1 and 1000000),
 net integer not null check(net between 0 and price),
 home integer not null check(home>=0),
 created bigint not null,
 until bigint not null check(until>created),
 buyer uuid references clan_empire.accounts(id) check(buyer<>seller),
 sold_at bigint,
 arrives bigint,
 goods_out boolean not null default false,
 gold_out boolean not null default false,
 check((buyer is null)=(sold_at is null) and (buyer is null)=(arrives is null) and (buyer is not null or not gold_out))
);
create index market_lots_open on clan_empire.market_lots(until) where buyer is null and not goods_out;
create index market_lots_seller on clan_empire.market_lots(seller,created);
create index market_lots_buyer on clan_empire.market_lots(buyer,sold_at) where buyer is not null;
alter table clan_empire.market_lots enable row level security;
revoke all on clan_empire.market_lots from public;

-- Every change of a lot. The row of the acting wolf is locked by the caller,
-- so its own limits cannot be passed twice; a lot is locked before it is sold.
create function clan_empire.market_act_v1(p_account uuid,p_action text,p_data jsonb)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
 v_now bigint; v_day bigint; v_lot clan_empire.market_lots%rowtype;
begin
 if p_account is null or p_account::text is distinct from pg_catalog.current_setting('clan_empire.alpha_account',true)
 then raise exception 'account_scope_denied' using errcode='42501'; end if;
 v_now:=floor(extract(epoch from pg_catalog.clock_timestamp())*1000)::bigint;
 v_day:=v_now-v_now%86400000;
 if p_action='sell' then
  -- Finished deals are kept two days for the daily limits, then forgotten.
  delete from clan_empire.market_lots where seller=p_account and created<v_now-3*86400000 and goods_out and (buyer is null or gold_out and sold_at<v_now-2*86400000);
  if (select count(*) from clan_empire.market_lots where seller=p_account and buyer is null and not goods_out)>=(p_data->>'lots')::integer
   or (select count(*) from clan_empire.market_lots where seller=p_account and created>=v_day)>=(p_data->>'posts')::integer
  then return '{"error":"trade_limit"}'::jsonb; end if;
  insert into clan_empire.market_lots(seller,item,n,price,net,home,created,until)
   values(p_account,p_data->>'item',(p_data->>'n')::integer,(p_data->>'price')::integer,(p_data->>'net')::integer,(p_data->>'home')::integer,v_now,v_now+(p_data->>'keep')::bigint)
   returning * into v_lot;
  return pg_catalog.jsonb_build_object('lot',v_lot.id);
 end if;
 select * into v_lot from clan_empire.market_lots where id=(p_data->>'lot')::bigint for update;
 if not found then return '{"error":"lot_gone"}'::jsonb; end if;
 if p_action='peek' then
  if v_lot.buyer is not null or v_lot.goods_out or v_lot.until<=v_now or v_lot.seller=p_account then return '{"error":"lot_gone"}'::jsonb; end if;
  if (select count(*) from clan_empire.market_lots where buyer=p_account and sold_at>=v_day)>=(p_data->>'buys')::integer then return '{"error":"trade_limit"}'::jsonb; end if;
  return pg_catalog.jsonb_build_object('item',v_lot.item,'n',v_lot.n,'price',v_lot.price,'home',v_lot.home);
 elsif p_action='buy' then
  if v_lot.buyer is not null or v_lot.goods_out or v_lot.until<=v_now or v_lot.seller=p_account then return '{"error":"lot_gone"}'::jsonb; end if;
  update clan_empire.market_lots set buyer=p_account,sold_at=v_now,arrives=v_now+(p_data->>'road')::bigint where id=v_lot.id returning * into v_lot;
  return pg_catalog.jsonb_build_object('arrives',v_lot.arrives);
 elsif p_action='take' then
  if v_lot.buyer=p_account and not v_lot.goods_out and v_lot.arrives<=v_now or v_lot.seller=p_account and v_lot.buyer is null and not v_lot.goods_out then
   update clan_empire.market_lots set goods_out=true where id=v_lot.id;
   return pg_catalog.jsonb_build_object('item',v_lot.item,'n',v_lot.n);
  elsif v_lot.seller=p_account and v_lot.buyer is not null and not v_lot.gold_out then
   update clan_empire.market_lots set gold_out=true where id=v_lot.id;
   return pg_catalog.jsonb_build_object('gold',v_lot.net);
  end if;
  return '{"error":"lot_gone"}'::jsonb;
 end if;
 raise exception 'unknown_market_action';
end $$;
revoke all on function clan_empire.market_act_v1(uuid,text,jsonb) from public;
grant execute on function clan_empire.market_act_v1(uuid,text,jsonb) to render_alpha_hunt;

-- What the market shows to one wolf: names and cells only, never an account.
create function clan_empire.read_market_v1(p_token_hash text,p_subject text)
returns jsonb language sql stable security definer set search_path='' as $$
 with who as (
  select i.account_id,floor(extract(epoch from pg_catalog.clock_timestamp())*1000)::bigint as now
  from clan_empire.telegram_sessions s join clan_empire.identities i on i.provider='telegram' and i.subject=s.subject
  where s.token_hash=p_token_hash and s.subject=p_subject and s.revoked_at is null and s.expires_at>pg_catalog.clock_timestamp()
 )
 select pg_catalog.jsonb_build_object('now',who.now,
  'lots',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id',o.id,'item',o.item,'n',o.n,'price',o.price,'home',o.home,'until',o.until,'name',o.nickname) order by o.until desc,o.id desc),'[]'::jsonb)
   from (select l.*,c.nickname from clan_empire.market_lots l join clan_empire.characters c on c.account_id=l.seller
    where l.buyer is null and not l.goods_out and l.until>who.now and l.seller<>who.account_id order by l.until desc,l.id desc limit 100) o),
  'mine',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id',l.id,'item',l.item,'n',l.n,'price',l.price,'net',l.net,'until',l.until,'sold',l.buyer is not null) order by l.id desc),'[]'::jsonb)
   from clan_empire.market_lots l where l.seller=who.account_id and (l.buyer is null and not l.goods_out or l.buyer is not null and not l.gold_out)),
  'coming',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id',l.id,'item',l.item,'n',l.n,'price',l.price,'start',l.sold_at,'arrives',l.arrives,'name',c.nickname) order by l.arrives,l.id),'[]'::jsonb)
   from clan_empire.market_lots l join clan_empire.characters c on c.account_id=l.seller where l.buyer=who.account_id and not l.goods_out),
  'posts',(select count(*) from clan_empire.market_lots l where l.seller=who.account_id and l.created>=who.now-who.now%86400000),
  'buys',(select count(*) from clan_empire.market_lots l where l.buyer=who.account_id and l.sold_at>=who.now-who.now%86400000))
 from who;
$$;
revoke all on function clan_empire.read_market_v1(text,text) from public;
grant execute on function clan_empire.read_market_v1(text,text) to clan_empire_snapshot_v2_runtime;

-- The body of render-alpha-clan-hosts.sql with what waits on the market.
create or replace function clan_empire.read_lair_state_v1(p_token_hash text,p_subject text)
returns jsonb language sql stable security definer set search_path='' as $$
 select case when c.lair_state is null then '{}'::jsonb
  when f.subject is not null and (f.gift1_at is null or
    (f.gift5_at is null and clan_empire.reached_level_v1(c.account_id,5)) or
    (a.account_id is not null and a.gifts_opened_at is null))
   then c.lair_state || '{"welcomeDue":true}'::jsonb || k.perk
  else c.lair_state || k.perk end
 from clan_empire.telegram_sessions s
 join clan_empire.identities i on i.provider='telegram' and i.subject=s.subject
 join clan_empire.characters c on c.account_id=i.account_id
 left join clan_empire.referrals f on f.subject=i.subject
 left join clan_empire.referral_answers a on a.account_id=c.account_id
 cross join lateral (select floor(extract(epoch from pg_catalog.clock_timestamp())*1000)::bigint as now) t
 cross join lateral (select pg_catalog.jsonb_build_object('clanLevel',coalesce((select l.level from clan_empire.clan_members m
   join clan_empire.clans l on l.id=m.clan_id where m.account_id=c.account_id),0),
  'marketDue',(select count(*) from clan_empire.market_lots l where l.seller=c.account_id and (l.buyer is not null and not l.gold_out or l.buyer is null and not l.goods_out and l.until<=t.now))
   +(select count(*) from clan_empire.market_lots l where l.buyer=c.account_id and not l.goods_out and l.arrives<=t.now)) as perk) k
 where s.token_hash=p_token_hash and s.subject=p_subject
  and s.revoked_at is null and s.expires_at>pg_catalog.clock_timestamp();
$$;
commit;
