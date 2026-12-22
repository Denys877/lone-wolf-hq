import test from "node:test";
import assert from "node:assert/strict";
import {mountHuntPanel} from "../../release/clan-empire-preview/hunt-panel.mjs";
const doc={createElement:()=>({ownerDocument:doc,children:[],classList:{add(){}},append(...nodes){this.children.push(...nodes)},replaceChildren(...nodes){this.children=nodes},setAttribute(){},addEventListener(){}})};
test("mount reports restored pending state without sending a request",()=>{
 const notifications=[];
 const panel=mountHuntPanel({root:doc.createElement(),client:{hunt:async()=>assert.fail("no automatic replay")},language:()=>"ru",getCharacter:()=>({level:1}),pendingStorage:{read:()=>({enemyId:"forest_beast",requestId:"12345678-1234-4123-8123-123456789abc"})},onPending:value=>notifications.push(value)});
 assert.equal(panel.hasPending(),true);
 assert.deepEqual(notifications,[true]);
 panel.dispose();
});
