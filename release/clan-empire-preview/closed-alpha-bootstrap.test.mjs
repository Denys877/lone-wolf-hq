import test from "node:test";
import assert from "node:assert/strict";
import {bootClosedAlpha} from "./closed-alpha-bootstrap.mjs";
import {startIsolatedAlpha} from "./alpha-entry.mjs";
import {craftActions} from "./closed-alpha-craft.mjs";
import {RECIPES} from "../../server/clan-empire/crafting.mjs";
const origin="https://isolated.example",url=origin+"/clan-empire-test/config.json";
const proof="hash="+"a".repeat(64),telegram={initData:proof};
function fixtures(href=origin+"/clan-empire-test/"){
 const status={textContent:""},doc={location:new URL(href),getElementById:()=>status};
 return {doc,status};
}
function config(value,other={}){
 return {ok:true,url,headers:new Headers({"content-type":"application/json"}),json:async()=>value,...other};
}
test("isolated gate rejects disabled, alternate origin, HTTP, Supabase and other paths before network",async()=>{
 for(const [href,apiOrigin,enabled] of [[origin+"/clan-empire-test/",origin,false],[origin+"/clan-empire-test/","https://other.example",true],["http://isolated.example/clan-empire-test/","http://isolated.example",true],[origin+"/",origin,true],["https://project.supabase.co/clan-empire-test/","https://project.supabase.co",true]]){
  await assert.rejects(startIsolatedAlpha({doc:fixtures(href).doc,apiOrigin,enabled}),/alpha_disabled/);
 }
});
test("bootstrap refuses missing Telegram proof, malformed configuration and cross-origin responses",async()=>{
 for(const [href,t,r] of [[origin+"/",telegram,null],[origin+"/clan-empire-test/",{},null],[origin+"/clan-empire-test/",telegram,config({enabled:true,apiOrigin:"https://other.example"})],[origin+"/clan-empire-test/",telegram,config({enabled:false,apiOrigin:origin})],[origin+"/clan-empire-test/",telegram,config({enabled:true,apiOrigin:origin},{url:"https://other.example/config.json"})],[origin+"/clan-empire-test/",telegram,config({enabled:true,apiOrigin:origin,token:"bad"})]]){
  let called=0;
  assert.equal(await bootClosedAlpha({doc:fixtures(href).doc,telegram:t,fetchImpl:async()=>{called++;return r;},start:()=>{throw Error("must not start");}}),null);
  assert.equal(called,r?1:0);
 }
});
test("only same-origin server config enables signed Telegram login; no credential leaves origin",async()=>{
 let calls=[];let options;
 const handle={getState:()=>({phase:"ready"})};
 const result=await bootClosedAlpha({doc:fixtures().doc,telegram,fetchImpl:async(u,o)=>{calls.push([u,o]);return config({enabled:true,apiOrigin:origin});},start:async o=>{options=o;return handle;}});
 assert.equal(result,handle);assert.equal(options.apiOrigin,origin);assert.equal(options.getTelegramProof(),proof);
 assert.equal(calls[0][0],url);assert.equal(calls[0][1].cache,"no-store");assert.equal(calls[0][1].body,undefined);
 assert.throws(()=>options.fetchImpl("https://other.example/v1/session/login",{}),/alpha_disabled/);
 assert.throws(()=>options.fetchImpl(origin+"/other",{}),/alpha_disabled/);
 await options.fetchImpl(origin+"/v1/session/login",{credentials:"include",redirect:"follow"});
 assert.equal(calls[1][1].credentials,"omit");assert.equal(calls[1][1].redirect,"error");
});
test("basic craft hints match exact server recipe costs; v2 balances alone control eligibility",()=>{
 const recipes=RECIPES.filter(r=>r.rarity==="common");
 const snap={version:2,character:{level:1},materials:{hide:100,bone:100,fang:100},inventory:{items:[]}};
 for(const lang of ["ru","uk","en"]){
  const list=craftActions(snap,lang);assert.equal(list.length,recipes.length);
  for(const recipe of recipes){
   const action=list.find(x=>x.args[0]===recipe.id);assert.equal(action.disabled,false);
   const stock={...snap.materials,...recipe.cost};
   const check=m=>craftActions({...snap,materials:m},lang).find(x=>x.args[0]===recipe.id);
   assert.equal(check(stock).disabled,false);
   for(const [k,n] of Object.entries(recipe.cost))assert.equal(check({...stock,[k]:n-1}).disabled,true);
  }
  assert.ok(craftActions({...snap,inventory:{items:Array.from({length:20},()=>({equipped:false}))}},lang).every(x=>x.disabled));
 }
 assert.deepEqual(craftActions({...snap,version:1}),[]);
});
