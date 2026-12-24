import test from "node:test";
import assert from "node:assert/strict";
import {sectionDisclosure,usesSectionDisclosures} from "./inventory-view.mjs";
const element=tag=>({tag,children:[],dataset:{},open:false,append(...nodes){this.children.push(...nodes);},replaceChildren(...nodes){this.children=nodes;}});
function root(closedAlpha=true){
 const node=element("section");
 node.ownerDocument={body:{classList:{contains:cls=>closedAlpha&&cls==="closed-alpha"}},createElement:element};
 return node;
}
test("native sections start collapsed and restore only their own state after rerender",()=>{
 const inventory=root(),shop=root();
 assert.equal(usesSectionDisclosures(inventory),true);
 assert.equal(usesSectionDisclosures(root(false)),false);
 const gear=sectionDisclosure(inventory,"inventory","Inventory");
 const bag=sectionDisclosure(inventory,"backpack","Backpack 0/20");
 sectionDisclosure(shop,"shop","Shop");
 assert.deepEqual(inventory.children.map(d=>[d.tag,d.open,d.children[0].tag,d.children[0].textContent]),[["details",false,"summary","Inventory"],["details",false,"summary","Backpack 0/20"]]);
 assert.equal(gear,inventory.children[0].children[1]);
 assert.equal(bag,inventory.children[1].children[1]);
 inventory.children[1].open=true;
 inventory.replaceChildren();shop.replaceChildren();
 sectionDisclosure(inventory,"inventory","Инвентарь");
 sectionDisclosure(inventory,"backpack","Рюкзак 1/20");
 sectionDisclosure(shop,"shop","Магазин");
 assert.deepEqual(inventory.children.map(d=>[d.open,d.children[0].textContent]),[[false,"Инвентарь"],[true,"Рюкзак 1/20"]]);
 assert.equal(shop.children[0].open,false);
 inventory.children[1].open=false;
 inventory.replaceChildren();
 sectionDisclosure(inventory,"backpack","Рюкзак 1/20");
 assert.equal(inventory.children[0].open,false);
});
