import test from "node:test";
import assert from "node:assert/strict";
import {awayLines,crewLine} from "./army-view.mjs";
const t={d:"д",h:"ч",m:"мин"},w={onMap:"На карте",crew:["Дома","В походе","Ранены","Учатся"],there:"туда",homeward:"домой",arrived:"вернулся",stays:"на месте",boss:"Босс",palace:"Дворец"},min=60000;
const units=(ready,hurt)=>[{id:"scout",ready,hurt},{id:"guard",ready:0,hurt:0}];
test("a raid says whom it went to, how many went and when it comes home",()=>{
 const strike={name:"Сосед",n:16,start:0,there:20*min,leave:21*min,end:41*min},at=now=>awayLines({strike},w,t,now)[0];
 assert.match(at(5*min),/^⚔️ Сосед · 👥 16 · туда 15 мин$/);assert.match(at(20.5*min),/на месте/);assert.match(at(30*min),/домой 11 мин$/);assert.match(at(42*min),/вернулся$/);
 const all=awayLines({strike,march:{...strike,n:3},boss:{...strike,n:4},guard:{name:"Друг",n:2,start:0,there:min},fort:{n:5,start:0,there:min}},w,t,2*min);
 assert.equal(all.length,5);assert.match(all[3],/Друг · 👥 2 · на месте$/);assert.match(all[4],/Дворец · 👥 5 · на месте$/);
 assert.deepEqual(awayLines({},w,t,0),[]);
});
test("home, away, wounded and learning always add up to the occupied places",()=>{
 assert.equal(crewLine({used:26,units:units(0,10)},w),"🏠 Дома: 0 · 🗺 В походе: 16 · 🩹 Ранены: 10");
 assert.equal(crewLine({used:9,units:units(4,0),train:{n:5}},w),"🏠 Дома: 4 · 🗺 В походе: 0 · 🎓 Учатся: 5");
});
