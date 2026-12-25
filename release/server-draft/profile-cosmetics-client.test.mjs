import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const script=readFileSync(new URL("../../js/profile-cosmetics.js",import.meta.url),"utf8");
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.textContent="";this.attributes={};}
 append(...nodes){this.children.push(...nodes);}
 replaceChildren(...nodes){this.children=nodes;}
 setAttribute(k,v){this.attributes[k]=v;}
}
function fixture(){
 const root=new Element("div"),name=new Element("h2"),ornaments=new Element("div"),docEl=new Element("html");docEl.lang="ru";root.dataset.enabled="true";
 const window={},document={documentElement:docEl,readyState:"complete",getElementById:id=>id==="lw-profile-cosmetics"?root:id==="profile-name"?name:id==="lw-profile-ornaments"?ornaments:null,createElement:tag=>new Element(tag)};
 let rerender;vm.runInContext(script,vm.createContext({window,document,MutationObserver:class{constructor(fn){rerender=fn;}observe(){}}}));
 const model={enabled:true,catalog:[{item_id:"frame-bronze",category:"frame",cost:25,available:true},{item_id:"frame-silver",category:"frame",cost:60,available:true},{item_id:"crest-moon",category:"crest",cost:40,available:false}],owned:["frame-bronze","crest-moon"],equipped:{frame:"frame-bronze"}};
 return {root,name,ornaments,docEl,window,model,rerender};
}
const grid=root=>root.children.find(n=>n.className==="lw-cosmetic-grid");
test("category filter narrows the shop and resets on logout",()=>{const f=fixture();f.model.catalog[2].available=true;f.window.lwCosmeticsApply(f.model);f.root.children[2].children[2].onclick();assert.deepEqual(grid(f.root).children.map(x=>x.dataset.item),["crest-moon"]);f.window.lwCosmeticsApply(null);f.window.lwCosmeticsApply(f.model);assert.equal(grid(f.root).children.length,3);});
test("disabled rollout hides shop and frame",()=>{const f=fixture();f.root.dataset.enabled="false";assert.equal(f.window.lwCosmeticsApply(f.model),true);assert.equal(f.root.hidden,true);assert.equal(f.name.dataset.lwCosmeticFrame,undefined);});
test("shop shows available items, price and equipped frame",()=>{const f=fixture();assert.equal(f.window.lwCosmeticsApply(f.model),true);assert.equal(f.root.hidden,false);assert.equal(grid(f.root).children.length,2);assert.equal(grid(f.root).children[0].children[2].textContent,"Надето");assert.equal(grid(f.root).children[1].children[2].textContent,"60 клыков");assert.equal(f.name.dataset.lwCosmeticFrame,"frame-bronze");});
test("inventory retains owned discontinued item",()=>{const f=fixture();f.window.lwCosmeticsApply(f.model);f.root.children[1].children[1].onclick();assert.equal(grid(f.root).children.length,2);assert.equal(grid(f.root).children[1].dataset.item,"crest-moon");});
test("language changes translate shop and item labels",()=>{const f=fixture();f.window.lwCosmeticsApply(f.model);f.docEl.lang="en";f.rerender();assert.equal(f.root.children[0].textContent,"Wolf shop");assert.equal(grid(f.root).children[0].children[1].textContent,"Bronze frame");});
test("logout clears inventory and equipped frame",()=>{const f=fixture();f.window.lwCosmeticsApply(f.model);assert.equal(f.window.lwCosmeticsApply(null),false);assert.equal(f.root.hidden,true);assert.equal(f.root.children.length,0);assert.equal(f.name.dataset.lwCosmeticFrame,undefined);});
for(const [label,change] of [["unknown item",m=>m.catalog[0].item_id="rank-alpha"],["negative price",m=>m.catalog[0].cost=-1],["duplicate item",m=>m.catalog.push({...m.catalog[0]})],["unowned equipped item",m=>m.equipped.frame="frame-silver"],["wrong category",m=>m.equipped.crest="frame-bronze"],["unknown owned item",m=>m.owned.push("fake")]])test(label,()=>{const f=fixture();change(f.model);assert.equal(f.window.lwCosmeticsApply(f.model),false);assert.equal(f.root.hidden,true);});

test("equipped crest displays in profile and clears on logout",()=>{const f=fixture();f.model.equipped.crest="crest-moon";f.window.lwCosmeticsApply(f.model);assert.equal(f.ornaments.hidden,false);assert.match(f.ornaments.children[0].textContent,/Лунный волк/);f.window.lwCosmeticsApply(null);assert.equal(f.ornaments.hidden,true);assert.equal(f.ornaments.children.length,0);});
