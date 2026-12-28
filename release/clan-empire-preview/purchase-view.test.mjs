import test from "node:test";
import assert from "node:assert/strict";
import {announcePurchase,confirmPurchase,ownedLine} from "./purchase-view.mjs";
function page(){
 const make=tag=>({tag,children:[],dataset:{},on:{},append(...n){this.children.push(...n);},setAttribute(){},addEventListener(k,f){this.on[k]=f;},remove(){doc.body.children=doc.body.children.filter(c=>c!==this);},close(){this.on.close?.();},showModal(){this.shown=true;}});
 const doc={createElement:make};doc.body=make("body");
 const texts=n=>[n.textContent??"",...n.children.flatMap(texts)].filter(Boolean),buttons=()=>doc.body.children.at(-1).children.filter(c=>c.tag==="button");
 return {doc,buttons,open:()=>doc.body.children.length,said:()=>texts(doc.body).join(" | ")};
}
const item={templateId:"weapon_common",gold:150},have=[{id:"a",templateId:"weapon_common",equipped:true},{id:"b",templateId:"weapon_common",equipped:false}];
test("the shop marks what is worn and what is stored",()=>{
 assert.equal(ownedLine(have,"weapon_common"),"Надето · В рюкзаке");
 assert.equal(ownedLine([...have,{...have[1],id:"c"}],"weapon_common","uk"),"Одягнено · У рюкзаку: 2");
 assert.equal(ownedLine(have,"ring_rare"),"");
});
test("a purchase is asked about, and a second one of the same warns",()=>{
 const p=page();let runs=0;const run=()=>runs++;
 confirmPurchase(p.doc,{item,items:[],gold:900,run});
 assert.match(p.said(),/150.*900/);assert.doesNotMatch(p.said(),/уже есть/);
 p.buttons()[0].onclick();assert.equal(runs,0);assert.equal(p.open(),0);
 confirmPurchase(p.doc,{item,items:have,gold:900,run});assert.match(p.said(),/уже есть/);
 const yes=p.buttons()[1];yes.onclick();yes.onclick();assert.equal(runs,1);
});
test("a receipt is announced exactly once and offers to equip",()=>{
 const p=page(),worn=[],result={itemId:"b",goldPaid:150,goldAfter:750},wear=id=>worn.push(id);
 assert.equal(announcePurchase(p.doc,{result,items:[],wear}),false);
 assert.equal(announcePurchase(p.doc,{result,items:have,wear}),true);assert.match(p.said(),/Куплено.*750/);
 p.buttons()[1].onclick();assert.deepEqual(worn,["b"]);
 assert.equal(announcePurchase(p.doc,{result,items:have,wear}),false);
 for(const other of [null,{},{itemId:"b"},{lootItemId:"b"}])assert.equal(announcePurchase(p.doc,{result:other,items:have}),false);
});
