import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {createLairService} from "./lair/service.mjs";
import {newLair,cleanLair,lairView} from "./lair/rules.mjs";
import {openChest,weekGift} from "./lair/gifts.mjs";
import {GOODS,SPEED} from "./prices.mjs";
import {DEFAULT_RULES} from "./rules.mjs";
import {validateLair} from "../../release/clan-empire-preview/lair-view.mjs";
import {CHEST,WEEK,isGift} from "../../release/clan-empire-preview/dust-world.mjs";
const DAY=86400000,T=20000*DAY,H=3600000;
function world(login={}){
 const w={now:T+H,gold:0,stock:{},lair:newLair(T),roll:0};
 const tx={lockCharacter:async()=>({state:{totalXp:10500,health:9,healthAt:T,energy:9,energyAt:T},rules:DEFAULT_RULES}),serverTime:async()=>w.now,readLair:async()=>structuredClone(w.lair),saveLair:async v=>{w.lair=JSON.parse(JSON.stringify(v));},
  readLogin:async day=>login[day]??0,creditGold:async(_,n)=>{w.gold+=n;},gainMaterial:async(id,n)=>{w.stock[id]=(w.stock[id]??0)+n;}};
 const act=createLairService({random:()=>w.roll,verifySession:async()=>({provider:"telegram",subject:"7"}),store:{transaction:(_,fn)=>fn(tx)}});
 w.act=(command,id=randomUUID())=>act({proof:"p",command,requestId:id});w.view=()=>validateLair(lairView(w.lair,w.now,15)).gifts;return w;
}
test("a chest opens every four hours, four a day, never two for one press",async()=>{
 const w=world();assert.deepEqual(w.view(),{at:0,next:0,n:0,week:false});
 const id=randomUUID(),r=await w.act("chest:0",id);assert.deepEqual(await w.act("chest:0",id),r);assert.equal(r.gifts.length,1);assert.ok(r.gifts.every(isGift));
 await assert.rejects(w.act("chest:0"),/lair_unavailable/);await assert.rejects(w.act("chest:"+w.now),/lair_unavailable/);
 for(let n=2;n<=4;n++){const at=w.now;w.now+=CHEST.ms;const got=await w.act("chest:"+at);assert.equal(got.gifts.length,n===4?2:1);assert.equal(w.view().n,n);}
 // The fifth waits for the new day even when four hours have passed.
 const at=w.now;w.now+=CHEST.ms;assert.equal(w.view().next,T+DAY);await assert.rejects(w.act("chest:"+at),/lair_unavailable/);
 w.now=T+DAY;assert.equal(w.view().n,0);await w.act("chest:"+at);assert.equal(w.view().n,1);
 for(const bad of ["chest","chest:-1","chest:01","week:x"])await assert.rejects(w.act(bad),/invalid_request/,bad);
 w.lair.gifts.n=-1;assert.throws(()=>cleanLair(w.lair),/invalid_lair_state/);
});
test("the gift of the day follows the check-in the server has seen",async()=>{
 const w=world({"2024-10-04":7}),day=T/DAY;assert.equal(new Date(T).toISOString().slice(0,10),"2024-10-04");
 await assert.rejects(w.act("week:"+(day-1)),/lair_unavailable/);const r=await w.act("week:"+day);assert.deepEqual(r.gifts[0].dust,{h:8});assert.equal(w.lair.dust.h,8);assert.equal(w.stock.essence,1);assert.ok(w.gold>0&&w.gold%7===0);
 await assert.rejects(w.act("week:"+day),/lair_unavailable/);assert.equal(w.view().week,true);w.now+=DAY;await assert.rejects(w.act("week:"+(day+1)),/lair_unavailable/,"no check-in yet");
 assert.equal(WEEK.length,7);assert.ok(WEEK.every(isGift));assert.equal(weekGift(w.lair,day+1,0,15,w.now),null);
});
test("a day of chests is worth a few crystals, not a purchase",()=>{
 const worth=g=>(g.gold??0)/100+(g.wood??0)/100+Object.entries(g.materials??{}).reduce((n,[id,k])=>n+k*GOODS[id][1]/GOODS[id][0],0)+Object.entries(g.dust??{}).reduce((n,[k,x])=>n+x*SPEED[k==="q"?"dustquarter":"dust"+k][1]/SPEED[k==="q"?"dustquarter":"dust"+k][0],0)+(g.haste?SPEED[g.haste][1]:0);
 let sum=0,N=4000,seed=7;const random=()=>(seed=seed*48271%2147483647)/2147483647;
 for(let i=0;i<N;i++){let s={...newLair(T),levels:{...newLair(T).levels,den:5}};for(let k=0;k<4;k++){const o=openChest(s,s.gifts?.at??0,T+k*CHEST.ms,random);s=o.state;sum+=o.gifts.reduce((n,g)=>n+worth(g),0);}}
 assert.ok(sum/N>5&&sum/N<15,String(sum/N));
});
