import test from "node:test";
import assert from "node:assert/strict";
import {access,readFile,readdir} from "node:fs/promises";
import {progress,mountMap,movePick} from "./map-view.mjs";
import {createReports,mountWorld,threatText} from "./map-door.mjs";
import {campStage} from "./camp-scene.mjs";
import {lookOf} from "./map-homes.mjs";
import {KINDS,isSpy,SIZE,canLive,PALACE} from "./map-world.mjs";
import {homeBadges} from "./home-scene.mjs";
import {fortAlarm,fortReport,fortTrip,fortWords} from "./fort-view.mjs";
import {FORT_WHY,isForts} from "./fort-world.mjs";
test("the camp and the map never step back with a level",()=>{
 const camp=n=>campStage({founded:true,buildings:[{id:"den",level:n}]});for(let level=2;level<=10;level++){assert.ok(camp(level)>=camp(level-1));assert.ok(lookOf(level)>=lookOf(level-1));}
});
test("a squad walks out, stays for the work and walks home",()=>{
 const m={start:0,there:100,leave:300,end:400};
 assert.deepEqual([-5,0,50,100,299,350,400,999].map(now=>progress(m,now).k),[0,0,.5,1,1,.5,0,0]);
 assert.deepEqual([50,200,350].map(now=>progress(m,now).back),[false,false,true]);
});
test("every place has its picture, and a page without the map markup keeps working",async()=>{
 for(const k of new Set(["places","places-1","places-2","places-3","places-4","peaks","peaks-near","bridges","shore","land-pebbles","boss","palace-keep","palace-cloth","ground","march","clash","dome","blaze"]))await access(new URL("./assets/map/"+k+".webp",import.meta.url));
 assert.equal(mountMap({doc:{getElementById:()=>null},read(){},act(){},open(){}}),null);
});
test("a warning names the raider in every language, and the camp marks it",()=>{
 for(const l of ["ru","uk","en","fr","zh","ar"])assert.match(threatText({name:"Клык",there:720000},0,l),/Клык.*12/);
 const badge=x=>homeBadges({snapshot:{lair:{founded:true,army:{strike:{end:50}}}},steps:[],...x}).map;
 assert.deepEqual([badge({now:10}),badge({now:60}),badge({now:10,raided:true})],["","!","!"]);
});
test("a scouting report is checked before it is shown",()=>{
 const spy={home:5,at:1,level:3,defense:60,wood:10,units:[1,2,3]};assert.equal(isSpy(spy),true);
 for(const bad of [null,{...spy,units:[1,2]},{...spy,home:-1},{...spy,wood:-5}])assert.equal(isSpy(bad),false);
});
test("the lines about the palace exist in every language and follow the squad",()=>{
 const t={d:"d",h:"h",m:"m"},own={f:1,start:0,there:600000},list=[1].map(id=>({id,owner:id===1?{name:"Pack",crest:1,mine:true}:null,truce:0,guards:0,squads:[],coming:id===1?[{name:"Z",there:900000,clan:{name:"Reds",crest:2}},{name:"Q",there:1000,clan:{name:"Pack",crest:1,mine:true}}]:[],log:[]}));
 for(const l of ["ru","uk","en","fr","zh","ar"]){
  assert.deepEqual(Object.keys(fortWords(l)).sort(),Object.keys(fortWords("ru")).sort());assert.deepEqual(Object.keys(fortWords(l).why).sort(),[...FORT_WHY].sort());assert.equal(fortWords(l).names.length,1);
  assert.match(fortAlarm({list},0,l,t),/Reds.*15/);assert.equal(fortAlarm({list},900000,l,t),"");assert.equal(fortAlarm(undefined,0,l,t),"");assert.match(fortReport({why:"driven",wounded:3},l),/3/);
  assert.match(fortTrip(own,null,0,l,t).text,/10/);assert.equal(fortTrip(own,{f:1,phase:"in",at:5},10,l,t).done,false);assert.equal(fortTrip(own,{f:1,phase:"back",at:5,why:"lost"},10,l,t).done,true);
 }
 assert.equal(isForts({list,moving:[],me:null}),true);assert.equal(isForts({list:list.slice(1),moving:[],me:null}),false);assert.equal(isForts({list,moving:[],me:{f:9,phase:"in",at:1}}),false);
});

