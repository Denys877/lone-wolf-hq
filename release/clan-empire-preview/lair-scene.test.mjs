import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {access,readFile,readdir} from "node:fs/promises";
import {archers,sceneMarkup,sceneNode,lights,matter,growth,ART,HITS,LEADERS,OPEN,PLACES,PLOTS,SCENE,SIZE,STONE,WORLD} from "./lair-scene.mjs";
import {renderArmy,armyMessage} from "./army-view.mjs";
const pictures=s=>[...s.matchAll(/href="\.\/([^"]+)"(?: x="([^"]+)" y="([^"]+)")? width="([^"]+)" height="([^"]+)"/g)];
const whole={den:3,sawmill:1,store:1,barracks:1,wall:1,market:1};
test("every building stands on its place with a served picture, whatever the levels",async()=>{
 const {image}=await import("../../server/clan-empire/render-alpha.mjs"),used=new Set();
 for(let den=1;den<=10;den++)for(let other=0;other<=5;other++){
  const levels={den,sawmill:other,store:other,barracks:other,wall:other,market:other},s=sceneMarkup(levels,other,Object.keys(LEADERS),other>0);
  assert.equal(s,sceneMarkup(levels,other,Object.keys(LEADERS),other>0));assert.doesNotMatch(s,/NaN|undefined|null|style=|<script|on\w+=/);
  for(const [,href,x=0,y=0,w,h] of pictures(s)){
   used.add(href);assert.ok(+x>=0&&+y>=0&&+x+ +w<=WORLD.width&&+y+ +h<=WORLD.height,href);
  }
 }
 assert.equal(used.size,Object.keys(ART).length+Object.keys(SIZE).length+2);
 for(const href of [...used,...Object.keys(LEADERS).map(id=>`assets/hall/${id}-face.webp`)]){assert.match(href,image);await access(new URL("./"+href,import.meta.url));}
});
test("the yard by night is the same yard under another light: same places, a twin for every picture",async()=>{
 const {image}=await import("../../server/clan-empire/render-alpha.mjs"),used=new Set(),size=b=>b.toString("latin1",12,16)==="VP8X"?[b.readUIntLE(24,3)+1,b.readUIntLE(27,3)+1]:[b.readUInt16LE(26)&16383,b.readUInt16LE(28)&16383];
 for(let den=0;den<=10;den++)for(let other=0;other<=5;other++){
  const args=[{den,sawmill:other,store:other,barracks:other,wall:other,market:other},other,Object.keys(LEADERS),other>0],[day,night]=["day","night"].map(time=>sceneMarkup(...args,time));
  assert.equal(day,sceneMarkup(...args));assert.doesNotMatch(day,/night|lair-pool/);assert.doesNotMatch(night,/NaN|undefined|null|style=|<script/);
  const place=m=>m.slice(2).join(),name=m=>m[1].split("/").pop(),a=pictures(day),b=pictures(night);
  assert.deepEqual(b.map(place),a.map(place));assert.deepEqual(b.map(name),a.map(name));
  a.forEach((m,i)=>{assert.ok(b[i][1].startsWith("assets/hall/night/"));used.add(m[1]);});
  // Warm light lies only before the doors of what stands there, never on bare ground.
  const warm=night.split('class="lair-pool"').length-1;
  assert.equal(warm,(den?other?3:2:0)+(other?3:0)+(other>2?1:0)+(other===1?1:0),`den ${den}, other ${other}`);
 }
 for(const href of used){const twin="assets/hall/night/"+href.split("/").pop();assert.match(twin,image);assert.deepEqual(...(await Promise.all([href,twin].map(f=>readFile(new URL("./"+f,import.meta.url))))).map(size).reduce((p,s)=>[...p,s],[]),href);}
 // The raiders on the range are not a part of the painting: character.css lays them over it, by day and by night.
 used.add("assets/hall/archers.webp");for(const f of ["assets/hall/archers.webp","assets/hall/night/archers.webp","assets/hall/raider.webp"])assert.match(f,image);
 assert.deepEqual((await readdir(new URL("./assets/hall/night/",import.meta.url))).sort(),[...used].map(f=>f.split("/").pop()).sort());
 // The yard follows the camp: one choice for both.
 const screen=await readFile(new URL("./lair-screen.mjs",import.meta.url),"utf8");assert.match(screen,/import \{campTime\} from "\.\/camp-time\.mjs"/);assert.match(screen,/ward,campTime\(\)\)/);
});
test("each building turns to stone at a level of its own and leaves the others alone",()=>{
 const art=(levels,id)=>pictures(sceneMarkup({...whole,...levels},0,[],true)).map(m=>m[1]).find(h=>h.includes("/"+id+"-"));
 const of={hall:"den",saw:"sawmill",bar:"barracks",fence:"wall"},follow={yard:"den",club:"den",well:"den",range:"barracks",ward:"barracks"};
 for(const [id,level] of Object.entries(STONE)){
  assert.equal(matter(id,level-1),"wood");assert.equal(matter(id,level),"stone");
  for(const [name,by] of Object.entries({...of,...follow}))assert.match(art({[id]:level},name),by===id?/-stone/:/-wood/,id+" "+name);
 }
 // One ground at a time: a phone never loads both.
 for(const den of [1,10])assert.equal(pictures(sceneMarkup({...whole,den})).filter(m=>m[1].includes("/yard-")).length,1);
});
test("a wooden building grows with its levels at the same foot",()=>{
 assert.deepEqual([1,2,3,4,9,10].map(l=>growth("den",l)),[.74,.87,.87,1,1,1]);assert.deepEqual([1,2,3,4,5].map(l=>growth("sawmill",l)),[.84,.84,.92,.92,1]);
 const foot=den=>{const [,,,y,,h]=pictures(sceneMarkup({...whole,den})).find(m=>m[1].includes("hall-wood"));return +y+ +h;};
 assert.ok(Math.abs(foot(1)-foot(5))<2);
});
test("the yard keeps nine free plots, two of them inside the wall, and nothing covers another button",()=>{
 assert.equal(PLOTS.length,9);assert.equal(new Set(PLOTS).size,9);assert.deepEqual(PLOTS.slice(0,2),["plot-west","plot-east"]);
 const road=1560,[west,east]=PLOTS.slice(0,2).map(id=>HITS[id]);assert.ok(west[0]+west[2]<road&&east[0]>road&&west[1]===east[1]&&west[3]===east[3]);
 for(const id of ["range","barracks"])assert.ok(HITS[id][1]+HITS[id][3]<=west[1]);assert.ok(west[1]+west[3]<=HITS.wall[1]);
 const all=Object.entries(HITS);
 for(const [id,[x,y,w,h]] of all){
  assert.ok(x>=0&&y>=0&&x+w<=WORLD.width&&y+h<=WORLD.height,id);
  // 44 px under a finger on a phone 360 wide, where the yard gets 300 px.
  assert.ok(Math.min(w,h)*300/SCENE.width>=38&&Math.max(w,h)*300/SCENE.width>=44,id);
  for(const [other,[l,t,r,b]] of all)if(other!==id)assert.ok(x>=l+r||l>=x+w||y>=t+b||t>=y+h,id+" "+other);
 }
 // Both the range and the barracks are in sight before the first swipe.
 const left=OPEN-SCENE.width/2;for(const id of ["club","den","ward","range","barracks","wall",...PLOTS.slice(0,2)])assert.ok(HITS[id][0]>=left&&HITS[id][0]+HITS[id][2]<=left+SCENE.width+4,id);
});
test("before the lair is founded the yard is empty ground, and a market or a wall to come is pale",()=>{
 const names=pictures(sceneMarkup({den:0,sawmill:0,store:0,barracks:0})).map(m=>m[1].slice(12,-5));
 assert.deepEqual(names,["yard-wood","well-wood"]);assert.deepEqual(lights({den:0,barracks:0}),[]);
 const s=sceneMarkup({den:1,sawmill:1,store:1,barracks:0,wall:0,market:0});assert.equal(s.split('<g opacity=".3">').length,4);
});
test("the storehouse and the market keep the proportions of their pictures and carry their names below the walls",async()=>{
 for(const id of ["store2","market1"]){
  const b=await readFile(new URL(`./assets/hall/${id}.webp`,import.meta.url));assert.equal(b.toString("latin1",12,16),"VP8X",id+" has no transparency");
  const w=b.readUIntLE(24,3)+1,h=b.readUIntLE(27,3)+1,[x,y]=SIZE[id];assert.ok(Math.abs(w/h/(x/y)-1)<.01,id);}
 for(const id of ["store","market"]){const [x,y,w,h]=HITS[id],[mid,low]=PLACES[id];assert.ok(y+h>=low+60,id);assert.ok(Math.abs(x+w/2-mid)<=26,id);}
});
test("only the commanders at home stand by the fountain",()=>{
 const s=sceneMarkup(whole,0,["wind","toString"]);
 assert.match(s,/wind\.webp/);assert.doesNotMatch(s,/granite|snarl|sage|undefined/);
});
test("warriors at home stand beside the barracks",()=>{
 assert.match(sceneMarkup(whole,2),/down0/);assert.doesNotMatch(sceneMarkup(whole,0),/down0/);assert.doesNotMatch(sceneMarkup({...whole,barracks:0},2),/down0/);
});
test("a redraw reuses the parsed picture until a level changes",()=>{
 let parsed=0;
 const root={ownerDocument:{importNode:n=>n,defaultView:{DOMParser:class{parseFromString(){parsed++;return {documentElement:{}};}}}}};
 const a=sceneNode(root,{den:1,sawmill:1,store:1,barracks:0},0);
 assert.equal(sceneNode(root,{den:1,sawmill:1,store:1,barracks:0},0),a);assert.equal(parsed,1);
 assert.notEqual(sceneNode(root,{den:2,sawmill:1,store:1,barracks:0},0),a);
});
test("every module the lair needs is served and the old section is gone",()=>{
 const gateway=readFileSync(new URL("../../server/clan-empire/render-alpha.mjs",import.meta.url),"utf8");
 for(const f of ["lair-view","lair-screen","lair-scene","market-world","market-view","army-view","ward-view","paths-view","path-world"])assert.ok(gateway.includes(f+".mjs"),f);
 assert.doesNotMatch(readFileSync(new URL("./closed-alpha.html",import.meta.url),"utf8"),/army-panel/);
});
test("barracks results are described in every language",()=>{
 for(const l of ["ru","uk","en","fr","zh","ar"]){
  assert.match(armyMessage({command:"return",won:true,wounded:2,loot:{gold:5,wood:7,materials:{hide:1}}},l),/\+5.*\+7.*\+1.*2/);
  assert.doesNotMatch(armyMessage({command:"return",won:true,wounded:0,loot:{gold:5,wood:7,materials:{}},lead:"wind",xp:4,level:2,promoted:true},l)+armyMessage({command:"recruit:sage",hired:true},l),/undefined/);
  assert.equal(armyMessage({command:"rest",healed:3},l),"");assert.equal(armyMessage(null,l),"");
 }
});

