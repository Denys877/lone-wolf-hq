import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const kept=new Map();let broken=false;
Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{getItem:k=>{if(broken)throw Error("private");return kept.get(k)??null;},setItem:(k,v)=>{if(broken)throw Error("private");kept.set(k,v);}}});
let n=0;const fresh=()=>import("./camp-time.mjs?"+ ++n);
test("the day is on until the player chooses, and the choice outlives the visit",async()=>{
 const a=await fresh(),told=[];assert.equal(a.campTime(),"day");
 const off=a.onCampTime(v=>told.push(v));
 a.setCampTime("night");assert.equal(a.campTime(),"night");a.setCampTime("night");a.setCampTime("noon");a.setCampTime(null);assert.deepEqual(told,["night"]);
 assert.equal((await fresh()).campTime(),"night");
 off();a.setCampTime("day");assert.deepEqual(told,["night"]);assert.equal((await fresh()).campTime(),"day");
 // A strange word in the storage and a private window: the day, and the keys still work.
 kept.set("clan-empire.camp-time","<b>");assert.equal((await fresh()).campTime(),"day");
 broken=true;const b=await fresh();assert.equal(b.campTime(),"day");b.setCampTime("night");assert.equal(b.campTime(),"night");broken=false;
});
test("two keys in the settings say which one is on, in every language",async()=>{
 const m=await fresh(),made=[],heard=[],lang={value:"ru",addEventListener:(what,run)=>heard.push(run),after:n=>made.push(n)};
 const doc={getElementById:id=>id==="lang"?lang:null,createElement:tag=>({tag,dataset:{},kids:[],attr:{},setAttribute(k,v){this.attr[k]=v;},append(...k){this.kids.push(...k);}})};
 kept.clear();const row=m.mountCampTime({doc}),[name,day,night]=row.kids;assert.deepEqual(made,[row]);
 const on=()=>[day,night].map(b=>b.attr["aria-pressed"]);assert.deepEqual(on(),["true","false"]);
 night.onclick();assert.deepEqual(on(),["false","true"]);assert.equal(m.campTime(),"night");day.onclick();assert.deepEqual(on(),["true","false"]);
 assert.deepEqual(Object.keys(m.words).sort(),["ar","en","fr","ru","uk","zh"]);
 const seen=new Set();for(const l of Object.keys(m.words)){lang.value=l;heard[0]();assert.equal(name.textContent,m.words[l][0]);assert.ok(day.textContent.endsWith(m.words[l][1])&&night.textContent.endsWith(m.words[l][2]));assert.equal(row.attr["aria-label"],name.textContent);seen.add(night.textContent);}
 assert.equal(seen.size,6);
 // The help names the setting in the words of the setting.
 const guide=await readFile(new URL("./guide-view.mjs",import.meta.url),"utf8");for(const [title] of Object.values(m.words))assert.ok(guide.includes(title),title);
 assert.equal(m.mountCampTime({doc:{getElementById:()=>null}}),null);
});
test("the camp, a visited camp and the yard listen to the choice; the rules of the game never do",async()=>{
 const text=f=>readFile(new URL(f,import.meta.url),"utf8"),[camp,yard,game]=await Promise.all(["camp-scene.mjs","camp-yard.mjs","server-game-view.mjs"].map(text));
 assert.match(camp,/onCampTime\(turnTime\)/);assert.match(yard,/if\(fresh\)eye\.look\(true\)/);assert.match(game,/onCampTime\(\(\)=>\{if\(!closed&&snapshot\)draw\(\);\}\)/);
 // Each light has a flame of its own, and only one canvas of them lies in the camp.
 for(const code of [camp,yard]){assert.match(code,/(?:flame|canvas)\?\.remove\(\)/);assert.equal(code.split("burn();").length,3);}
 assert.doesNotMatch(await text("./camp-time.mjs"),/Date|getHours|fetch|setInterval/);
});
