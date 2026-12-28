import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {hearthWords,mountHearth} from "./camp-hearth.mjs";
test("every language has every line",()=>{
 for(const l of ["uk","en"])assert.deepEqual(Object.keys(hearthWords(l)),Object.keys(hearthWords("ru")));
});
test("the fire never goes out: no cold look, no clock and no button to light it",async()=>{
 const [scene,hearth,css]=await Promise.all(["camp-scene.mjs","camp-hearth.mjs","home.css"].map(f=>readFile(new URL("./"+f,import.meta.url),"utf8")));
 for(const text of [scene,hearth,css])assert.doesNotMatch(text,/camp-cold|camp-coals|--fire|ember-|getHours|\.warm\(/);
});
test("the card shows the fire and its offers, and a redraw keeps the buttons",()=>{
 const node=tag=>({tag,children:[],hidden:false,append(...n){this.children.push(...n);},replaceChildren(...n){this.children=n;},setAttribute(){}});
 const doc={hidden:false,addEventListener(){},removeEventListener(){},createElement:node},card=node("section");let inside=false,key="a";
 const offers={key:()=>key,inside:()=>inside,reset(){inside=false;},list:add=>add("button","story"),draw:add=>add("p","inside")};
 const h=mountHearth({doc,card,offers}),said=()=>card.children.map(n=>n.textContent);
 h.show("ru");assert.equal(card.hidden,true);
 h.open();assert.equal(card.hidden,false);assert.deepEqual(said(),["✕","У костра",hearthWords("ru").fire,"story"]);
 const b=card.children.at(-1);h.show("ru");assert.equal(card.children.at(-1),b);
 inside=true;key="b";h.draw();assert.deepEqual(said(),["✕","inside"]);
 card.children[0].onclick();assert.equal(card.hidden,true);h.hide();
});
