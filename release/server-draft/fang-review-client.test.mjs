import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const script=readFileSync(new URL("../../js/fang-review.js",import.meta.url),"utf8");
const id="00000000-0000-4000-8000-000000000001";
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.disabled=false;this.textContent="";}
 append(...nodes){this.children.push(...nodes);}
 setAttribute(){}
}
function fixture(){
 const root=new Element("section"),parent=new Element("div"),calls=[];
 root.dataset.fangReviewEnabled="true";
 const window={confirm:()=>true,Telegram:{WebApp:{initData:"signed-test"}},LWMultiSession:{start:async()=>true,credential:()=>"a".repeat(64)}};
 const document={documentElement:{lang:"ru"},getElementById:()=>root,createElement:tag=>new Element(tag)};
 const context=vm.createContext({window,document,AbortController,setTimeout,clearTimeout,fetch:async(url,init)=>{calls.push({url,init});return {ok:true,json:async()=>({ok:true,awarded:true})};}});
 vm.runInContext(script,context);
 const mount=(source="single",report=id)=>window.lwMountFangReview(parent,source,report);
 return {root,parent,calls,window,context,mount,buttons:()=>parent.children[0].children.slice(0,2),status:()=>parent.children[0].children[2]};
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
