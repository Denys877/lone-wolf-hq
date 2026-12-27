import test from "node:test";
import assert from "node:assert/strict";
import {access} from "node:fs/promises";
import {HEARTH,isDay,fireState,nextChange,hearthWords,mountHearth} from "./camp-hearth.mjs";
import {SCENE} from "./camp-scene.mjs";
const at=(h,m=0,d=10)=>new Date(2027,0,d,h,m).getTime(),MIN=60000;
test("day and night follow the clock of the phone, and night comes before a lit fire",()=>{
 assert.deepEqual([0,6,7,12,19,20,23].map(h=>isDay(at(h))),[false,false,true,true,true,false,false]);
 const noon=at(12);
 assert.equal(fireState(noon,0),"coals");assert.equal(fireState(noon,NaN),"coals");
 assert.equal(fireState(noon,noon+MIN),"lit");assert.equal(fireState(noon,noon),"coals");
 assert.equal(fireState(noon,noon+HEARTH.burn+1),"coals","a far-off note is not believed");
 assert.equal(fireState(at(22),at(22)+MIN),"night");
 assert.equal(nextChange(noon,0),at(20));assert.equal(nextChange(noon,noon+MIN),noon+MIN);
 assert.equal(nextChange(at(19,58),at(20,2)),at(20));assert.equal(nextChange(at(22),0),at(7,0,11));assert.equal(nextChange(at(3),0),at(7));
});
test("every language has every line, and every stage its cold ground",async()=>{
 for(const l of ["uk","en"])assert.deepEqual(Object.keys(hearthWords(l)),Object.keys(hearthWords("ru")));
 for(const n of [0,1,2,3])await access(new URL("./assets/scenes/ember-"+n+".webp",import.meta.url));
 for(const box of [HEARTH.box,HEARTH.coals])assert.ok(box.every(n=>n%16===0)&&box[2]<=SCENE.width&&box[3]<=SCENE.height);
});
function world(time,{note=null,calm=true}={}){
 const node=tag=>{const cls=new Set();return {tag,children:[],hidden:false,style:{setProperty(k,v){this[k]=v;}},classList:{toggle:(n,v)=>v?cls.add(n):cls.delete(n),contains:n=>cls.has(n)},append(...n){this.children.push(...n);},replaceChildren(...n){this.children=n;},setAttribute(){}};};
 const w={now:time,notes:new Map(note===null?[]:[["clan-empire-fire",String(note)]]),images:[],warm:[],frames:[]};
 const doc={hidden:false,addEventListener(){},removeEventListener(){},createElement:tag=>{const n=node(tag);if(tag==="img")w.images.push(n);return n;},
  defaultView:{matchMedia:()=>({matches:calm}),localStorage:{getItem:k=>w.notes.get(k)??null,setItem:(k,v)=>w.notes.set(k,v)},requestAnimationFrame:f=>w.frames.push(f),cancelAnimationFrame(){w.frames.length=0;}}};
 Object.assign(w,{track:node("div"),cold:node("div"),card:node("section")});
 w.hearth=mountHearth({doc,track:w.track,cold:w.cold,card:w.card,flame:{warm:v=>w.warm.push(v)},clock:()=>w.now});
 w.button=()=>w.card.children.find(n=>n.className==="clan-main");
 return w;
}
test("the fire waits for the picture, is lit for free and burns down again",()=>{
 const w=world(at(12));w.hearth.show(0,"ru");
 assert.equal(w.warm.at(-1),1,"painted fire until the cold ground is here");
 w.images[0].onload();assert.equal(w.warm.at(-1),0);assert.ok(w.track.classList.contains("camp-cold"));
 w.hearth.open();const b=w.button();w.hearth.show(0,"ru");assert.equal(w.button(),b,"a redraw never takes the button from under a finger");
 b.onclick();assert.equal(w.warm.at(-1),1);assert.equal(w.card.hidden,true);assert.equal(w.notes.get("clan-empire-fire"),String(w.now+HEARTH.burn));
 w.hearth.open();assert.equal(w.button(),undefined);
 w.now+=HEARTH.burn;w.hearth.show(0,"ru");assert.equal(w.warm.at(-1),0);assert.ok(w.button(),"it can be lit again");
 w.hearth.hide();
});
test("the look turns smoothly, and night needs no button",()=>{
 const w=world(at(12),{calm:false,note:at(12)+MIN});w.hearth.show(1,"en");w.images[0].onload();assert.equal(w.warm.at(-1),1);
 w.now+=2*MIN;w.hearth.show(1,"en");
 for(let ms=1;w.frames.length&&ms<9000;ms+=50)for(const f of w.frames.splice(0))f(ms);
 const seen=w.warm;assert.equal(seen.at(-1),0);assert.ok(seen.filter(v=>v>0&&v<1).length>40);
 w.hearth.hide();
 const n=world(at(23));n.hearth.show(0,"uk");n.images[0].onload();assert.equal(n.warm.at(-1),1);n.hearth.open();assert.equal(n.button(),undefined);n.hearth.hide();
});
