import test from "node:test";
import assert from "node:assert/strict";
const element=(tag,doc)=>{const names=new Set();return {tag,ownerDocument:doc,children:[],attrs:{},textContent:"",append(...n){this.children.push(...n);},replaceChildren(...n){this.children=n;},setAttribute(k,v){this.attrs[k]=v;},classList:{add:n=>names.add(n),contains:n=>names.has(n),toggle:(n,on)=>on?names.add(n):names.delete(n)}};};
const page=storage=>{const doc={defaultView:{get localStorage(){if(!storage)throw Error("blocked");return storage;}}};doc.createElement=tag=>element(tag,doc);return doc;};
const card=doc=>{const box=element("section",doc),head=element("h3",doc);head.textContent="Награда";return [box,head];};
const load=()=>import("./fold.mjs?"+Math.random());
test("a card starts closed, opens from its heading and stays open after the game is reopened",async()=>{
 const notes=new Map(),doc=page({getItem:k=>notes.get(k)??null,setItem:(k,v)=>notes.set(k,v)});
 let {foldCard}=await load(),[box,head]=card(doc);foldCard(box,head,"a");
 const key=head.children[0];
 assert.equal(key.children[0].textContent,"Награда");assert.equal(key.attrs["aria-expanded"],"false");assert.equal(box.classList.contains("folded"),true);
 key.onclick();assert.equal(box.classList.contains("folded"),false);assert.equal(key.attrs["aria-expanded"],"true");
 ({foldCard}=await load());[box,head]=card(doc);foldCard(box,head,"a");assert.equal(box.classList.contains("folded"),false);
 head.children[0].onclick();assert.equal(box.classList.contains("folded"),true);
 const [other,title]=card(doc);foldCard(other,title,"b");assert.equal(other.classList.contains("folded"),true);
});
test("a blocked or damaged storage never breaks a card",async()=>{
 for(const doc of [page(null),page({getItem:()=>"{oops",setItem(){throw Error("full");}}),page({getItem:()=>"null",setItem(){}})]){
  const {foldCard}=await load(),[box,head]=card(doc);foldCard(box,head,"a");
  head.children[0].onclick();assert.equal(box.classList.contains("folded"),false);
  const [again,title]=card(doc);foldCard(again,title,"a");assert.equal(again.classList.contains("folded"),false);
 }
});
