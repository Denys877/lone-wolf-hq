import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const script=readFileSync(new URL("../../js/command.js",import.meta.url),"utf8");
class El{
 constructor(tag){this.tag=tag;this.children=[];this.style={};this.textContent="";this.value="";this.dataset={};}
 append(...n){this.children.push(...n);if(this.tag==="select"&&!this.value)this.value=this.children[0]?.value??"";}
 prepend(...n){this.children.unshift(...n);}
 replaceChildren(...n){this.children=n;}
 setAttribute(){} remove(){}
 get selectedOptions(){return this.children.filter(o=>o.value===this.value);}
 all(){return this.children.flatMap(c=>[c,...(c.all?.()??[])]);}
}
let serial=0;
function app(storage,fetch,{memberId=1,blocked=false}={}){
 const panel=new El("div"),status=new El("p"),sent=[],alerts=[];
 const ctx=vm.createContext({console,JSON,setTimeout(){},alert:m=>alerts.push(m),confirm:()=>true,show(){},load:async()=>{},busy:false,api:"https://api.test",
  crypto:{randomUUID:()=>"00000000-0000-4000-8000-"+String(++serial).padStart(12,"0")},
  localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>{if(blocked)throw Error("blocked");storage.set(k,v);},removeItem:k=>storage.delete(k)},
  document:{createElement:t=>new El(t),getElementById:id=>id==="command-panel"?panel:status,body:new El("body")},window:{},tg:{initData:"secret-init-data"},
  tr:ru=>ru,rankTitle:r=>r,lwDisplayRank:m=>m.rank,awardTitle:k=>k,awardKinds:[["x","x","x"]],
  state:{me:{id:memberId,rank:"ALPHA"},members:[{id:5,name:"Wolf",rank:"RECRUE",points:0}],archive:[],awards:[]},
  fetch:async(u,o)=>{sent.push(JSON.parse(o.body).command);return fetch(sent.length);}});
 vm.runInContext(script,ctx);ctx.renderCommand();
 const button=text=>panel.all().find(n=>n.tag==="button"&&n.textContent===text);
 const submit=async delta=>{const [d,r]=panel.all().filter(n=>n.tag==="input");d.value=String(delta);r.value="Турнир";await button("Подтвердить операцию").onclick();};
 return {panel,status,sent,alerts,button,submit};
}
const ok=async()=>({ok:true,status:200,json:async()=>({ok:true})});
const lost=async()=>{throw Error("network");};
const settle=()=>new Promise(r=>setImmediate(r));
test("command with a lost response keeps its request ID after restart",async()=>{
 const storage=new Map(),a=app(storage,lost);await a.submit(100);
 assert.equal(storage.size,1);assert.ok(![...storage.values()][0].includes("secret"));
 const b=app(storage,ok);
 await b.submit(200);assert.equal(b.sent.length,0);assert.equal(b.alerts.length,1);
 b.button("Повторить безопасно").onclick();await settle();
 assert.deepEqual(b.sent,a.sent);assert.equal(storage.size,0);
});
test("confirmed and rejected commands leave nothing to recover; a new one gets a new ID",async()=>{
 const storage=new Map(),a=app(storage,ok);await a.submit(100);await a.submit(100);
 assert.notEqual(a.sent[0].request_id,a.sent[1].request_id);assert.equal(storage.size,0);
 const b=app(storage,async()=>({ok:false,status:403,json:async()=>({error:"forbidden"})}));await b.submit(100);assert.equal(storage.size,0);
});
test("recovery is member scoped, ignores damaged records and can be dismissed",async()=>{
 const storage=new Map();await app(storage,lost).submit(100);
 assert.equal(app(storage,ok,{memberId:2}).button("Повторить безопасно"),undefined);
 const c=app(storage,ok);c.button("Забыть операцию").onclick();assert.equal(storage.size,0);assert.equal(c.button("Повторить безопасно"),undefined);
 storage.set("lw:command:pending:v1:1","{broken");assert.equal(app(storage,ok).button("Повторить безопасно"),undefined);
});
test("command is not sent when its ID cannot be stored",async()=>{
 const a=app(new Map(),ok,{blocked:true});await a.submit(100);assert.equal(a.sent.length,0);assert.equal(a.alerts.length,1);
});
