import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const script=readFileSync(new URL("../../js/fang-review.js",import.meta.url),"utf8");
const id="00000000-0000-4000-8000-000000000001";
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.disabled=false;this.textContent="";}
 append(...nodes){this.children.push(...nodes);}
 replaceChildren(...nodes){this.children=nodes;}
 setAttribute(){}
}
function fixture(storage=new Map()){
 const root=new Element("section"),parent=new Element("div"),recovery=new Element("div"),calls=[];
 root.dataset.fangReviewEnabled="true";
 const window={localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},confirm:()=>true,Telegram:{WebApp:{initData:"user=%7B%22id%22%3A123%7D&hash=test"}},LWMultiSession:{start:async()=>true,credential:()=>"a".repeat(64)}};
 const document={documentElement:{lang:"ru"},readyState:"complete",getElementById:id=>id==="admin"?root:id==="lw-fang-recovery"?recovery:null,createElement:tag=>new Element(tag),addEventListener(){}};
 const context=vm.createContext({window,document,URLSearchParams,MutationObserver:class{observe(){}},AbortController,setTimeout,clearTimeout,fetch:async(url,init)=>{calls.push({url,init});return {ok:true,json:async()=>({ok:true,awarded:true})};}});
 vm.runInContext(script,context);
 const mount=(source="single",report=id)=>window.lwMountFangReview(parent,source,report);
 return {root,parent,recovery,calls,window,context,mount,buttons:()=>parent.children[0].children.slice(0,2),status:()=>parent.children[0].children[2]};
}
test("disabled rollout creates no controls or network request",()=>{const f=fixture();f.root.dataset.fangReviewEnabled="false";assert.equal(f.mount(),false);assert.equal(f.parent.children.length,0);assert.equal(f.calls.length,0);});
test("invalid report or source cannot mount",()=>{const f=fixture();assert.equal(f.mount("history"),false);assert.equal(f.mount("single","fake"),false);});
test("both supported report types mount independent reward controls",()=>{for(const source of ["single","compact"]){const f=fixture();assert.equal(f.mount(source),true);assert.equal(f.buttons().length,2);}});
test("cancelled confirmation never sends a request",async()=>{const f=fixture();f.mount();f.window.confirm=()=>false;await f.buttons()[0].onclick();assert.equal(f.calls.length,0);});
test("successful confirmation sends only source report kind and remains disabled",async()=>{const f=fixture();f.mount("compact");const [a,b]=f.buttons();await a.onclick();assert.equal(f.calls.length,1);assert.deepEqual(JSON.parse(f.calls[0].init.body),{source:"compact",report:id,kind:"unique"});assert.equal(a.disabled,true);assert.equal(b.disabled,false);a.disabled=false;await a.onclick();assert.equal(f.calls.length,1);await b.onclick();assert.equal(f.calls.length,2);assert.equal(JSON.parse(f.calls[1].init.body).kind,"joint");assert.equal(a.disabled,true);assert.equal(b.disabled,true);});
test("duplicate response is terminal without claiming new reward",async()=>{const f=fixture();f.mount();f.context.fetch=async()=>({ok:true,json:async()=>({ok:true,awarded:false})});await f.buttons()[0].onclick();assert.match(f.status().textContent,/Уже начислено/);assert.equal(f.buttons()[0].disabled,true);});
test("network failure allows safe retry",async()=>{const f=fixture();f.mount();f.context.fetch=async()=>{throw Error("offline");};await f.buttons()[0].onclick();assert.equal(f.buttons()[0].disabled,false);assert.match(f.status().textContent,/Не подтверждено/);});
test("parallel clicks are blocked while request is pending",async()=>{const f=fixture();f.mount();let resolve;let count=0;f.context.fetch=()=>{count++;return new Promise(r=>resolve=r);};const [a,b]=f.buttons();const p=a.onclick();await new Promise(r=>setImmediate(r));assert.equal(a.disabled,true);assert.equal(b.disabled,true);await b.onclick();assert.equal(count,1);resolve({ok:true,json:async()=>({ok:true,awarded:true})});await p;assert.equal(a.disabled,true);assert.equal(b.disabled,false);});
test("identity change during response cannot confirm UI reward",async()=>{const f=fixture();f.mount();f.context.fetch=async()=>{f.window.Telegram.WebApp.initData="different";return {ok:true,json:async()=>({ok:true,awarded:true})};};await f.buttons()[0].onclick();assert.equal(f.buttons()[0].disabled,false);assert.match(f.status().textContent,/Не подтверждено/);});
test("rollout disabled during response cannot confirm UI reward",async()=>{const f=fixture();f.mount();f.context.fetch=async()=>{f.root.dataset.fangReviewEnabled="false";return {ok:true,json:async()=>({ok:true,awarded:true})};};await f.buttons()[0].onclick();assert.match(f.status().textContent,/Не подтверждено/);});

