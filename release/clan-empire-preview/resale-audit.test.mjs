import test from "node:test";
import assert from "node:assert/strict";
import {catalog} from "./preview-catalog.mjs";
import {resetDemo,buyDemo,equipDemo} from "./demo-hunt.mjs";
import {salePrice,sellDemo} from "./demo-sale.mjs";
import {upgradeItem} from "./forge.mjs";
import {RECIPES,craftItem} from "./crafting.mjs";

test("all equipment buy-upgrade-sell cycles lose gold and reject replay",()=>{
  for(const p of catalog){
    const base={...resetDemo(100,0),wallet:{gold:p.gold*10,crystals:7}};
    let s=buyDemo(base,p.templateId);
    const id=s.items[0].id;
    assert.equal(salePrice(p.templateId),Math.floor(p.gold/4));
    for(let rank=0;rank<=5;rank++){
      const sold=sellDemo(s,id);
      assert.equal(sold.wallet.gold,s.wallet.gold+salePrice(p.templateId));
      assert.ok(sold.wallet.gold<base.wallet.gold);
      assert.equal(sold.wallet.crystals,7);
      assert.equal(sold.items.length,0);
      assert.throws(()=>sellDemo(sold,id),/sale_unavailable/);
      assert.throws(()=>sellDemo(equipDemo(s,id,"equip"),id),/sale_unavailable/);
      if(rank<5)s=upgradeItem(s,id);
    }
  }
});
test("crafted equipment can be sold once but cannot regenerate its materials",()=>{
  for(const r of RECIPES){
    const base={...resetDemo(100,0),materials:{...r.cost}};
    const crafted=craftItem(base,r.id);
    const sold=sellDemo(crafted,crafted.items[0].id);
    assert.equal(sold.wallet.gold,base.wallet.gold+salePrice(r.id));
    assert.deepEqual(sold.materials,crafted.materials);
    assert.throws(()=>craftItem(sold,r.id),/craft_unavailable/);
    assert.throws(()=>sellDemo(sold,crafted.items[0].id),/sale_unavailable/);
  }
});
