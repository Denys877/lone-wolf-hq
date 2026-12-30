import test from "node:test";
import assert from "node:assert/strict";
import {read} from "./live-files.mjs";
import {FILES,STEPS,words} from "./splash.mjs";
import {failureCause} from "./closed-alpha-bootstrap.mjs";
test("the bar counts exactly the files the start needs",async()=>{
 const seen=new Set(),walk=async name=>{
  if(seen.has(name))return;seen.add(name);
  const text=await read(name),at=new URL(name,"https://x/");
  for(const [,from] of text.matchAll(/(?:^|\n)\s*(?:import|export)\s*(?:[^"';]*?from\s*)?"(\.[^"]+)"/g))await walk(new URL(from,at).pathname.slice(1));
 };
 await walk("closed-alpha-bootstrap.mjs");
 assert.ok(seen.has("splash.mjs"));assert.equal(FILES,seen.size);
});
test("every step moves the bar forward and only the ready game fills it",()=>{
 const shares=Object.values(STEPS);assert.deepEqual(shares,[...shares].sort((a,b)=>a-b));
 assert.equal(STEPS.ready,1);assert.equal(shares.filter(v=>v>=1).length,1);
 const keys=Object.keys(words.ru);for(const l of ["ru","uk","en","fr","zh","ar"]){assert.deepEqual(Object.keys(words[l]),keys);assert.ok(Object.values(words[l]).every(Boolean));}
});
test("the picture comes first: nothing blocks it and the settings stay the same single ones",async()=>{
 const html=await read("closed-alpha.html"),at=s=>{const i=html.indexOf(s);assert.ok(i>0,s);return i;};
 assert.ok(at('id="splash"')<at("splash.mjs")&&at("splash.mjs")<at("character.css")&&at("character.css")<at("telegram-web-app.js")&&at("telegram-web-app.js")<at("<main>"));
 assert.equal(html.slice(0,at("<body")).match(/<script|rel="stylesheet"/g).length,1);
 for(const id of ["lang","music","effects","online","alpha-status","game-fullscreen","gameid"])assert.equal(html.split(`id="${id}"`).length,2,id);
});
test("a failure is named by its real cause",()=>{
 const is=(code,cause,o)=>assert.equal(failureCause(code,o),cause,code);
 is("LOGIN-NETWORK-SERVICE","offline",{online:false});is("LOGIN-NETWORK-SERVICE","timeout",{late:true});is("LOGIN-503-SERVICE","server");
 is("LOGIN-401-AUTH","auth");is("LOGIN-429-RATE","rate");is("CHARACTER-503-SERVICE","player");is("SNAPSHOT-200-EMPTY","wolf");is("CONFIG-NETWORK-SERVICE","server");
});
