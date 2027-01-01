import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {MARKET,TRADE_IDS,WORTH,cartOf,isMarketPage,netOf,parseMarket,priceRange,roadMs} from "./market-world.mjs";
import {marketError,marketMessage} from "./market-view.mjs";
import {GOODS} from "../../server/clan-empire/prices.mjs";
import {COSTS,cleanLair,lairView,newLair} from "../../server/clan-empire/lair/rules.mjs";
import {validateLair} from "./lair-view.mjs";
test("prices of the market follow the shop: a crystal is a hundred gold",()=>{
 for(const id of TRADE_IDS){const [n,crystals]=GOODS[id];assert.equal(WORTH[id],crystals*100/n,id);}
 assert.deepEqual(priceRange("ore",1),[25,75]);assert.deepEqual(priceRange("wood",10),[3,7]);assert.equal(netOf(500),450);assert.equal(netOf(1),0);
 for(const id of TRADE_IDS)for(let l=1;l<=5;l++){const n=cartOf(l,id),[low,high]=priceRange(id,n);assert.ok(low<high&&high<WORTH[id]*n&&high<1e6&&n<1e4);}
 assert.equal(MARKET.lots.length,COSTS.market.length);assert.equal(MARKET.cart.length,COSTS.market.length);
});
test("new purchases arrive instantly even across the map",()=>{
 assert.equal(roadMs(5,5),0);assert.equal(roadMs(0,3),0);assert.equal(roadMs(0,39999),0);
});
test("only whole and fair orders are understood",()=>{
 assert.deepEqual(parseMarket("market-sell:ore.10:500"),{action:"sell",item:"ore",n:10,price:500});assert.deepEqual(parseMarket("market-buy:7:500"),{action:"buy",lot:7,price:500});assert.deepEqual(parseMarket("market-take:7"),{action:"take",lot:7});
 for(const c of ["market-sell:ore.10:751","market-sell:ore.10:249","market-sell:ore.10","market-sell:essence.1:50","market-sell:trophy.1:50","market-sell:toString.1:5","market-sell:ore.010:500","market-sell:ore.-1:5","market-buy:7","market-buy:0:5","market-take:7:5","market-take:","market-give:1","market-sell:ore.1.5:50",""])assert.equal(parseMarket(c),null,c);
});
test("the answer of the market is checked before it is drawn",()=>{
 const p={now:1,posts:0,buys:0,lots:[{id:1,item:"ore",n:1,price:50,home:5,until:9,name:"A"}],mine:[{id:2,item:"wood",n:10,price:5,net:4,until:9,sold:false}],coming:[{id:3,item:"hide",n:1,price:20,start:1,arrives:9,name:"B"}]};
 assert.ok(isMarketPage(p));for(const bad of [null,{...p,lots:null},{...p,buys:-1},{...p,lots:[{...p.lots[0],item:"essence"}]},{...p,mine:[{...p.mine[0],sold:1}]},{...p,coming:[{...p.coming[0],n:0}]}])assert.ok(!isMarketPage(bad));
});
test("the market stands beside the other buildings only when the database knows it",()=>{
 const s=newLair(1),view=raw=>lairView(raw,2,1,{strength:0,defense:0,endurance:0});
 assert.equal(view(s).market,undefined);assert.equal(cleanLair(s).levels.market,0);
 const v=validateLair(structuredClone(view({...s,levels:{...s.levels,market:2},marketDue:3})));assert.deepEqual([v.market.level,v.market.effect,v.market.next.effect,v.market.due],[2,2,3,3]);
 assert.throws(()=>cleanLair({...s,marketDue:-1}));assert.throws(()=>cleanLair({...s,levels:{...s.levels,market:6}}));
});
test("every refusal of the market is explained and releases the order",async()=>{
 const controller=await readFile(new URL("./v04-controller.mjs",import.meta.url),"utf8"),api=await readFile(new URL("../../server/clan-empire/character-api.mjs",import.meta.url),"utf8"),known=/lair:\[([^\]]+)\]/.exec(controller)[1];
 for(const why of ["lot_gone","trade_limit","insufficient_gold","insufficient_materials","lair_unavailable"]){assert.ok(known.includes(`"${why}"`)&&api.includes(`"${why}"`),why);for(const l of ["ru","uk","en","fr","zh","ar"])assert.ok(marketError(why,l).length>(l==="zh"?4:10));}
 const t={wood:"W"};for(const l of ["ru","uk","en","fr","zh","ar"])for(const r of [{trade:"sell",item:"wood",n:10},{trade:"buy",item:"ore",n:1,arrives:1},{trade:"goods",item:"claw",n:1},{trade:"gold",gold:5}])assert.doesNotMatch(marketMessage(r,l,t),/undefined|^$/);
 assert.equal(marketMessage({trade:"buy",item:"wood",n:10,arrives:1},"ru",t),"⚖️ Куплено и получено: W ×10");
 assert.equal(marketMessage(null,"ru",t),"");
});
