import test from "node:test";
import assert from "node:assert/strict";
import {rollHuntLoot} from "./demo-rules/loot.mjs";
import {lootChances,lootWords,renderFound,renderLootList} from "./loot-view.mjs";
const page=()=>{const make=tag=>({tag,dataset:{},classList:{add(){}},kids:[],append(...n){this.kids.push(...n);},addEventListener(){}});const all=n=>[n.textContent??"",...n.kids.flatMap(all)].filter(Boolean);return {doc:{createElement:make},root:make("div"),all};};
test("the shown chances are the ones the server draws by",()=>{
 for(const level of [1,10,25,50,100]){
  const shown=lootChances(level),seen={};let i=0;const N=400;
  // Every slot of the first two draws on an even grid; the item itself does not matter.
  for(let a=0;a<N;a++)for(let b=0;b<N;b++){const draws=[(a+.5)/N,(b+.5)/N,0];i=0;const id=rollHuntLoot({victory:true,level,bagCount:0},()=>draws[i++]);if(id){const r=id.split("_")[1];seen[r]=(seen[r]??0)+1/N/N;}}
  for(const [rarity,p] of Object.entries(shown))assert.ok(Math.abs((seen[rarity]??0)-p)<.002,level+rarity);
 }
 assert.deepEqual(Object.values(lootChances(1)).map(p=>p>0),[true,false,false,false,false]);
});
test("the list names five rarities, 45 items and the level that opens them",()=>{
 for(const l of ["ru","uk","en","fr","zh","ar"]){const w=lootWords(l);assert.equal(w.rarity.length,5);assert.equal(w.slots.length,9);}
 const {doc,root,all}=page();renderLootList(doc,root,{level:25,language:"ru"});const text=all(root);
 assert.ok(text.includes("примерно 1 раз за 48 побед")&&text.includes("Откроется с уровня 50")&&text.includes("Откроется с уровня 100"));assert.equal(text.filter(x=>x==="Амулет").length,5);
});
test("a find is named only while it is still owned",()=>{
 const {doc,root,all}=page();
 assert.equal(renderFound(doc,root,{id:"a",items:[{id:"b",templateId:"ring_rare"}],language:"ru"}),false);
 assert.equal(renderFound(doc,root,{id:"b",items:[{id:"b",templateId:"ring_rare"}],language:"ru"}),true);assert.ok(all(root).includes("Найдено: Кольцо лунной стаи"));
});
