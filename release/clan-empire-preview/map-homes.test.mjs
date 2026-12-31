import test from "node:test";import assert from "node:assert/strict";import {readFile} from "node:fs/promises";
import {CELLS,MARKS,createHomes,lookOf,spotOf,tallHome,unitOf,wideHome} from "./map-homes.mjs";
import {drawAlarm,drawDome,drawSiege,runeAt} from "./map-battle.mjs";
import {looks} from "./map-view.mjs";
import {createMarks,guideCard,guideWords} from "./map-guide.mjs";
import {altOf,wideOf} from "./map-places.mjs";
import {CELL,size} from "./map-ground.mjs";
import {KINDS,PALACE} from "./map-world.mjs";
const levels=[1,2,3,4,5,6,7,8,9,10];
test("ten levels of a lair have six looks, each with its picture and its places for cloth, light and gate",()=>{
 assert.deepEqual(levels.map(lookOf),[1,2,2,3,3,4,4,5,5,6]);
 for(const n of [1,2,3,4,5,6]){assert.equal(CELLS[0][n].length,6);assert.ok(CELLS[n].base&&CELLS[n].glow,"look "+n);assert.ok(MARKS[n].flag.length,"flag "+n);}
 for(const l of ["ru","uk","en","fr","zh","ar"])assert.equal(new Set(looks(l)).size,6);
});
test("a lair grows with every level, keeps to its own land and stays smaller than the palace",()=>{
 const big=levels.map(l=>wideHome(l)*tallHome(l));for(let i=1;i<10;i++)assert.ok(big[i]>big[i-1],"level "+(i+1)+": "+big);
 for(const l of levels){assert.ok(wideHome(l)<=2*CELL*1.12,"level "+l+": "+wideHome(l));assert.ok(wideHome(l)<size.boss&&wideHome(l)*2.5<PALACE.wide*CELL);const [x,y]=spotOf(l,MARKS[lookOf(l)].gate?.[0]??[0,0]);assert.ok(Math.abs(x)<CELL&&y<CELL-34);assert.ok(unitOf(l)>90);}
});
// A canvas that only counts.
const paper=calls=>new Proxy({},{get:(o,k)=>k in o?o[k]:k==="createRadialGradient"||k==="createLinearGradient"?()=>({addColorStop(){}}):(...a)=>{calls.push([k,...a]);for(const v of a)if(typeof v==="number")assert.ok(Number.isFinite(v),String(k));},set:(o,k,v)=>{o[k]=v;return true;}});
test("only the pictures of the looks on the screen are fetched, the clan dyes the cloth, and a burning lair is dark",()=>{
 const asked=[],calls=[],doc={createElement:()=>({getContext:()=>paper([])})},load=(name,done)=>{asked.push(name);done({naturalWidth:10,naturalHeight:10,name});};
 const homes=createHomes({doc,load}),c=paper(calls),p={home:7,x:100,y:100,level:10,clan:{crest:2}},o={stamp:5000,live:true,few:false};
 homes.draw(c,p,{...o,sharp:.4});assert.deepEqual(asked,["homes"]);
 homes.draw(c,p,{...o,sharp:2});assert.deepEqual(asked,["homes","homes-6"]);homes.draw(c,{...p,level:1,clan:undefined},{...o,sharp:2});assert.deepEqual(asked,["homes","homes-6","homes-1"]);
 const count=x=>{calls.length=0;homes.draw(c,p,{...o,sharp:2,...x});return calls.length;};
 assert.ok(count({few:true})<count({}),"a weak phone draws less");assert.ok(count({burn:1})<count({}),"no lights and no hearth smoke in a burnt lair");
});
test("the shield, the alarm and the siege are drawn for every look; the runes go slowly around",()=>{
 const pic={naturalWidth:1408,naturalHeight:320,width:1408,height:320};
 for(const l of levels)for(const still of [true,false]){const calls=[],c=paper(calls),p={x:0,y:0,level:l};drawAlarm(c,pic,p,900,still);drawSiege(c,pic,p,900,still);assert.ok(calls.length>4);calls.length=0;drawDome(c,pic,p,0,9999,still?0:900,!still,true);assert.ok(calls.some(k=>k[0]==="stroke"));}
 assert.ok(runeAt(0,1000)-runeAt(0,0)<.2);assert.ok(runeAt(3,0)!==runeAt(4,0));
});
test("two neighbouring places of one kind may look different, always the same way",()=>{
 let b=0;for(let cell=0;cell<4000;cell++){b+=altOf({cell});assert.equal(altOf({cell}),altOf({cell}));}
 assert.ok(b>1600&&b<2400,String(b));
 for(const kind of Object.keys(KINDS))for(const l of kind==="vault"?[3,4]:[1,2,3,4])for(const cell of [1,2,3,4,5,6]){const w=wideOf({kind,level:l,cell,x:0,y:0});assert.ok(w>120&&w<=300,kind+l+" "+w);}
});
test("light graphics are switched by hand and remembered on this phone",()=>{
 const kept=new Map(),win={localStorage:{getItem:k=>kept.get(k)??null,setItem:(k,v)=>kept.set(k,v)}},marks=createMarks(win);let told=0;
 assert.equal(marks.light(),false);const made=[];guideCard({add:()=>({append(){},setAttribute(){}}),button:(text,go)=>{const b={textContent:text,go};made.push(b);return b;},language:"en",cell:5,marks,go(){},home:null,heart(){},redraw(){},light:()=>told++});
 const b=made.find(x=>x.textContent.includes(guideWords("en").light[0]));b.go();assert.equal(createMarks(win).light(),true);assert.equal(told,1);assert.ok(b.textContent.endsWith("on"));
 for(const l of ["ru","uk","en","fr","zh","ar"])assert.equal(guideWords(l).light.length,3);
});
test("the pictures of the lairs exist",async()=>{for(const k of ["homes","homes-1","homes-2","homes-3","homes-4","homes-5","homes-6","places-b","places-1b","places-2b","places-3b","places-4b","small"])assert.ok((await readFile(new URL("./assets/map/"+k+".webp",import.meta.url))).length>1000);});
