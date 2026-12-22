import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {DEFAULT_RULES,xpThreshold,progression} from "./rules.mjs";
import {SHOP_CATALOG} from "./shop-catalog.mjs";
const sql=readFileSync(new URL("../../release/sql-draft/clan-empire-v03-shop-purchase.sql",import.meta.url),"utf8");
test("purchase SQL default curve matches every level and catalog price",()=>{
 const base=Number(sql.match(/xp < (\d+)::bigint\*t\.min_level\*\(t\.min_level-1\)\/2/)?.[1]);
 assert.equal(base,DEFAULT_RULES.xpBase);
 assert.equal(DEFAULT_RULES.maxLevel,100);
 for(let level=1;level<=100;level++){
 const threshold=base*level*(level-1)/2;
 assert.equal(threshold,xpThreshold(level));
 assert.equal(progression(threshold).level,level);
 if(level>1)assert.equal(progression(threshold-1).level,level-1);
 }
 for(const item of SHOP_CATALOG){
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
 for(const item of SHOP_CATALOG){
  const rarity=item.templateId.split("_").at(-1);
  assert.equal(Number(currentSql.match(new RegExp("when '"+rarity+"' then (\\d+)"))?.[1]),item.gold,item.templateId);
 }
});
