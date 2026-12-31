import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {HALL,TABS,eyesOf,frameOf,hallPower,hallWords,lids} from "./hero-hall.mjs";
import {ITEM_LEVELS} from "./inventory-view.mjs";
import {ITEM_CATALOG} from "../../server/clan-empire/item-catalog.mjs";
const read=name=>readFile(new URL(name,import.meta.url),"utf8");
test("the hall speaks every language of the game",()=>{
 const all=["ru","uk","en","fr","zh","ar"].map(hallWords);
 for(const w of all){assert.equal(w.length,TABS.length+5);assert.ok(w.every(x=>typeof x==="string"&&x));}
 assert.equal(new Set(all.map(w=>w.join())).size,6);
});
test("the power of the hall is the sum the server sent",()=>{
 const stats={health:240,strength:30,defense:20,endurance:10,mitigationPercent:2},bonuses={strength:8,defense:5,endurance:2};
 assert.deepEqual(hallPower({stats,bonuses}),{all:60,gear:15});
 assert.deepEqual(hallPower(null),{all:0,gear:0});
});
test("the wolf blinks for a moment and looks the rest of the time",()=>{
 let shut=0,n=0;for(let t=0;t<113;t+=.01){const v=lids(t);assert.ok(v>=0&&v<=1);n++;if(v>.5)shut++;}
 assert.ok(shut>0&&shut/n<.06);assert.equal(lids(3.033),0,"a still picture has open eyes");
 for(const form of ["black","silver","shadow","marked"]){const e=eyesOf(form);assert.ok(e.length===4&&e.every(v=>v>0&&v<512));}
});
test("the frame keeps the whole wolf on every screen",()=>{
 for(const [w,h] of [[320,480],[390,564],[430,652],[560,520],[844,480]]){
  const f=frameOf(w,h);assert.ok(Object.values(f).flat().every(Number.isFinite),w+"x"+h);
 }
 assert.ok(HALL.wolf.y+HALL.wolf.k*768<=HALL.top+HALL.tall);
});
test("a slot shows the level its item asks for",()=>{
 for(const i of ITEM_CATALOG)assert.equal(ITEM_LEVELS[i.rarity],i.minLevel,i.id);
});
test("the hall waits for the first look at the hero",async()=>{
 const view=await read("./server-game-view.mjs");
 assert.match(view,/import\("\.\/hero-hall\.mjs"\)/);assert.doesNotMatch(view,/from "\.\/hero-hall\.mjs"/);
 assert.match(view,/hall\?\.close\(\)/);
});
