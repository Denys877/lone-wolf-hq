import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const script=readFileSync(new URL("../../js/fang-queue.js",import.meta.url),"utf8");
const id="71000000-0000-4000-8000-000000000001";
class Element{constructor(tag){this.tag=tag;this.children=[];this.dataset={};}append(...n){this.children.push(...n);}replaceChildren(...n){this.children=n;}}
function fixture(enabled=true){
 const admin=new Element("section"),root=new Element("div"),calls=[],decisions=[],events={};
 admin.dataset.fangReviewEnabled=String(enabled);
 const q={unique_amount:5,joint_amount:10,has_more:false,reports:[{source:"single",report:id,member_name:"Wolf",created_at:"2026-12-19T10:00:00Z",unique_status:"awarded",joint_status:"pending"}]};
 const window={Telegram:{WebApp:{initData:"signed"}},LWMultiSession:{start:async()=>true,credential:()=>"a".repeat(64)},lwFangQueueDecide:async x=>{decisions.push(JSON.parse(JSON.stringify(x)));q.reports=[];return {done:true};}};
 const document={readyState:"complete",documentElement:{lang:"ru"},getElementById:id=>id==="admin"?admin:id==="lw-fang-queue"?root:null,createElement:t=>new Element(t),addEventListener:(n,fn)=>events[n]=fn};
 const context=vm.createContext({window,document,MutationObserver:class{observe(){}},AbortController,setTimeout,clearTimeout,fetch:async(url,init)=>{calls.push(JSON.parse(init.body));return {ok:true,json:async()=>({ok:true,queue:q})};}});
 vm.runInContext(script,context);
 return {admin,root,calls,decisions,events,window,context,q,load:()=>root.children[1].onclick()};
}
test("disabled rollout hides queue and makes no requests",()=>{const f=fixture(false);assert.equal(f.root.hidden,true);assert.equal(f.calls.length,0);});
test("queue displays pending decision only and refreshes after decline",async()=>{
 const f=fixture();await f.load();assert.deepEqual(f.calls,[{action:"queue"}]);const card=f.root.children[2];assert.equal(card.children[0].textContent,"Wolf");assert.equal(card.children[2].children.length,1);assert.equal(card.children[3].children.length,3);
 await card.children[3].children[2].onclick();assert.deepEqual(f.decisions,[{source:"single",report:id,kind:"decline_joint"}]);assert.equal(f.calls.length,2);assert.match(f.root.children[2].textContent,/Нет отчётов/);
});
test("stale cards cannot submit after visibility reset or identity change",async()=>{
 const f=fixture();await f.load();const b=f.root.children[2].children[3].children[1];f.events.visibilitychange();await b.onclick();assert.equal(f.decisions.length,0);
 await f.load();const c=f.root.children[2].children[3].children[1];f.window.Telegram.WebApp.initData="different";await c.onclick();assert.equal(f.decisions.length,0);
});
test("network failure displays unavailable without decisions",async()=>{const f=fixture();f.context.fetch=async()=>{throw Error("offline");};await f.load();assert.match(f.root.children[2].textContent,/недоступна/);assert.equal(f.decisions.length,0);});
