import test from "node:test";
import assert from "node:assert/strict";
import {access,readFile} from "node:fs/promises";
import {PITS,RAISE,pitView,pitChoice,isPitView,isPitResult} from "./camp-pits.mjs";
import {pitWords} from "./pit-shop.mjs";
import {FIRE} from "./camp-fire.mjs";
import {SCENE,GLOWS} from "./camp-scene.mjs";
test("three pits: the common one is free, a bought one is paid once and placed for free",()=>{
 assert.deepEqual(Object.entries(PITS).map(([id,p])=>[id,p.crystals]),[["common",0],["elders",3],["moon",5]]);
 assert.deepEqual(pitView(undefined),{own:["common"],on:"common"});
 const bought=pitChoice(null,"bmoon");
 assert.deepEqual(bought,{gift:{},cost:{crystals:5},result:{pit:"bought",id:"moon"},saved:{own:["moon"],on:"common"}});
 const set=pitChoice(bought.saved,"smoon");assert.equal(set.cost,undefined);assert.deepEqual(set.saved,{own:["moon"],on:"moon"});
 const second=pitChoice(set.saved,"belders");assert.deepEqual(second.saved,{own:["moon","elders"],on:"moon"});assert.deepEqual(second.cost,{crystals:3});
 assert.deepEqual(pitChoice(second.saved,"scommon").saved,{own:["elders","moon"],on:"common"});
 for(const [saved,arg] of [[bought.saved,"bmoon"],[null,"smoon"],[null,"bcommon"],[null,"scommon"],[null,"bgold"],[null,"xmoon"],[null,"b__proto__"],[null,"bconstructor"],[null,""]])assert.equal(pitChoice(saved,arg),null,arg);
 for(const x of [bought,set,second]){assert.ok(isPitResult(x.result));assert.ok(isPitView(pitView(x.saved)));assert.deepEqual(x.gift,{});}
});
test("a damaged note never gives a pit away",()=>{
 assert.deepEqual(pitView({own:["gold","moon","moon"],on:"elders"}),{own:["common","moon"],on:"common"});
 for(const v of [null,{},{own:["moon"],on:"moon"},{own:["common"],on:"moon"},{own:["common","common"],on:"common"},{own:["common","gold"],on:"common"}])assert.ok(!isPitView(v));
});
test("every bought pit stands where the painted one stands and has its pictures and names",async()=>{
 const [l,,r]=FIRE.box,feet=1108;
 for(const [id,{art}] of Object.entries(PITS)){
  await access(new URL("./assets/scenes/pit/"+id+"-shop.webp",import.meta.url));
  for(const w of ["ru","uk","en","fr","zh","ar"].map(pitWords))assert.ok(w.names[id]&&w.texts[id]);
  if(!art)continue;
  for(const name of [id,id+"-lit"])await access(new URL("./assets/scenes/pit/"+name+".webp",import.meta.url));
  await access(new URL("./assets/scenes/glow/pit-"+id+".webp",import.meta.url));
  assert.ok(art.every(n=>n%4===0)&&art[2]<SCENE.width);assert.equal((art[0]+art[2])/2,550);assert.equal(art[3]-20,feet);
  assert.ok(art[0]<l&&art[2]>r&&art[1]>FIRE.box[1]-RAISE);
 }
 assert.ok(GLOWS.fire);
});
test("the pit is only a look",async()=>{
 const server=new URL("../../server/clan-empire/",import.meta.url);
 for(const f of ["wilds/engine.mjs","lair/service.mjs","lair/rules.mjs","combat.mjs"])assert.ok(!/camp-pits|\.pit\b/.test(await readFile(new URL(f,server),"utf8").catch(e=>{if(f==="combat.mjs")return "";throw e;})),f);
});
