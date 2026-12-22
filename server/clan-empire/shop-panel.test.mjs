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
