import test from "node:test";
import assert from "node:assert/strict";
import {mealOptions,renderMealView,potionOptions,renderPotionView} from "./potion-view.mjs";
const snapshot={character:{health:25,maxHealth:100,energy:100,maxEnergy:100},wallet:{gold:150},potions:{health:1,energy:10}};
test("shop and inventory conditions are distinct and sourced from server snapshot",()=>{
 assert.deepEqual(potionOptions(snapshot,"buy").map(p=>[p.id,p.gold,p.disabled]),[["health",100,false],["energy",200,true]]);
 assert.deepEqual(potionOptions(snapshot,"use").map(p=>[p.id,p.stock,p.disabled]),[["health",1,false],["energy",10,true]]);
 assert.deepEqual(potionOptions(null,"buy"),[]);
});

function fixture(){
 const node=()=>({dataset:{},children:[],append(...children){this.children.push(...children);},setAttribute(){}});
 const root=node();root.ownerDocument={createElement:node,body:{classList:{contains:()=>true}}};return root;
}
test("black-gold potion cards remain independent across shop/inventory in all supported languages",async()=>{
 const state={character:{health:10,maxHealth:100,energy:10,maxEnergy:100},wallet:{gold:300},potions:{health:1,energy:1}};
 const labels={ru:["Зелье здоровья","Зелье энергии"],uk:["Зілля здоров’я","Зілля енергії"],en:["Health potion","Energy potion"]};
 for(const [language,names] of Object.entries(labels)){
  const calls=[];
  for(const mode of ["buy","use"]){
   const root=fixture();
   renderPotionView(root,{snapshot:state,mode,language,onAction:(...args)=>calls.push(args)});
   const panel=root.children[0];assert.equal(panel.dataset.section,"potions-"+mode);
   const cards=panel.children[1].children[0].children;
   assert.deepEqual(cards.map(card=>card.children[1].textContent),names);
   assert.ok(cards.every(card=>card.className==="shop-item potion-card"&&!card.children[4].disabled));
   await cards[0].children[4].onclick();
   assert.equal(cards[0].children[4].disabled,true);
   await cards[0].children[4].onclick();
   await cards[1].children[4].onclick();
  }
  assert.deepEqual(calls,[["health","buy"],["energy","buy"],["health","use"],["energy","use"]]);
 }
});

test("the energy potion rests until tomorrow when the day is used up",()=>{
 const s={character:{health:10,maxHealth:100,energy:10,maxEnergy:100},wallet:{gold:300},potions:{health:1,energy:3},wilds:{sips:0}};
 assert.deepEqual(potionOptions(s,"use").map(p=>p.disabled),[false,true]);assert.deepEqual(potionOptions(s,"buy").map(p=>p.disabled),[false,false]);
 assert.deepEqual(potionOptions({...s,wilds:{sips:1}},"use").map(p=>p.disabled),[false,false]);
 for(const [wilds,text] of [[{sips:1},/Сегодня можно выпить: 1 \/ 2$/],[{},/Не больше 2 в день$/]]){
  const root=fixture();renderPotionView(root,{snapshot:{...s,wilds},mode:"use",onAction(){}});
  const cards=root.children[0].children[1].children[0].children;assert.match(cards[1].children[2].textContent,text);assert.equal(cards[0].children[2].textContent,"Восстановление 50% от максимума");
 }
});

test("food from the camp fire is eaten from the backpack, never above full energy",async()=>{
 const s=(energy,stock)=>({character:{energy,maxEnergy:100},wilds:{flame:{food:{stock}}}});
 assert.equal(mealOptions({character:{energy:1,maxEnergy:100}}),null);
 assert.deepEqual(mealOptions(s(85,{roast:2,baked:1})),[{id:"roast",stock:2,gain:10,full:false},{id:"baked",stock:1,gain:15,full:false}]);
 assert.ok(mealOptions(s(100,{stew:1}))[0].full);
 const node=()=>({dataset:{},children:[],append(...c){this.children.push(...c);},setAttribute(){}}),make=()=>{const root=node();root.ownerDocument={createElement:node,createElementNS:node,body:{classList:{contains:()=>true}}};return root;};
 for(const language of ["ru","uk","en","fr","zh","ar"]){
  const eaten=[],root=make();renderMealView(root,{snapshot:s(85,{roast:2}),language,onEat:id=>eaten.push(id)});
  assert.equal(root.children[0].dataset.section,"meals");const b=root.children[0].children[1].children[0].children[0].children.at(-1);
  assert.match(b.textContent,/\+10$/);await b.onclick();await b.onclick();assert.deepEqual(eaten,["roast"]);
  const none=make();renderMealView(none,{snapshot:s(95,{}),language,result:{flame:"eat",dish:"roast",energy:10}});assert.match(none.children[0].children[1].children[0].textContent,/^✓ .*\+10/);assert.equal(none.children[0].children[1].children.length,2);
 }
});

test("the shop shows five healing potions by level; the backpack also keeps the former one",async()=>{
 const own={health_small:2,health_medium:0,health_large:0,health_great:0,health_imperial:0};
 const s=(level,extra={})=>({character:{level,health:10,maxHealth:190,energy:100,maxEnergy:100,serverTime:0},wallet:{gold:10000},potions:{health:1,energy:0},wilds:{run:null,mend:5000000,remedies:own},...extra});
 const ids=o=>o.map(p=>p.id.replace("health_",""));
 assert.deepEqual(ids(potionOptions(s(10),"buy")),["small","medium","large","great","imperial","energy"]);
 assert.deepEqual(potionOptions(s(10),"buy").map(p=>p.disabled),[false,false,false,true,true,false]);
 assert.deepEqual(ids(potionOptions(s(10),"use")),["small","medium","large","great","imperial","health","energy"]);
 assert.deepEqual(ids(potionOptions(s(10,{potions:{health:0,energy:0}}),"use")),["small","medium","large","great","imperial","energy"]);
 assert.deepEqual(potionOptions(s(10),"use").map(p=>p.disabled),[false,true,true,true,true,false,true]);
 // Whole again by the clock alone: nothing to drink.
 assert.equal(potionOptions(s(10),"use",5000000)[0].disabled,true);
 for(const language of ["ru","uk","en","fr","zh","ar"]){
  const calls=[],root=fixture();renderPotionView(root,{snapshot:s(10),mode:"use",language,result:{id:"health_small",action:"use",healed:20},onAction:(...a)=>calls.push(a)});
  const cards=root.children[0].children[1].children[0].children;
  assert.match(cards[0].children[2].textContent,/25/);assert.match(cards[0].children[3].textContent,/^✓ \+20/);assert.equal(new Set(cards.map(c=>c.children[1].textContent)).size,7);
  assert.equal(cards[0].children[0].children[0].src,"./assets/potions/small.webp");
  await cards[0].children[4].onclick();await cards[0].children[4].onclick();assert.deepEqual(calls,[["health_small","use"]]);
  const shop=fixture();renderPotionView(shop,{snapshot:s(10),mode:"buy",language,onAction(){}});
  assert.match(shop.children[0].children[1].children[0].children[3].children[4].textContent,/^🔒 .*20/);
 }
});
