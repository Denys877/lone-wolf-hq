import test from "node:test";
import assert from "node:assert/strict";
import {renderCharacter} from "../../release/clan-empire-preview/character.mjs";
function mock(){
 const make=()=>({children:[],textContent:"",append(...x){this.children.push(...x);},replaceChildren(...x){this.children=x;}});
 const ids=new Map(["demo","notice","name","level","bars","stats","gameid"].map(k=>[k,make()]));
 return {ids,doc:{documentElement:{},getElementById:id=>ids.get(id),createElement:make}};
}
const sample={nickname:"<img src=x onerror=alert(1)>",gameId:"test",level:2,health:80,maxHealth:110,energy:75,maxEnergy:100,xpIntoLevel:50,xpToNext:150,strength:12,defense:6,endurance:11};
test("profile renderer uses text and supplied values",()=>{const {doc,ids}=mock();renderCharacter(doc,sample,"ru");assert.equal(ids.get("name").textContent,sample.nickname);assert.equal(ids.get("bars").children[2].children[1].max,200);assert.equal(ids.get("bars").children[1].children[1].value,75);assert.equal(ids.get("stats").children[0].children[1].textContent,"12");});
test("preview supports four languages and max level",()=>{const {doc,ids}=mock();for(const lang of ["ru","uk","en","fr","zh","ar"]){renderCharacter(doc,{...sample,xpToNext:null},lang);assert.equal(doc.documentElement.lang,lang);assert.equal(ids.get("bars").children[2].children[1].value,1);}assert.match(ids.get("demo").textContent,/D[EÉ]MO/);});

test("profile renders equipped stats and clears them when inventory resets",()=>{
 const {doc,ids}=mock();
 const values=()=>ids.get("stats").children.slice(0,3).map(n=>n.children[1].textContent);
 for(const lang of ["ru","uk","en","fr","zh","ar"]){
  renderCharacter(doc,sample,lang,{demo:false,inventory:{stats:{strength:15,defense:9,endurance:14}}});
  assert.deepEqual(values(),["15","9","14"]);
  assert.equal(ids.get("bars").children[0].children[1].value,80);
  renderCharacter(doc,sample,lang,{demo:false,inventory:null});
  assert.deepEqual(values(),["12","6","11"]);
  renderCharacter(doc,sample,lang,{demo:false,inventory:{stats:{strength:999,defense:-1,endurance:14}}});
  assert.deepEqual(values(),["12","6","11"]);
 }
});
