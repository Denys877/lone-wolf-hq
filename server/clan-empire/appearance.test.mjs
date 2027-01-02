import test from "node:test";
import assert from "node:assert/strict";
import {stage,stageImagePath,renderAppearance,FORMS} from "../../release/clan-empire-preview/appearance.mjs";
import {validateCharacter} from "../../release/clan-empire-preview/character-client.mjs";
import {characterSnapshot} from "./character-service.mjs";
import {DEFAULT_RULES,xpThreshold} from "./rules.mjs";
const gameId="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const row={gameId,nickname:"Wolf",form:"black",health:100,energy:100,energyAt:1000,now:1000,rules:DEFAULT_RULES};
test("server projects all 100 levels from authoritative XP; client rejects a mismatched stage",()=>{
 for(let level=1;level<=100;level++){
  const totalXp=xpThreshold(level);
  for(const form of FORMS){
   const record={...row,form,totalXp,level:100,appearanceStage:11};
   const snapshot=characterSnapshot(record);
   const id=level===100?11:Math.floor((level-1)/10)+1;
   assert.equal(snapshot.level,level);
   assert.equal(snapshot.appearanceStage,id);
   assert.deepEqual(validateCharacter(snapshot),snapshot);
   assert.deepEqual(characterSnapshot({...record,form:"black"}),{...snapshot,form:"black"});
   assert.throws(()=>validateCharacter({...snapshot,appearanceStage:id===11?10:11}),/invalid_response/);
  }
 }
 assert.equal(characterSnapshot({...row,totalXp:999999999}).appearanceStage,11);
 assert.equal(stage(101),11);
});
function mock(){
 const node=()=>({children:[],events:{},get childNodes(){return this.children;},append(...x){for(const c of x){c.remove();c.parent=this;this.children.push(c);}},replaceChildren(...x){for(const c of this.children)c.parent=null;this.children=[];this.append(...x);},remove(){if(this.parent){this.parent.children.splice(this.parent.children.indexOf(this),1);this.parent=null;}},addEventListener(k,f){this.events[k]=f;},setAttribute(k,v){this[k]=v;}});
 const doc={createElement:node},container=node();return {doc,container};
}
test("server stage drives image, stale callbacks ignored, next stage animates only for same player",()=>{
 const {doc,container}=mock();
 const show=(level,id,lang="en",who=gameId)=>renderAppearance(doc,container,"black",level,lang,{server:true,appearanceStage:id,gameId:who});
 show(10,1);
 let [title,frame]=container.children,[placeholder,img]=frame.children;
 assert.equal(img.src,stageImagePath(1,512));assert.equal(img.hidden,true);
 img.events.load();assert.equal(img.hidden,false);assert.equal(placeholder.hidden,true);
 show(11,2);[title,frame]=container.children;
 const next=frame.children.at(-1);assert.equal(next.src,stageImagePath(2,512));
 assert.equal(frame.children[0],img);assert.match(title.textContent,/New appearance unlocked.*Hunter/);
 next.events.load();assert.match(frame.className,/appearance-evolution/);
 frame.events.animationend();assert.equal(frame.children.length,2);
 show(11,2);assert.equal(container.children[1],frame);
 show(21,3,"en","different-player");const replacement=container.children[1].children.at(-1);
 assert.doesNotMatch(container.children[0].textContent,/unlocked/);
 next.events.load();assert.equal(replacement.hidden,true);
 show(21,11);assert.equal(container.children.length,0);
});
test("missing requested image falls back to first stage, then safe placeholder",()=>{
 const {doc,container}=mock();
 renderAppearance(doc,container,"silver",100,"en",{server:true,appearanceStage:11,gameId});
 const [placeholder,img]=container.children[1].children;
 assert.equal(img.src,stageImagePath(11,512,"silver"));img.events.error();
 assert.equal(img.src,stageImagePath(1,512,"silver"));img.events.load();
 assert.equal(img.hidden,false);assert.equal(placeholder.hidden,false);assert.equal(placeholder.textContent,"Fallback portrait");
 img.events.error();assert.equal(img.hidden,true);assert.equal(placeholder.textContent,"Portrait not yet available");
});

test("form changes select independent images, never animate as level advancement",()=>{
 const {doc,container}=mock();
 const show=(form,level,id)=>renderAppearance(doc,container,form,level,"en",{server:true,appearanceStage:id,gameId});
 show("black",100,11);
 assert.equal(container.children[1].children.at(-1).src,stageImagePath(11,512,"black"));
 show("silver",100,11);
 const image=container.children[1].children.at(-1);
 assert.equal(image.src,stageImagePath(11,512,"silver"));
 assert.match(container.children[0].textContent,/Eternal Alpha/);
 assert.doesNotMatch(container.children[0].textContent,/unlocked/);
 image.events.load();
 assert.equal(container.children[1].className,"appearance-frame");
});

test("a dressed portrait shows the equipped pieces and keeps the level only as a title",()=>{
 const {doc,container}=mock(),sword={slot:"weapon",rarity:"rare",equipped:true};
 const show=(level,id,gear)=>renderAppearance(doc,container,"silver",level,"en",{server:true,appearanceStage:id,gameId,gear});
 const files=()=>container.children[1].children.slice(1).map(i=>i.src.split("/").pop());
 show(10,1,[]);assert.deepEqual(files(),["body.webp","hand.webp"]);
 const frame=container.children[1];show(10,1,[{...sword,equipped:false}]);assert.equal(container.children[1],frame);
 show(10,1,[sword]);assert.deepEqual(files(),["body.webp","weapon_rare.webp"]);assert.doesNotMatch(container.children[0].textContent,/New/);
 show(11,2,[sword]);assert.match(container.children[0].textContent,/New rank.*Huntress/);
 const [missing,body]=container.children[1].children;assert.equal(missing.hidden,true);body.events.error();assert.equal(missing.hidden,false);
});