test("a card never takes the touch that opened it",async()=>{
 const {tapGuard}=await import("./map-view.mjs");
 const on={};let now=1000;const node={addEventListener:(k,f)=>{on[k]=f;}},opened=tapGuard(node,()=>now);
 const click=(detail=1)=>{let stopped=false;on.click({detail,preventDefault(){},stopImmediatePropagation(){stopped=true;}});return !stopped;};
 opened();now+=20;assert.equal(click(),false,"the same touch");
 now+=100;on.pointerdown();assert.equal(click(),false,"a quick second touch");
 now+=400;on.pointerdown();assert.equal(click(),true,"a touch of its own");
 opened();assert.equal(click(),false,"the next card waits again");
 assert.equal(click(0),true,"a keyboard still works");
});
test("the folded messages of the map stay folded on this phone",async()=>{
 const {createMarks,guideWords}=await import("./map-guide.mjs"),kept=new Map(),win={localStorage:{getItem:k=>kept.get(k)??null,setItem:(k,v)=>kept.set(k,v)}};
 assert.equal(createMarks(win).quiet(),false);createMarks(win).hush(true);assert.equal(createMarks(win).quiet(),true);assert.equal(createMarks(win).folded(),false);
 for(const l of ["ru","uk","en","fr","zh","ar"])assert.ok(guideWords(l).hide&&guideWords(l).show);
});
// A function named like an option hides it from the whole body. The card of the own lair once
// broke off at its list of raids this way: no buttons, no guards, and "Action failed" at every refresh.
const hidden=code=>[...code.matchAll(/^(?:export )?(?:async )?function (\w+)\(\{(.*)\}(?:=\{\})?\)\{\r?\n([\s\S]*?)^\}/gm)].flatMap(([,name,options,body])=>[...body.matchAll(/^ (?:async )?function (\w+)\(/gm)].map(m=>m[1]).filter(f=>new RegExp("(?:^|,)"+f+"(?=[,=]|$)").test(options)).map(f=>name+"."+f));
test("no inner function hides an option of its own module",async()=>{
 assert.deepEqual(hidden("export function mount({doc,reports=make(doc.x)}){\n reports.mark();\n function reports(add){}\n}\n"),["mount.reports"]);
 const dir=new URL("./",import.meta.url);
 for(const f of (await readdir(dir)).filter(f=>f.endsWith(".mjs")&&!f.includes(".test.")))assert.deepEqual(hidden(await readFile(new URL(f,dir),"utf8")),[],f);
});

import {worldWolf,wolfName,worldLabel} from "./map-world.mjs";
import {pickPlayers} from "./players-world.mjs";
test("world wolves keep distinct identities and lose the reserved prefix only on screen",()=>{
 const wolf={key:"wolf",name:"NPC Рагнар"},human={key:"player",name:"Рагнар",online:true};
 const page=[wolf,human];
 assert.deepEqual(pickPlayers(page,"server","рагнар"),page);
 assert.deepEqual(pickPlayers(page,"online"),[human]);
 assert.deepEqual(page.map(p=>wolfName(p.name)),["Рагнар","Рагнар"]);
 assert.deepEqual(page.map(p=>worldWolf(p.name)),[true,false]);
 for(const name of ["Ann NPC Raven","NPCat","npc wolf",undefined])assert.equal(wolfName(name),name);
 assert.equal(worldLabel("ru"),"Персонаж мира");
 const languages=["ru","uk","en","fr","ar","zh"];
 assert.equal(new Set(languages.map(worldLabel)).size,6);
 for(const l of languages)assert.equal(threatText({...wolf,there:720000},0,l),threatText({...human,there:720000},0,l));
 assert.equal(wolf.name,"NPC Рагнар");
});

test("ordinary yellow taps offer a move even after the free move is spent",()=>{
 const opts={holder:true,choosing:false,first:false,tied:false};
 let cell=50*SIZE+55;
 while(cell<51*SIZE&&!canLive(cell,true))cell++;
 assert.ok(cell<51*SIZE);
 assert.deepEqual(movePick(cell,[],opts),{cell,free:true});
 assert.deepEqual(movePick(cell,[],{...opts,holder:false}),{war:1});
 assert.deepEqual(movePick(cell,[],{...opts,tied:true}),{choose:true});
 assert.deepEqual(movePick(cell,[cell],opts),{choose:true,close:true});
 assert.deepEqual(movePick(PALACE.cell,[],opts),{war:1});
 assert.match(fortWords("uk").noHome,/жовту зону/);
});
test("all four edges snap to the clan plot, even when tapping the outer cell",async()=>{
 const {sideHomes,blockOf,sideBySide}=await import("./map-world.mjs");
 const opts={holder:false,choosing:true,first:false,tied:false,mates:[621]};
 const slots=sideHomes(621,[621]);
 assert.deepEqual(slots,[221,1021,619,623]);
 for(const h of slots){
  assert.ok(sideBySide(h,621));
  for(const cell of blockOf(h).cells)assert.deepEqual(movePick(cell,[621],opts),{cell:h,free:true});
 }
 assert.equal(sideHomes(621,[621,623])[3],null);
 const palace=73*SIZE+122;
 assert.deepEqual(sideHomes(palace,[palace],true),[palace-400,null,palace-2,palace+2]);
 assert.equal(sideHomes(palace,[palace],true,new Set([palace-1]))[2],null);
 assert.deepEqual(sideHomes(palace,[palace],false),[null,null,null,null]);
});

import {ease,mapDensity,siteCover} from "./map-view.mjs";
import {wideHome} from "./map-homes.mjs";
test("the world canvas keeps phone detail and bounds the pixel count on large monitors",()=>{
 assert.equal(mapDensity(390,650,3,2),2);
 assert.equal(mapDensity(390,650,3,1.5),1.5);
 assert.equal(mapDensity(402,670,3,3),3);assert.equal(mapDensity(440,740,3,3),3);
 assert.equal(mapDensity(1920,1080,1,2),1);
 for(const [w,h] of [[1600,900],[2560,1440],[3840,2160]]){
  const d=mapDensity(w,h,2,2);
  assert.ok(d>0&&Math.trunc(w*d)*Math.trunc(h*d)<=3000000);
 }
});
test("a phone that cannot keep up loses the finest dots first and never falls below what it had",()=>{
 let s={slow:0,plain:0,sharp:3};const seen=[];
 for(let i=0;i<60;i++){const was=s;s=ease(s,30);if(s.sharp!==was.sharp||s.plain!==was.plain)seen.push([s.sharp,s.plain]);}
 assert.deepEqual(seen,[[2.5,0],[2,0]]);
 for(let i=0;i<80;i++){const was=s;s=ease(s,55);if(s.sharp!==was.sharp||s.plain!==was.plain)seen.push([s.sharp,s.plain]);}
 assert.deepEqual(seen.slice(2,5),[[2,1],[2,2],[1.5,2]]);
 s={slow:0,plain:0,sharp:3};for(let i=0;i<500;i++)s=ease(s,17);assert.deepEqual(s,{slow:0,plain:0,sharp:3});
 assert.equal(ease({slow:5,plain:0,sharp:2.2},30).sharp,2);
});
test("site buckets preserve exact clearing edges across grid lines",()=>{
 const crowd=[{x:255,y:258},{x:1024,y:975,home:0,level:5}],cover=siteCover(crowd);
 for(const p of crowd)for(const tree of [true,false]){
  const home=p.home!==undefined,r=home?wideHome(p.level)*.5+(tree?56:64):tree?128:100;
  const top=home?150:70,bottom=home?(tree?178:205):(tree?168:110);
  for(const dx of [-r-1,-r+1,0,r-1,r+1])for(const dy of [-top,-top+1,0,bottom-1,bottom]){
   assert.equal(cover({k:tree?"fir":"rock",x:p.x+dx,y:p.y+dy}),Math.abs(dx)<r&&dy>-top&&dy<bottom);
  }
 }
});
