import test from "node:test";import assert from "node:assert/strict";import {resetDemo,huntDemo,equipDemo,demoInventory} from "./demo-hunt.mjs";import {craftItem} from "./crafting.mjs";import {upgradeItem} from "./forge.mjs";import {claimDaily} from "./daily-reward.mjs";import {fightBossDemo} from "./boss-view.mjs";import {buyPotion,usePotion} from "./potions.mjs";
test("integrated economy: daily reward, hunt, craft, equip, forge, potion and boss",()=>{let s=claimDaily(resetDemo(5),0);for(let i=0;i<4;i++)s=huntDemo(s,0,()=>0.99,0).state;assert.equal(s.materials.bone,4);assert.equal(s.wallet.gold,60);s=craftItem(s,"weapon_common");assert.equal(s.materials.bone,0);s=equipDemo(s,s.items[0].id,"equip");assert.equal(demoInventory(s).bonuses.strength,3);s=upgradeItem(s,s.items[0].id);assert.equal(s.wallet.gold,10);assert.equal(demoInventory(s).bonuses.strength,4);const r=fightBossDemo(s,"forest_guardian",0);assert.equal(r.state.hunts,4);assert.equal(r.state.bossAttempts,1);assert.equal(r.state.energy,40);assert.equal(r.state.wallet.gold,10+r.gold);if(r.victory&&r.state.wallet.gold>=100){assert.equal(r.state.materials.essence,1);const b=buyPotion(r.state,"health");assert.equal(b.wallet.gold,r.state.wallet.gold-100);if(b.health<140){const u=usePotion(b,"health",0);assert.ok(u.health>b.health);assert.equal(u.potions.health,0);}}});

test("mandatory potion economy: both types debit gold, restore capped vitals and consume stock",()=>{
  for(const [id,cost,amount] of [["health",100,70],["energy",200,50]]){
    const base=resetDemo(5,0), max=base[id];
    const s={...base,[id]:max-10,wallet:{gold:200,crystals:0}};
    const b=buyPotion(s,id);
    assert.equal(b.wallet.gold,200-cost);
    assert.equal(b.potions[id],1);
    const u=usePotion(b,id,0);
    assert.equal(u[id],max);
    assert.equal(u.potions[id],0);
    assert.equal(u.wallet.gold,200-cost);
    assert.throws(()=>usePotion(u,id,0),/potion_unavailable/);
    assert.throws(()=>usePotion({...b,[id]:max},id,0),/already_full/);
    assert.throws(()=>buyPotion({...s,potions:{[id]:10}},id),/potion_limit/);
    assert.throws(()=>buyPotion({...s,wallet:{gold:cost-1,crystals:0}},id));
    const depleted={...b,[id]:max-amount-1};
    assert.equal(usePotion(depleted,id,0)[id],max-1);
    assert.equal(s.wallet.gold,200);
  }
});
test("daily reward cannot be claimed twice or by rolling time backwards",()=>{
  const day=86400000;
  let s=resetDemo(1,0);
  const initial=s.wallet.gold;
  for(const [i,gold] of [10,15,20,25,30,40,60,10].entries()){
    const before=s.wallet.gold;
    s=claimDaily(s,i*day);
    assert.equal(s.wallet.gold,before+gold);
    assert.throws(()=>claimDaily(s,i*day),/daily_unavailable/);
    if(i>0)assert.throws(()=>claimDaily(s,(i-1)*day),/daily_unavailable/);
  }
  assert.equal(s.wallet.gold,initial+210);
  const afterGap=claimDaily(s,10*day);
  assert.equal(afterGap.dailyLogin.step,1);
  assert.equal(afterGap.wallet.gold,s.wallet.gold+10);
});
