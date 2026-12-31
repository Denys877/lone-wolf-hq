import test from "node:test";
import assert from "node:assert/strict";
import {ITEM_CATALOG} from "./item-catalog.mjs";
import {forgeCost,forgeBonuses,forgeUpgrade} from "./forge.mjs";
test("all 45 templates support five paid upgrades and reject sixth",()=>{
 assert.equal(ITEM_CATALOG.length,45);
 for(const template of ITEM_CATALOG){
 let item={templateId:template.id,upgrade:0},wallet={gold:200000,crystals:7};
 for(let rank=0;rank<5;rank++){
 const cost=forgeCost(template.id,rank),next=forgeUpgrade(wallet,item);
 assert.equal(next.wallet.gold,wallet.gold-cost);assert.equal(next.wallet.crystals,7);assert.equal(next.item.upgrade,rank+1);
 assert.throws(()=>forgeUpgrade({gold:cost-1,crystals:7},item),/insufficient_or_overflow/);
 for(const [key,value] of Object.entries(forgeBonuses(template.id,rank)))assert.ok(forgeBonuses(template.id,rank+1)[key]>value);
 item=next.item;wallet=next.wallet;
 }
 if(["common","uncommon"].includes(template.rarity))assert.throws(()=>forgeUpgrade(wallet,item),/upgrade_unavailable/);
 }
});
test("reject forged template and invalid rank",()=>{
 for(const rank of [-1,0.5,5,NaN])assert.throws(()=>forgeCost("weapon_common",rank),/upgrade_unavailable/);
 assert.throws(()=>forgeCost("fake",0),/upgrade_unavailable/);
});