test("lost reward response survives restart and retries exact confirmation",async()=>{
 const storage=new Map(),a=fixture(storage);a.mount("compact");a.context.fetch=async()=>{throw Error("lost");};await a.buttons()[1].onclick();
 assert.equal(storage.size,1);assert.deepEqual(JSON.parse([...storage.values()][0]),{source:"compact",report:id,kind:"joint"});assert.equal(a.recovery.hidden,false);
 const b=fixture(storage);b.window.Telegram.WebApp.initData="user=%7B%22id%22%3A123%7D&hash=new";b.window.lwFangRecoveryRender();
 assert.equal(b.recovery.hidden,false);assert.match(b.recovery.children[1].textContent,/совместный матч/);
 b.context.fetch=async(url,init)=>{b.calls.push({url,init});return {ok:true,json:async()=>({ok:true,awarded:false})};};
 await b.recovery.children[2].onclick();assert.equal(b.calls.length,1);assert.deepEqual(JSON.parse(b.calls[0].init.body),{source:"compact",report:id,kind:"joint"});assert.equal(storage.size,0);assert.match(b.recovery.children[0].textContent,/Уже начислено/);
});
test("another account cannot see or retry a saved confirmation",()=>{
 const storage=new Map([["lw:fang-review:pending:v1:123",JSON.stringify({source:"single",report:id,kind:"unique"})]]);
 const f=fixture(storage);f.window.Telegram.WebApp.initData="user=%7B%22id%22%3A456%7D";f.window.lwFangRecoveryRender();assert.equal(f.recovery.hidden,true);assert.equal(f.calls.length,0);
});
test("new reward cannot overwrite unresolved confirmation",async()=>{
 const f=fixture();f.mount();f.context.fetch=async()=>{throw Error("offline");};await f.buttons()[0].onclick();let sent=0;f.context.fetch=async()=>{sent++;return {ok:true,json:async()=>({ok:true,awarded:true})};};await f.buttons()[1].onclick();assert.equal(sent,0);assert.match(f.status().textContent,/предыдущее/);
});
test("storage failure prevents sending confirmation",async()=>{
 const f=fixture();f.mount();f.window.localStorage.setItem=()=>{throw Error("blocked");};await f.buttons()[0].onclick();assert.equal(f.calls.length,0);assert.match(f.status().textContent,/недоступно/);
});
test("discard only clears local record after explicit confirmation",async()=>{
 const storage=new Map(),f=fixture(storage);f.mount();f.context.fetch=async()=>{throw Error("offline");};await f.buttons()[0].onclick();f.window.confirm=()=>false;f.recovery.children[3].onclick();assert.equal(storage.size,1);f.window.confirm=()=>true;f.recovery.children[3].onclick();assert.equal(storage.size,0);assert.equal(f.recovery.hidden,true);
});

test("ineligible old report clears only its recovery and allows next reward",async()=>{
 const storage=new Map(),f=fixture(storage);f.mount("compact");
 f.context.fetch=async()=>({ok:false,status:409,json:async()=>({ok:false,error:"ineligible_report"})});
 await f.buttons()[0].onclick();assert.equal(storage.size,0);assert.equal(f.recovery.hidden,true);assert.match(f.status().textContent,/не подходит/);assert.equal(f.buttons()[0].disabled,true);
 f.context.fetch=async()=>({ok:true,status:200,json:async()=>({ok:true,awarded:true})});await f.buttons()[1].onclick();assert.match(f.status().textContent,/Награда начислена/);
});
test("saved old report resolves on retry without claiming a reward",async()=>{
 const storage=new Map([["lw:fang-review:pending:v1:123",JSON.stringify({source:"compact",report:id,kind:"unique"})]]);
 const f=fixture(storage);f.context.fetch=async()=>({ok:false,status:409,json:async()=>({ok:false,error:"ineligible_report"})});
 await f.recovery.children[2].onclick();assert.equal(storage.size,0);assert.match(f.recovery.children[0].textContent,/не подходит/);
});
test("temporary disabled policy or unknown conflict keeps recovery",async()=>{
 for(const error of ["rewards_disabled","unknown"]){const storage=new Map(),f=fixture(storage);f.mount();f.context.fetch=async()=>({ok:false,status:409,json:async()=>({ok:false,error})});await f.buttons()[0].onclick();assert.equal(storage.size,1);assert.equal(f.buttons()[0].disabled,false);}
});
test("definitive already-awarded and already-declined conflicts clear recovery",async()=>{
 for(const error of ["already_awarded","already_declined"]){const storage=new Map(),f=fixture(storage);f.mount();f.context.fetch=async()=>({ok:false,status:409,json:async()=>({ok:false,error})});await f.buttons()[0].onclick();assert.equal(storage.size,0);assert.equal(f.buttons()[0].disabled,true);}
});