test("barracks offer confirmation, a way to continue and only collection at expiry",()=>{
 const doc={createElement:()=>({ownerDocument:doc,dataset:{},classList:{add(){},toggle(){}},append(){},setAttribute(){},replaceChildren(){}})};
 const army={barracks:{level:1},raid:{id:"grove",n:3,chance:70,start:100,end:60100},units:[],bonus:{},power:{}};
 for(const language of ["ru","uk","en","fr","zh","ar"]){
  const root={},buttons=[],orders=[],options={language,now:100,snapshot:{lair:{army}}};
  const kit={t:{m:"m"},status(){},bar(){},building:()=>({...doc.createElement(),firstElementChild:doc.createElement()}),
   add(tag,text){const node={...doc.createElement(),text};if(tag==="button")buttons.push(node);return node;},
   button(label,command){assert.ok(label);orders.push(command);}};
  function draw(){buttons.length=orders.length=0;renderArmy(kit,root,options,draw);}
  draw();assert.ok(buttons[0].text);assert.deepEqual(orders,[]);
  buttons[0].onclick();assert.deepEqual(orders,["recall:100"]);
  buttons[0].onclick();assert.deepEqual(orders,[]);
  buttons[0].onclick();options.now=army.raid.end;draw();assert.deepEqual(orders,["return"]);
 }
});
test("the infirmary offers a feather for all groups only while healing",async()=>{
 const {renderWard}=await import("./ward-view.mjs"),buttons=[];
 const kit={t:{h:"ч"},add(){},bar(){},into(){return this;},button(label,command){buttons.push([label,command]);}};
 const group=until=>({units:[1,0,0],from:0,until}),ward=[group(7200000),group(3600000)];
 const options={snapshot:{lair:{haste:{feather:2}}},language:"ru",ward,now:1};
 renderWard(kit,options);
 renderWard(kit,{...options,ward:[]});
 renderWard(kit,{...options,now:7200000});
 assert.deepEqual(buttons,[["🪶 Перо ворона −1 ч · ×2","haste:feather:7200000"]]);
 assert.match(armyMessage({haste:"feather"},"ru"),/Лечение/);
});
test("raiders at home practise on the range: none without raiders, never more than two, inside the walls of the range",()=>{
 assert.deepEqual([0,1,9,10,200].map(n=>archers(n).length),[0,1,1,2,2]);
 const [x,y,w,h]=ART["range-wood"];for(const {at:[a,b,c,d],to,k} of archers(50)){assert.ok(a>=x&&b>=y&&a+c<=x+w&&b+d<=y+h);assert.ok([0,1].includes(k)&&to.every(Number.isFinite));}
});
