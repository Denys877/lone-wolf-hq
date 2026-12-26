import test from "node:test";
import assert from "node:assert/strict";
import {ICONS,LOOKS,signMarkup} from "./camp-art.mjs";
import {homeBadges,mountHome,showView} from "./home-scene.mjs";
import {setupBackButton} from "./closed-alpha-bootstrap.mjs";
test("badges point at a waiting gift, an unfinished hunt and open first steps",()=>{
 const daily={utcDay:"2026-12-26",lastClaim:null};
 assert.deepEqual(homeBadges({snapshot:{daily},state:{},claimed:false,steps:[true,false]}),{lair:"",daily:"🎁",guide:"!",hunt:""});
 assert.deepEqual(homeBadges({snapshot:{daily,wilds:{run:{}}},state:{},claimed:true,steps:[true]}),{lair:"",daily:"",guide:"",hunt:"!"});
 assert.equal(homeBadges({snapshot:{},state:{result:{ongoing:true}},claimed:false,steps:[]}).hunt,"!");
 assert.equal(homeBadges({snapshot:{},state:{},claimed:false,steps:[]}).daily,"");
 const lair=(l,now)=>homeBadges({snapshot:{lair:l},state:{},claimed:true,steps:[],now}).lair;
 assert.equal(lair({founded:false}),"!");assert.equal(lair({founded:true,army:{raid:null}},5),"");
 assert.equal(lair({founded:true,army:{raid:{end:9}}},5),"");assert.equal(lair({founded:true,army:{raid:{end:9}}},9),"!");
});
test("pages without the home markup keep working; unknown windows are ignored",()=>{
 assert.equal(mountHome({doc:{getElementById:()=>null}}),null);
 const doc={body:{dataset:{}},querySelector:()=>null};showView(doc,"shop");assert.equal(doc.body.dataset.view,undefined);
 doc.body.dataset.view="home";showView(doc,"toString");assert.equal(doc.body.dataset.view,"home");
});
test("Telegram Back leads from a window to the scene and is hidden there",()=>{
 const on={};let click,visible=null;
 const doc={body:{dataset:{view:"home"}},querySelector:()=>null,querySelectorAll:()=>[{open:true}],addEventListener:(k,f)=>{on[k]=f;},dispatchEvent:e=>on[e.type]?.(e),defaultView:{Event:class{constructor(type){this.type=type;}},scrollTo(){}}};
 setupBackButton(doc,{isVersionAtLeast:()=>true,BackButton:{show(){visible=true;},hide(){visible=false;},onClick(f){click=f;}}});
 on.toggle();assert.equal(visible,false);
 showView(doc,"shop");assert.equal(visible,true);
 click();assert.equal(doc.body.dataset.view,"home");assert.equal(visible,false);
});

test("every camp object stays inside the picture and opens a real window",async()=>{
 const {SPOTS}=await import("./camp-scene.mjs"),{readFile}=await import("node:fs/promises"),source=await readFile(new URL("./home-scene.mjs",import.meta.url),"utf8");
 for(const s of SPOTS){
  for(const [l,t,r,b] of [s.box,s.plate])assert.ok(l>=0&&t>=0&&l<r&&t<b&&r<=1280&&b<=720,s.id);
  if(!s.soon)assert.match(source,new RegExp("const views=\\[.*\""+s.id+"\""),s.id);
  assert.ok(ICONS.includes(s.id)&&LOOKS.includes(s.look),s.id);
  const [w,h]=[s.plate[2]-s.plate[0],s.plate[3]-s.plate[1]],sign=signMarkup(s.id,s.look,w,h);
  assert.equal(sign,signMarkup(s.id,s.look,w,h));assert.doesNotMatch(sign,/NaN|undefined/);
 }
 assert.equal(new Set(SPOTS.map(s=>s.id)).size,SPOTS.length);
});
