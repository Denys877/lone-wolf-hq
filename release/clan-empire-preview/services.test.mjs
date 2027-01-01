import test from "node:test";
import assert from "node:assert/strict";
import {access,readFile} from "node:fs/promises";
import {serviceWords,calmText} from "./services.mjs";
import {PRICES,MOVE_CALM} from "../../server/clan-empire/prices.mjs";
import {parseWildCommand} from "./wild-client.mjs";
test("four services have a price on the server, words in three languages and a picture",async()=>{
 assert.deepEqual(PRICES,{name:2,form:2,clan:3,move:5});
 const keys=Object.keys(serviceWords("ru")).sort();
 for(const l of ["uk","en"]){assert.deepEqual(Object.keys(serviceWords(l)).sort(),keys);assert.ok(Object.values(serviceWords(l)).every(Boolean));}
 assert.match(calmText("ru",MOVE_CALM),/через 8 ч\.$/);
 await access(new URL("./assets/scenes/move.webp",import.meta.url));
 // The page never carries a price of its own.
 assert.doesNotMatch(await readFile(new URL("./services.mjs",import.meta.url),"utf8"),/price\s*=\s*\d|\d\s*💎/u);
});
test("the longest name fits the journal and the command",()=>{
 const command="wild:hero:n2."+"𠮷".repeat(32);
 assert.equal(parseWildCommand(command).arg,command.slice(10));assert.ok(command.length<=96);
});
test("speed order steps by one, stays in budget and sends the displayed price once",async()=>{
 const {openSpeed}=await import("./services.mjs"),orders=[];
 const doc={createElement(tag){return {tag,children:[],append(n){this.children.push(n);},setAttribute(){},addEventListener(){},showModal(){},close(){}};}};
 doc.body=doc.createElement("body");
 const snapshot={wallet:{crystals:7},lair:{prices:{speed:{hornm:[1,2]}},haste:{hornm:4}}};
 openSpeed(doc,"hornm",{snapshot,language:"ru",run:x=>orders.push(x)});
 const dialog=doc.body.children[0],row=dialog.children[3],yes=dialog.children.at(-1),[minus,count,plus]=row.children;
 assert.match(dialog.children[0].textContent,/Волчий рог.*30 мин/);
 assert.equal(minus.disabled,true);plus.onclick();plus.onclick();plus.onclick();
 assert.equal(count.textContent,"3");assert.equal(plus.disabled,true);
 minus.onclick();assert.equal(count.textContent,"2");assert.match(yes.textContent,/4.*💎/);
 await new Promise(resolve=>setTimeout(resolve,510));yes.onclick();yes.onclick();
 assert.deepEqual(orders,["buy:hornm.2:4"]);
});
test("Services sells all nine speed-ups with the shop order dialog, without duplicating them in resources",async()=>{
 const {renderServices,renderGoods}=await import("./services.mjs");
 const {SPEED}=await import("../../server/clan-empire/prices.mjs");
 const doc={createElement(tag){return {tag,ownerDocument:doc,dataset:{},children:[],append(...nodes){for(const node of nodes){node.parentElement=this;this.children.push(node);}},prepend(){},setAttribute(){},addEventListener(){},showModal(){},close(){}};}};
 doc.body=doc.createElement("body");
 const all=n=>[n,...n.children.flatMap(all)],orders=[];
 const snapshot={character:{},inventory:{items:[]},wallet:{crystals:10},lair:{prices:{speed:SPEED,goods:{}},haste:{hornm:4},dust:{q:99}}};
 for(const language of ["ru","uk","en","ar","zh","fr"]){
  const root=doc.createElement("div"),options={snapshot,language,state:{},onBuy:x=>orders.push(x)};
  renderServices(root,options);renderGoods(root,{...options,run:options.onBuy});
  const [services,goods]=root.children.map(all);
  assert.ok(services.some(n=>n.textContent==="⏩ "+serviceWords(language).speedTitle));
  const buttons=services.filter(n=>n.dataset.service);
  assert.equal(buttons.length,9);
  assert.deepEqual(goods.filter(n=>n.dataset.goods).map(n=>n.dataset.goods),["rain"]);
  for(const b of buttons){
   assert.equal(b.children[1].textContent,SPEED[b.dataset.service][1]+" 💎");
   assert.equal(b.disabled,b.dataset.service==="dustquarter");
  }
  if(language==="ru")buttons.find(n=>n.dataset.service==="hornm").onclick();
 }
 const dialog=doc.body.children[0];dialog.children[3].children[2].onclick();
 await new Promise(resolve=>setTimeout(resolve,510));dialog.children.at(-1).onclick();
 assert.deepEqual(orders,["buy:hornm.2:4"]);
});
