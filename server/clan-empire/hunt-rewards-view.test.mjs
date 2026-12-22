import test from "node:test";
import assert from "node:assert/strict";
import {renderHuntReport} from "../../release/clan-empire-preview/hunt-view.mjs";
import {validateHunt} from "../../release/clan-empire-preview/hunt-client.mjs";
function element(tag){return {tag,textContent:"",children:[],ownerDocument:doc,classList:{add(){}},append(...nodes){this.children.push(...nodes)},replaceChildren(...nodes){this.children=nodes},setAttribute(){},addEventListener(){}}}
const doc={createElement:element};
const flatten=n=>[n.textContent,...n.children.flatMap(flatten)];
const base={enemyId:"forest_beast",victory:true,xp:20,level:1,rounds:[{turn:1,dealt:35,received:0,health:100,enemyHealth:0}]};
test("confirmed rewards render in all supported languages",()=>{
 const result=validateHunt({...base,reward:{gold:12,crystals:1},lootItemId:"12345678-1234-4123-8123-123456789abc"},"forest_beast");
 for(const [language,label] of [["ru","Награды"],["uk","Нагороди"],["en","Rewards"]]){
 const root=element("div");renderHuntReport(root,{language,state:{result}});
 const values=flatten(root);assert.ok(values.includes(label));assert.ok(values.includes("+12"));assert.ok(values.includes("+1"));
 }
});
test("absent rewards are not invented and invalid reward is rejected",()=>{
 const root=element("div");renderHuntReport(root,{language:"en",state:{result:validateHunt(base,"forest_beast")}});
 assert.ok(!flatten(root).includes("Rewards"));
 assert.throws(()=>validateHunt({...base,reward:{gold:-1,crystals:0}},"forest_beast"),/invalid_response/);
});
