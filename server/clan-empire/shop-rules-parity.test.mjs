import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {DEFAULT_RULES,STEEP,xpThreshold,progression} from "./rules.mjs";
import {FORMER_CATALOG,SHOP_CATALOG,saleGold} from "./shop-catalog.mjs";
const sql=readFileSync(new URL("../../release/sql-draft/clan-empire-v03-shop-purchase.sql",import.meta.url),"utf8");
test("the former purchase SQL matches every catalog price, and every level up to 25",()=>{
 const base=Number(sql.match(/xp < (\d+)::bigint\*t\.min_level\*\(t\.min_level-1\)\/2/)?.[1]);
 assert.equal(base,DEFAULT_RULES.xpBase);
 assert.equal(DEFAULT_RULES.maxLevel,100);
 for(let level=1;level<=25;level++){
 const threshold=base*level*(level-1)/2;
 assert.equal(threshold,xpThreshold(level));
 assert.equal(progression(threshold).level,level);
 if(level>1)assert.equal(progression(threshold-1).level,level-1);
 }
 for(const item of FORMER_CATALOG){
 const rarity=item.templateId.split("_").at(-1);
 const price=Number(sql.match(new RegExp("when '"+rarity+"' then (\\d+)"))?.[1]);
 assert.equal(price,item.gold,item.templateId);
 assert.ok(item.minLevel<=DEFAULT_RULES.maxLevel);
 }
});

const currentSql=readFileSync(new URL("../../release/sql-draft/clan-empire-v03-shop-purchase-rules.sql",import.meta.url),"utf8");
test("current purchase draft uses persisted character rules and level cap",()=>{
 assert.match(currentSql,/join clan_empire\.rules r on r\.version=c\.rules_version/);
 assert.match(currentSql,/t\.min_level > max_level_value/);
 assert.match(currentSql,/xp < xp_base_value\*t\.min_level\*\(t\.min_level-1\)\/2/);
 for(const item of FORMER_CATALOG){
  const rarity=item.templateId.split("_").at(-1);
  assert.equal(Number(currentSql.match(new RegExp("when '"+rarity+"' then (\\d+)"))?.[1]),item.gold,item.templateId);
 }
});

test("the prices migration asks what the shop shows, half as much again, and nothing else changes",()=>{
 const read=f=>readFileSync(new URL(f,import.meta.url),"utf8"),next=read("./render-alpha-prices.sql"),sale=read("./render-alpha-sale.sql");
 const price=(text,rarity)=>[...text.matchAll(new RegExp("when '"+rarity+"' then (\\d+)","g"))].map(m=>Number(m[1]));
 for(const [i,item] of SHOP_CATALOG.entries()){
  const rarity=item.templateId.split("_").at(-1),was=FORMER_CATALOG[i];
  assert.deepEqual(price(next,rarity),[item.gold,item.gold]);
  assert.equal(item.gold,was.gold*1.5);assert.equal(item.minLevel,was.minLevel);
  assert.equal(saleGold(item.templateId),Math.floor(price(sale,rarity)[0]/4));
 }
 const body=s=>s.slice(s.indexOf("function clan_empire.purchase_shop_item"),s.indexOf("end $$;",s.indexOf("function clan_empire.purchase_shop_item"))).replace(/ then \d+/g,"");
 assert.equal(body(next),body(currentSql));
 assert.equal(saleGold("unknown"),null);
});

test("the curve migration changes only the experience asked for, by the numbers of the rules",()=>{
 const next=readFileSync(new URL("./render-alpha-curve.sql",import.meta.url),"utf8"),prices=readFileSync(new URL("./render-alpha-prices.sql",import.meta.url),"utf8");
 const was="xp < xp_base_value*t.min_level*(t.min_level-1)/2 then";assert.equal(prices.split(was).length,2);assert.ok(next.includes("'"+was+"'"));
 assert.ok(next.includes("'xp < xp_base_value*(t.min_level*(t.min_level-1)/2+3*greatest(0,t.min_level*(t.min_level-1)/2-300)) then'"));
 assert.equal(STEEP.from*(STEEP.from-1)/2,300);assert.equal(STEEP.times,4);
 for(let l=1;l<=100;l++)assert.equal(xpThreshold(l),100*(l*(l-1)/2+3*Math.max(0,l*(l-1)/2-300)));
});
