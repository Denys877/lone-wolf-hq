import test from "node:test";
import assert from "node:assert/strict";
import {SHOP_CATALOG,quoteShopItem} from "./shop-catalog.mjs";
test("45 unique priced templates",()=>{
 assert.equal(SHOP_CATALOG.length,45);
 assert.equal(new Set(SHOP_CATALOG.map(i=>i.templateId)).size,45);
 assert.ok(SHOP_CATALOG.every(i=>Number.isSafeInteger(i.gold)&&i.gold>0));
});
test("authoritative price and level restrictions",()=>{
 assert.equal(quoteShopItem("weapon_common",1).gold,100);
 assert.equal(quoteShopItem("weapon_legendary",100).gold,18000);
 assert.throws(()=>quoteShopItem("weapon_legendary",99),/item_unavailable/);
 assert.throws(()=>quoteShopItem("unknown",100),/item_unavailable/);
 assert.throws(()=>quoteShopItem("weapon_common",0),/invalid_level/);
});
