import test from "node:test";
import assert from "node:assert/strict";
import {homeBadges,mountHome,showView} from "./home-scene.mjs";
import {setupBackButton} from "./closed-alpha-bootstrap.mjs";
test("badges point at a waiting gift, an unfinished hunt and open first steps",()=>{
 const daily={utcDay:"2026-12-26",lastClaim:null};
 assert.deepEqual(homeBadges({snapshot:{daily},state:{},claimed:false,steps:[true,false]}),{daily:"🎁",guide:"!",hunt:""});
 assert.deepEqual(homeBadges({snapshot:{daily,wilds:{run:{}}},state:{},claimed:true,steps:[true]}),{daily:"",guide:"",hunt:"!"});
 assert.equal(homeBadges({snapshot:{},state:{result:{ongoing:true}},claimed:false,steps:[]}).hunt,"!");
 assert.equal(homeBadges({snapshot:{},state:{},claimed:false,steps:[]}).daily,"");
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
