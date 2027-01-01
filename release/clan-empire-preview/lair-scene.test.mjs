import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {access} from "node:fs/promises";
import {sceneMarkup,sceneNode,artOf,ART,SCENE,SIDE,LEADERS} from "./lair-scene.mjs";
import {renderArmy,armyMessage} from "./army-view.mjs";
test("every building stands on its place with a served picture, whatever the levels",async()=>{
 const {image}=await import("../../server/clan-empire/render-alpha.mjs"),used=new Set();
 for(let den=0;den<=10;den++)for(let other=0;other<=5;other++){
  const levels={den,sawmill:other,store:other,barracks:other,wall:other,market:other},s=sceneMarkup(levels,other,Object.keys(LEADERS),true);
  assert.equal(s,sceneMarkup(levels,other,Object.keys(LEADERS),true));assert.doesNotMatch(s,/NaN|undefined|null|style=|<script|on\w+=/);
  for(const [,href,x,y,w,h] of s.matchAll(/href="\.\/([^"]+)" x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g)){
   used.add(href);assert.ok(+x>=(/wall|market/.test(href)?-SIDE:0)&&+y>=0&&+x+ +w<=SCENE.width+(/wall|market/.test(href)?SIDE:0)&&+y+ +h<=SCENE.height,href);
  }
 }
 assert.equal(used.size,Object.keys(ART).length);
 for(const href of [...used,"assets/hall/ground.webp",...Object.keys(LEADERS).map(id=>`assets/hall/${id}-face.webp`)]){assert.match(href,image);await access(new URL("./"+href,import.meta.url));}
});
test("the den in the hall keeps its four ages",()=>{
 for(let level=1;level<=10;level++)assert.equal(artOf("den",level),level<2?"den0":level<4?"den1":level<10?"den2":"den3");
 assert.equal(artOf("den",0),null);assert.equal(artOf("barracks",0),"bar0");
 assert.deepEqual([1,2,3,4,5].map(l=>artOf("sawmill",l)),["saw1","saw1","saw2","saw2","saw3"]);
});
test("only the commanders at home stand by the fire",()=>{
 const l={den:3,sawmill:1,store:1,barracks:1},s=sceneMarkup(l,0,["wind","toString"]);
 assert.match(s,/wind\.webp/);assert.doesNotMatch(s,/granite|snarl|sage|undefined/);
});
test("warriors at home stand beside the barracks",()=>{
 const l={den:3,sawmill:1,store:1,barracks:1};
 assert.match(sceneMarkup(l,2),/down0/);assert.doesNotMatch(sceneMarkup(l,0),/down0/);assert.doesNotMatch(sceneMarkup({...l,barracks:0},2),/down0/);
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
