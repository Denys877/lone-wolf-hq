import test from "node:test";
import assert from "node:assert/strict";
import {ITEM_CATALOG} from "./item-catalog.mjs";
import {forgeBonuses} from "./forge.mjs";
import {createForgeWork,forgeOrder,makeOrder} from "./forge-work.mjs";
import {armyGear,armyShare,breakOf,recipeOf,stepOf,stepState,topOf} from "../../release/clan-empire-preview/forge-world.mjs";
const id=n=>"0000000"+n+"-1111-4111-8111-111111111111",thing=(n,templateId,upgrade=0,more={})=>({id:id(n),templateId,upgrade,equipped:false,until:0,...more});
test("the table of long upgrades is the approved one",()=>{
 for(const [rarity,top,gold,ore,essence,hours,at] of [["common",5,0,0,0,0,8],["uncommon",5,0,0,0,0,13],["rare",10,600,45,0,7.5,33],["epic",15,4500,220,15,55,72],["legendary",15,18000,275,30,55,144]]){
  const one="weapon_"+rarity,sum={gold:0,ore:0,essence:0,ms:0};assert.equal(topOf(one),top);
  for(let r=5;r<top;r++){const s=stepOf(one,r);sum.gold+=s.gold;sum.ore+=s.materials.ore??0;sum.essence+=s.materials.essence??0;sum.ms+=s.ms;}
  assert.deepEqual([sum.gold,sum.ore,sum.essence,sum.ms/3600000],[gold,ore,essence,hours],rarity);
  assert.equal(forgeBonuses(one,top).strength,at);assert.throws(()=>stepOf(one,top),/upgrade_unavailable/);
 }
 for(const t of ITEM_CATALOG)for(let r=1;r<=topOf(t.id);r++){const [a]=Object.values(forgeBonuses(t.id,r-1)),[b]=Object.values(forgeBonuses(t.id,r));assert.ok(b>=a);}
 for(const bad of ["","weapon","weapon_mythic","fake_common","weapon_common_x","__proto___common"])assert.throws(()=>stepOf(bad,0),/upgrade_unavailable/);
});
test("breaking never gives more than half of what was spent, and shards by rarity",()=>{
 for(const t of ITEM_CATALOG)for(let r=0;r<=topOf(t.id);r++){
  const spent={...recipeOf(t.id)};for(let n=0;n<r;n++)for(const [k,v] of Object.entries(stepOf(t.id,n).materials))spent[k]=(spent[k]??0)+v;
  const {shard,...back}=breakOf(t.id,r);assert.ok(shard>0);for(const [k,n] of Object.entries(back))assert.ok(n*2<=spent[k]);
 }
 assert.deepEqual(["common","uncommon","rare","epic","legendary"].map(r=>breakOf("ring_"+r).shard),[1,2,5,12,30]);
});
test("the squad feels the gear in full up to the limit of today, then less, and never above the cap",()=>{
 assert.deepEqual([0,120,360,363,432,600,9000].map(armyShare),[0,120,360,361,384,440,440]);
 assert.deepEqual(armyGear({strength:432,defense:10,endurance:0}),{strength:384,defense:10,endurance:0});
});
test("an order changes one step, one anvil, and never a worn, locked or busy thing",()=>{
 const now=1000,list=[thing(1,"weapon_epic",4),thing(2,"helmet_epic",5),thing(3,"ring_epic",5,{until:900}),thing(4,"boots_rare",3,{equipped:true})],run=(n,a,o={})=>forgeOrder(list,id(n),a,{now,...o}),no=(...a)=>assert.throws(()=>run(...a),/upgrade_unavailable/);
 assert.deepEqual(run(1,"upgrade:4"),{was:4,rank:5,until:0,gone:false,gold:11250,materials:{}});
 no(1,"upgrade:3");no(2,"upgrade:5");no(3,"upgrade:5");no(3,"break:5");no(4,"break:3");no(1,"collect");no(9,"collect");no(2,"break:5",{locks:[id(2).slice(0,8)]});
 assert.equal(run(3,"collect").rank,6);assert.throws(()=>forgeOrder(list,id(3),"collect",{now:899}),/upgrade_unavailable/);
 assert.equal(run(4,"upgrade:3").rank,4,"a worn thing is upgraded too");
 assert.deepEqual(forgeOrder([list[1]],id(2),"upgrade:5",{now}),{was:5,rank:5,until:now+3600000,gone:false,gold:450,materials:{ore:-4}});
 assert.equal(run(2,"break:5").gone,true);
});
test("a repeated request returns its first receipt and another thing under it is refused",async()=>{
 const request="12345678-1234-4123-8123-123456789abc",saved=[];let receipt=null;
 const work=createForgeWork({verifySession:async()=>({provider:"telegram",subject:"1"}),driver:{transaction:f=>f(async(sql,p)=>{
  if(sql.includes("for update of c"))return [{account_id:"a",lair_state:null,now_ms:"5"}];
  if(sql.includes("forge_receipts"))return receipt?[receipt]:[];
  if(sql.includes("forge_until"))return [{id:id(1),template_id:"weapon_common",equipped:false,upgrade_rank:0,forge_until:null}];
  saved.push(p);receipt={item_id:p[2],result:p[4]};return [{gold:"0"}];
 })}});
 const first=await work({proof:"x",action:"upgrade:0",itemId:id(1),requestId:request});
 assert.deepEqual(await work({proof:"x",action:"upgrade:0",itemId:id(1),requestId:request}),first);assert.equal(saved.length,1);
 await assert.rejects(work({proof:"x",action:"break:0",itemId:id(1),requestId:request}),/request_conflict/);
 for(const action of ["upgrade","upgrade:16","collect:1","sell:0",7])await assert.rejects(work({proof:"x",action,itemId:id(1),requestId:request}),/invalid_request/);
});
test("the screen knows what is missing before the tap",()=>{
 const look=(more={})=>({wallet:{gold:450},materials:{ore:4},forge:{},...more}),item={id:id(1),templateId:"weapon_epic",upgrade:5};
 assert.equal(stepState(look(),item).ready,true);assert.equal(stepState(look({materials:{ore:3}}),item).ready,false);assert.equal(stepState(look({forge:{item:id(2),until:5}}),item).taken,true);
 assert.equal(stepState(look({forge:{item:id(1),until:5}}),item).own,true);assert.equal(stepState(look(),{...item,upgrade:15}).top,true);
});
test("a piece of a set needs its level, a free anvil and room; a mythic one the right base",()=>{
 const none="00000000-0000-0000-0000-000000000000",run=(items,itemId,kind,o={})=>makeOrder(items,itemId,kind,{now:1000,level:100,...o}),no=(...a)=>assert.throws(()=>run(...a),/upgrade_unavailable/);
 assert.deepEqual(run([],none,"ring_moon",{level:25}),{rank:0,until:3601000,materials:{bone:-12,fang:-12,ore:-12}});
 no([],none,"ring_moon",{level:24});no([],none,"ring_rare");no([],none,"ring_emperor");no([],id(1),"ring_moon");no([thing(1,"ring_rare",5,{until:9})],none,"ring_moon");
 const full=Array.from({length:20},(_,i)=>({...thing(1,"ring_common"),id:String(i)}));no(full,none,"ring_moon");
 const base=thing(2,"ring_fenrir",12);assert.deepEqual(run([...full.slice(1),base],id(2),"ring_emperor"),{rank:12,until:1000+86400000,materials:{essence:-20,trophy:-10,shard:-60}});
 no([base],id(2),"ring_emperor",{locks:[id(2).slice(0,8)]});no([base],id(2),"boots_emperor");no([{...base,equipped:true}],id(2),"ring_emperor");
 // A made piece is taken as it is, an upgraded one with its new number.
 assert.equal(forgeOrder([{...base,until:900,make:true}],id(2),"collect",{now:1000}).rank,12);
});
