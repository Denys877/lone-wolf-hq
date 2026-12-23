import test from "node:test";
import assert from "node:assert/strict";
import {catalog} from "./preview-catalog.mjs";
import {RECIPES,craftItem,craftAvailable} from "./crafting.mjs";
import {resetDemo,buyDemo} from "./demo-hunt.mjs";
import {upgradeItem,upgradeCost,upgradedBonuses} from "./forge.mjs";
import {materialDrop} from "./materials.mjs";

test("all 45 recipes have obtainable materials and enforce exact costs",()=>{
  assert.equal(RECIPES.length,45);
  assert.equal(new Set(RECIPES.map(r=>r.id)).size,45);
  const obtainable=new Set(Array.from({length:5},(_,i)=>Object.keys(materialDrop(i,true))).flat());
  for(const r of RECIPES){
    const base=resetDemo(r.minLevel,0);
    const s={...base,materials:{...r.cost}};
    assert.ok(craftAvailable(s,r),r.id);
    for(const [k,n] of Object.entries(r.cost)){
      assert.ok(obtainable.has(k)&&Number.isSafeInteger(n)&&n>0,r.id);
      assert.throws(()=>craftItem({...s,materials:{...s.materials,[k]:n-1}},r.id),/craft_unavailable/);
    }
    const next=craftItem(s,r.id);
    assert.equal(next.items.length,1);
    assert.equal(next.items[0].templateId,r.id);
    assert.equal(next.wallet.gold,s.wallet.gold);
    for(const k of Object.keys(r.cost))assert.equal(next.materials[k],0);
    assert.throws(()=>craftItem(next,r.id),/craft_unavailable/);
    if(r.minLevel>1)assert.throws(()=>craftItem({...resetDemo(r.minLevel-1,0),materials:{...r.cost}},r.id),/craft_unavailable/);
    assert.throws(()=>craftItem({...s,items:Array.from({length:20},(_,i)=>({id:String(i),equipped:false}))},r.id),/craft_unavailable/);
  }
});
test("all 45 purchases and 225 forge upgrades conserve gold and enforce caps",()=>{
  assert.equal(catalog.length,45);
  for(const p of catalog){
    const base=resetDemo(p.minLevel,0);
    const s={...base,wallet:{gold:p.gold*10,crystals:0}};
    let next=buyDemo(s,p.templateId);
    assert.equal(next.wallet.gold,s.wallet.gold-p.gold);
    assert.throws(()=>buyDemo({...s,wallet:{gold:p.gold-1,crystals:0}},p.templateId));
    if(p.minLevel>1)assert.throws(()=>buyDemo({...resetDemo(p.minLevel-1,0),wallet:s.wallet},p.templateId));
    const id=next.items[0].id;
    for(let rank=1;rank<=5;rank++){
      const before=next,cost=upgradeCost(before.items[0]);
      assert.equal(cost,Math.ceil(p.gold*rank/2));
      assert.throws(()=>upgradeItem({...before,wallet:{gold:cost-1,crystals:0}},id));
      next=upgradeItem(before,id);
      assert.equal(next.wallet.gold,before.wallet.gold-cost);
      assert.equal(next.items[0].upgrade,rank);
      for(const [k,v] of Object.entries(p.bonuses))assert.ok(upgradedBonuses(p.bonuses,rank)[k]>v);
    }
    assert.throws(()=>upgradeItem(next,id),/upgrade_unavailable/);
  }
});
