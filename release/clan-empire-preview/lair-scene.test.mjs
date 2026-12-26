import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {sceneMarkup,sceneNode} from "./lair-scene.mjs";
import {armyMessage} from "./army-view.mjs";
test("every combination of levels draws a clean, repeatable scene",()=>{
 const seen=new Set();
 for(let den=0;den<=10;den++)for(let other=0;other<=5;other++){
  const levels={den,sawmill:other,store:other,barracks:other},s=sceneMarkup(levels,other);
  assert.equal(s,sceneMarkup(levels,other));seen.add(s);
  assert.doesNotMatch(s,/NaN|undefined|style=|<script|<style|on\w+=/);
  for(const [,id] of s.matchAll(/url\(#([^)]+)\)/g))assert.ok(s.includes(`id="${id}"`),id);
  assert.equal((s.match(/<g[ >]/g)??[]).length,(s.match(/<\/g>/g)??[]).length);
 }
 assert.equal(seen.size,66);
 const camp=sceneMarkup({den:3,sawmill:3,store:3,barracks:3},3,["wind","granite","snarl","sage"]);
 assert.doesNotMatch(camp,/NaN|undefined/);assert.notEqual(camp,sceneMarkup({den:3,sawmill:3,store:3,barracks:3},3));
 assert.equal(sceneMarkup({den:1,sawmill:1,store:1,barracks:1},0,["toString"]),sceneMarkup({den:1,sawmill:1,store:1,barracks:1},0));
});
test("a redraw reuses the parsed picture until a level changes",()=>{
 let parsed=0;
 const root={ownerDocument:{importNode:n=>n,defaultView:{DOMParser:class{parseFromString(){parsed++;return {documentElement:{}};}}}}};
 const a=sceneNode(root,{den:1,sawmill:1,store:1,barracks:0},0);
 assert.equal(sceneNode(root,{den:1,sawmill:1,store:1,barracks:0},0),a);assert.equal(parsed,1);
 assert.notEqual(sceneNode(root,{den:2,sawmill:1,store:1,barracks:0},0),a);
});
test("every module the lair needs is served and the old section is gone",()=>{
 const gateway=readFileSync(new URL("../../server/clan-empire/render-alpha.mjs",import.meta.url),"utf8");
 for(const f of ["lair-view","lair-screen","lair-scene","army-view"])assert.ok(gateway.includes(f+".mjs"),f);
 assert.doesNotMatch(readFileSync(new URL("./closed-alpha.html",import.meta.url),"utf8"),/army-panel/);
});
test("barracks results are described in every language",()=>{
 for(const l of ["ru","uk","en"]){
  assert.match(armyMessage({command:"return",won:true,wounded:2,loot:{gold:5,wood:7,materials:{hide:1}}},l),/\+5.*\+7.*\+1.*2/);
  assert.doesNotMatch(armyMessage({command:"return",won:true,wounded:0,loot:{gold:5,wood:7,materials:{}},lead:"wind",xp:4,level:2,promoted:true},l)+armyMessage({command:"recruit:sage",hired:true},l),/undefined/);
  assert.equal(armyMessage({command:"rest",healed:3},l),"");assert.equal(armyMessage(null,l),"");
 }
});
