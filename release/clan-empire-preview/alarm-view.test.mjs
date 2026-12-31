import test from "node:test";import assert from "node:assert/strict";
import {alarmWords,mayWrite,mountAlarm,mountHerald} from "./alarm-view.mjs";
function page(app,kept=new Map()){
 const node=()=>({hidden:true,checked:false,on:{},addEventListener(k,f){this.on[k]=f;}}),n={"alarm-row":node(),alarm:node(),"alarm-label":node(),"herald-row":node(),herald:node(),"herald-label":node()};
 return {n,kept,doc:{getElementById:id=>n[id]??null,querySelector:()=>null,body:{dataset:{view:"home"}},defaultView:{Telegram:{WebApp:app},localStorage:{getItem:k=>kept.get(k)??null,setItem:(k,v)=>kept.set(k,v)}}}};
}
const app=answer=>({isVersionAtLeast:()=>true,asked:0,requestWriteAccess(f){this.asked++;f(answer);}}),tick=()=>new Promise(r=>setImmediate(r));
const view=(bell,den=3,language="ru",state={})=>({snapshot:{lair:{founded:true,bell,buildings:[{id:"den",level:den}]}},state,language});
test("the words exist in every language",()=>{for(const l of ["ru","uk","en","fr","zh","ar"]){const w=alarmWords(l);assert.ok(w.palace&&w.label&&w.title&&w.yes&&w.no&&w.lines.length===2);}});
test("the question comes once, only to those who can be raided, and yes turns the messages on",async()=>{
 const tg=app(true),{doc,n,kept}=page(tg),sent=[],asks=[],timers=[];const make=()=>mountAlarm({doc,act:async c=>{sent.push(c);},ask:(_,o)=>asks.push(o),later:f=>timers.push(f)});
 let a=make();a.render(view("",2));assert.equal(timers.length,0);assert.equal(n["alarm-row"].hidden,false);
 a.render(view(""));a.render(view(""));assert.equal(timers.length,1);timers.pop()();assert.equal(asks.length,1);assert.equal(kept.size,1);
 asks[0].run();await tick();assert.equal(tg.asked,1);assert.deepEqual(sent,["bell:ru"]);
 a=make();a.render(view(""));assert.equal(timers.length,0,"not again on this phone");
 a.render({...view(""),snapshot:{lair:{founded:false}}});assert.equal(n["alarm-row"].hidden,true);
});
test("the switch asks Telegram first, turns off without asking and follows the language",async()=>{
 const tg=app(false),{doc,n}=page(tg),sent=[],timers=[],a=mountAlarm({doc,act:async c=>{sent.push(c);},ask(){},later:f=>timers.push(f)});
 a.render(view("",1));n.alarm.checked=true;n.alarm.on.change();await tick();assert.deepEqual(sent,[]);assert.equal(n.alarm.checked,false,"refused in Telegram");
 a.render(view("ru"));assert.equal(n.alarm.checked,true);n.alarm.checked=false;n.alarm.on.change();await tick();assert.deepEqual(sent,["bell:off"]);assert.equal(tg.asked,1);
 a.render(view("ru",3,"en"));a.render(view("ru",3,"en"));assert.equal(timers.length,1);timers[0]();await tick();assert.deepEqual(sent,["bell:off","bell:en"]);assert.equal(tg.asked,1);
 assert.equal(await mayWrite({isVersionAtLeast:()=>false,requestWriteAccess(){throw Error();}}),true);
 assert.equal(await mayWrite({isVersionAtLeast:()=>true,requestWriteAccess(){}},5),false,"no answer");
});
test("the messages about the palace are on until they are turned off, in the language of the game",async()=>{
 const tg=app(true),{doc,n}=page(tg),sent=[],timers=[],a=mountHerald({doc,act:async c=>{sent.push(c);},later:f=>timers.push(f)}),v=(herald,language="ru")=>({snapshot:{lair:{herald}},state:{},language});
 a.render({...v(),snapshot:{lair:{}}});assert.equal(n["herald-row"].hidden,true);a.render(v(""));assert.deepEqual([n["herald-row"].hidden,n.herald.checked,timers.length],[false,true,0]);
 n.herald.checked=false;n.herald.on.change();await tick();a.render(v("off","fr"));assert.deepEqual([sent,n.herald.checked,timers.length,tg.asked],[["herald:off"],false,0,0]);
 n.herald.checked=true;n.herald.on.change();await tick();assert.deepEqual([sent.at(-1),tg.asked],["herald:fr",1]);
 a.render(v("fr","uk"));a.render(v("fr","uk"));assert.equal(timers.length,1);timers[0]();await tick();assert.equal(sent.at(-1),"herald:uk");
});
