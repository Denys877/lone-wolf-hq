import test from "node:test";
import assert from "node:assert/strict";
import {access,readFile} from "node:fs/promises";
import {LOOKS,signMarkup} from "./camp-art.mjs";
import {SCENE,SPOTS,campFrame,campStage,wolfPath} from "./camp-scene.mjs";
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
 const source=await readFile(new URL("./home-scene.mjs",import.meta.url),"utf8");
 for(const s of SPOTS){
  const [l,t,r,b]=s.box,[x,y]=s.at;
  assert.ok(l>=0&&t>=0&&l<r&&t<b&&r<=SCENE.width&&b<=SCENE.height,s.id);
  // Low screens show only this band of the painting: every sign must be in it.
  assert.ok(x%32===0&&y%32===0,s.id+" is on the grid");
  assert.ok(x>0&&x<SCENE.width&&y-30>=SCENE.top&&y+30<=SCENE.top+SCENE.visible,s.id);
  if(!s.soon&&s.id!=="rest")assert.match(source,new RegExp("const views=\\[.*\""+s.id+"\""),s.id);
  const sign=signMarkup(s.id,s.look,140,56);
  assert.ok(LOOKS.includes(s.look));assert.equal(sign,signMarkup(s.id,s.look,140,56));assert.doesNotMatch(sign,/NaN|undefined/);
 }
 assert.equal(new Set(SPOTS.map(s=>s.id)).size,SPOTS.length);
});
test("the painting follows the den and fits any screen; the wolf follows form and level",async()=>{
 const den=level=>({founded:true,buildings:[{id:"den",level}]});
 assert.deepEqual([undefined,{founded:false},den(1),den(2),den(3),den(4),den(9),den(10)].map(campStage),[0,0,0,1,1,2,2,3]);
 for(const [w,h] of [[320,340],[360,520],[390,640],[430,760],[844,330],[1280,640]]){
  const f=campFrame(w,h),bottom=f.top+SCENE.height*f.scale;
  assert.ok(f.top<=.01&&bottom>=h-.01,"no gap "+w+"x"+h);
  assert.ok(f.top>=-SCENE.top*f.scale-.01&&(SCENE.top+SCENE.visible)*f.scale+f.top<=h+.01,"band visible "+w+"x"+h);
 }
 for(const form of ["black","silver"])for(const level of [1,10,11,55,99,100])await access(new URL(wolfPath(form,level),import.meta.url));
 for(const n of [0,1,2,3])await access(new URL("./assets/scenes/camp-"+n+".webp",import.meta.url));
 assert.equal(wolfPath("black",15),"./assets/scenes/wolf-black-11.webp");
});
