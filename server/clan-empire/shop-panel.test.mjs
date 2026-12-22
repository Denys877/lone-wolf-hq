import test from "node:test";
import assert from "node:assert/strict";
import {mountShopPanel} from "../../release/clan-empire-preview/shop-panel.mjs";
function fixture(){
 const doc={createElement(tag){return {tag,children:[],dataset:{},events:{},append(...nodes){this.children.push(...nodes);},replaceChildren(...nodes){this.children=nodes;},setAttribute(){},addEventListener(k,f){this.events[k]=f;}};}};
 const root=doc.createElement("root");root.ownerDocument=doc;
 let gold=500,items=[],account="a",calls=0;
 const entry={getState:()=>({phase:"ready",character:{gameId:account,level:10}}),hasSession:()=>true,wallet:{read:async()=>({gold})},inventory:{list:async()=>({items})},shop:{catalog:async()=>[{templateId:"weapon_common",minLevel:1,gold:100}],purchase:async()=>{calls++;gold-=100;items.push({equipped:false});}}};
 const walk=(n,tag)=>n.tag===tag?n:n.children.map(c=>walk(c,tag)).find(Boolean);
 return {root,entry,walk,switchAccount:()=>{account="b";},calls:()=>calls};
}
test("shop panel loads balance and disables old account callbacks",async()=>{
 const f=fixture(),panel=mountShopPanel({root:f.root,entry:f.entry});
 assert.equal(await panel.load(),true);
 const button=f.walk(f.root,"button");
 assert.equal(button.disabled,false);
 f.switchAccount();button.events.click();assert.equal(f.calls(),0);
 panel.dispose();assert.equal(f.root.children.length,0);
});
test("disposed shop panel rejects reload",async()=>{
 const f=fixture(),panel=mountShopPanel({root:f.root,entry:f.entry});
 panel.dispose();assert.throws(()=>panel.load(),/authentication_required/);
});

test("successful purchase refreshes displayed balance and backpack",async()=>{
 const f=fixture(),panel=mountShopPanel({root:f.root,entry:f.entry});
 await panel.load();
 f.walk(f.root,"button").events.click();
 // Drain the async controller, transport and snapshot promises.
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(f.calls(),1);
 assert.equal(f.root.children.find(n=>n.className==="shop-balance").textContent,"Золото: 400");
 assert.equal(f.walk(f.root,"button").disabled,false);
 panel.dispose();
});

test("language redraw does not trigger extra wallet or inventory refresh",async()=>{
 const f=fixture();let language="ru",reads=0,updates=0;
 const read=f.entry.wallet.read;f.entry.wallet.read=async()=>{reads++;return read();};
 const panel=mountShopPanel({root:f.root,entry:f.entry,language:()=>language,onSnapshot:()=>updates++});
 await panel.load();
 assert.equal(reads,1);assert.equal(updates,1);
 language="en";panel.redraw();
 assert.equal(f.root.children.find(n=>n.className==="shop-balance").textContent,"Gold: 500");
 assert.equal(reads,1);assert.equal(updates,1);
 panel.dispose();
});

test("ambiguous purchase retries with the same request ID",async()=>{
 const f=fixture(),ids=[];let attempts=0;
 f.entry.shop.purchase=async(template,id)=>{ids.push(id);if(++attempts===1)throw Error("service_unavailable");};
 const panel=mountShopPanel({root:f.root,entry:f.entry});
 await panel.load();
 f.walk(f.root,"button").events.click();
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(f.walk(f.root,"button").textContent,"Повторить покупку");
 f.walk(f.root,"button").events.click();
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(ids.length,2);assert.equal(ids[0],ids[1]);
 panel.dispose();
});
