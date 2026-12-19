import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const scripts=["estate-catalog.js","estate-view.js","estate-read-client.js"].map(p=>readFileSync(new URL("../../js/"+p,import.meta.url),"utf8"));
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.textContent="";this.classList={contains:()=>true};}
 append(...nodes){this.children.push(...nodes);}
 replaceChildren(...nodes){this.children=nodes;}
 setAttribute(){}
}
function fixture(){
 const root=new Element("div"),profile=new Element("span"),contribution=new Element("p"),docEl=new Element("html");
 docEl.lang="ru";root.dataset.readEnabled="false";
 const calls=[];let now=100000;
 const window={confirm:()=>true,alert:()=>{},Telegram:{WebApp:{initData:"signed-test-identity"}},LWMultiSession:{start:async()=>({allowed:true}),credential:()=>"a".repeat(64)},addEventListener(){}};
 const document={documentElement:docEl,readyState:"complete",getElementById:id=>id==="lw-estates"?root:null,querySelector:selector=>selector==="[data-estate-fang-balance]"?profile:selector==="[data-estate-contributed]"?contribution:null,createElement:tag=>new Element(tag),addEventListener(){}};
 const snapshot={fang_balance:70,levels:{},costs:[{building_id:"alpha-throne",target_level:2,cost:30}]};
 const context=vm.createContext({window,document,MutationObserver:class{observe(){}},AbortController,crypto:{randomUUID:()=>"00000000-0000-4000-8000-000000000001"},setTimeout,clearTimeout,Date:{now:()=>now},fetch:async(url,init)=>{calls.push({url,init});return {ok:true,json:async()=>({ok:true,snapshot})};}});
 for(const source of scripts)vm.runInContext(source,context);
 for(const b of window.LWEstateCatalog)snapshot.levels[b.id]=1;
 return {root,profile,contribution,window,context,calls,snapshot,advance:()=>{now+=6000;},enable:()=>{root.dataset.readEnabled="true";}};
}
test("catalog contains eight buildings and forty distinct artwork paths",()=>{
 const f=fixture(),catalog=f.window.LWEstateCatalog;
 assert.equal(catalog.length,8);assert.equal(new Set(catalog.flatMap(b=>b.levels.map(l=>l.artwork))).size,40);
});
test("disabled rollout makes no request and no balance",async()=>{
 const f=fixture();assert.equal(await f.window.lwEstateRefresh(),false);assert.equal(f.calls.length,0);assert.equal(f.window.lwEstateBalance(),null);
});
test("validated snapshot renders balance, all buildings and price",async()=>{
 const f=fixture();f.enable();assert.equal(await f.window.lwEstateRefresh(),true);
 assert.equal(f.window.lwEstateBalance(),70);assert.equal(f.root.children[2].children.length,8);
 assert.match(f.profile.textContent,/70/);assert.match(f.root.children[2].children[0].children[3].textContent,/30/);
 assert.equal(f.calls.length,1);assert.equal(f.calls[0].init.headers["x-telegram-init-data"],"signed-test-identity");assert.equal(f.calls[0].init.body,undefined);
});
test("invalid snapshot clears existing balance and hides levels",()=>{
 const f=fixture();assert.equal(f.window.lwEstateApplyReadModel(f.snapshot),true);
 assert.equal(f.window.lwEstateApplyReadModel({...f.snapshot,fang_balance:-1}),false);
 assert.equal(f.window.lwEstateBalance(),null);assert.match(f.profile.textContent,/—/);
 assert.equal(f.root.children[2].children[0].children[2].hidden,true);
});
test("partial level map is rejected",()=>{
 const f=fixture();assert.equal(f.window.lwEstateApplyReadModel({...f.snapshot,levels:{"alpha-throne":1}}),false);
});
test("network failure clears previous balance",async()=>{
 const f=fixture();f.enable();await f.window.lwEstateRefresh();f.advance();f.context.fetch=async()=>{throw Error("offline");};
 assert.equal(await f.window.lwEstateRefresh(),false);assert.equal(f.window.lwEstateBalance(),null);
});
test("logout clears balance even inside refresh throttle",async()=>{
 const f=fixture();f.enable();await f.window.lwEstateRefresh();f.window.Telegram.WebApp.initData="";
 assert.equal(await f.window.lwEstateRefresh(),false);assert.equal(f.window.lwEstateBalance(),null);
});
test("concurrent refreshes share one network request",async()=>{
 const f=fixture();f.enable();const a=f.window.lwEstateRefresh(),b=f.window.lwEstateRefresh();assert.equal(a,b);await a;assert.equal(f.calls.length,1);
});
test("identity changed during response cannot display previous balance",async()=>{
 const f=fixture();f.enable();let resolve;const waiting=new Promise(r=>resolve=r);f.context.fetch=()=>waiting;
 const p=f.window.lwEstateRefresh();await new Promise(r=>setImmediate(r));f.window.Telegram.WebApp.initData="different-identity";resolve({ok:true,json:async()=>({ok:true,snapshot:f.snapshot})});
 assert.equal(await p,false);assert.equal(f.window.lwEstateBalance(),null);
});
test("disabled rollout clears a previously displayed balance",async()=>{
 const f=fixture();f.enable();await f.window.lwEstateRefresh();f.root.dataset.readEnabled="false";assert.equal(await f.window.lwEstateRefresh(),false);assert.equal(f.window.lwEstateBalance(),null);
});

test("construction button requires server permission and enabled rollout",()=>{
 const f=fixture();f.enable();f.root.dataset.upgradeEnabled="true";
 f.window.lwEstateApplyReadModel(f.snapshot);assert.equal(f.root.children[2].children[0].children.length,4);
 f.window.lwEstateApplyReadModel({...f.snapshot,can_upgrade:true});assert.equal(f.root.children[2].children[0].children[4].tag,"button");
 assert.equal(f.root.children[2].children[0].children[4].disabled,false);
 f.window.lwEstateApplyReadModel({...f.snapshot,can_upgrade:true,fang_balance:0});assert.equal(f.root.children[2].children[0].children[4].disabled,true);
});
test("cancelled purchase never sends a request",async()=>{
 const f=fixture();f.enable();f.root.dataset.upgradeEnabled="true";f.window.confirm=()=>false;
 assert.equal(await f.window.lwEstatePurchase("alpha-throne",1,30),false);assert.equal(f.calls.length,0);
});
test("successful purchase refreshes server balance instead of local debit",async()=>{
 const f=fixture();f.enable();f.root.dataset.upgradeEnabled="true";f.snapshot.can_upgrade=true;
 await f.window.lwEstateRefresh();
 let purchases=0;f.context.fetch=async(url,init)=>{
  if(url.endsWith("estate-upgrade")){purchases++;const body=JSON.parse(init.body);assert.equal(body.cost,30);assert.equal(body.event,"00000000-0000-4000-8000-000000000001");assert.equal(f.window.lwEstateBalance(),70);f.snapshot.fang_balance=40;f.snapshot.levels["alpha-throne"]=2;return {ok:true,json:async()=>({ok:true,level:2})};}
  return {ok:true,json:async()=>({ok:true,snapshot:f.snapshot})};
 };
 assert.equal(await f.window.lwEstatePurchase("alpha-throne",1,30),true);assert.equal(purchases,1);assert.equal(f.window.lwEstateBalance(),40);
});

test("treasury displays shared balance and own contributions without personal purchase",()=>{
 const f=fixture();f.enable();f.root.dataset.upgradeEnabled="true";
 assert.equal(f.window.lwEstateApplyReadModel({...f.snapshot,can_upgrade:true,treasury:{enabled:true,balance:50,contributed:20}}),true);
 assert.equal(f.root.children[2].className,"lw-estate-treasury");
 assert.match(f.root.children[2].children[1].textContent,/50/);
 assert.match(f.contribution.textContent,/20/);
 assert.equal(f.root.children[3].children[0].children.length,4);
 assert.equal(f.window.lwEstateBalance(),70);
});
test("disabled treasury clears own contribution and preserves personal wallet",()=>{
 const f=fixture();f.window.lwEstateApplyReadModel({...f.snapshot,treasury:{enabled:true,balance:50,contributed:20}});
 f.window.lwEstateApplyReadModel({...f.snapshot,treasury:{enabled:false}});
 assert.equal(f.window.lwEstateTreasury(),null);assert.equal(f.contribution.hidden,true);assert.equal(f.root.children.length,3);
});
test("malformed treasury fails closed",()=>{
 const f=fixture();assert.equal(f.window.lwEstateApplyReadModel({...f.snapshot,treasury:{enabled:true,balance:-1,contributed:20}}),false);
 assert.equal(f.window.lwEstateBalance(),null);assert.equal(f.window.lwEstateTreasury(),null);
});

test("treasury writes disabled until separately enabled",async()=>{
 const f=fixture();f.enable();f.snapshot.treasury={enabled:true,balance:50,contributed:20};await f.window.lwEstateRefresh();
 assert.equal(await f.window.lwEstateTreasurySubmit({action:"contribute",amount:10}),false);assert.equal(f.calls.length,1);
});
test("treasury contribution refreshes balances only after confirmed response",async()=>{
 const f=fixture();f.enable();f.root.dataset.treasuryWriteEnabled="true";f.snapshot.treasury={enabled:true,balance:50,contributed:20};await f.window.lwEstateRefresh();
 f.context.fetch=async(url,init)=>{if(url.endsWith("estate-treasury")){assert.equal(f.window.lwEstateBalance(),70);assert.equal(JSON.parse(init.body).amount,10);f.snapshot.fang_balance=60;f.snapshot.treasury={enabled:true,balance:60,contributed:30};return {ok:true,json:async()=>({ok:true,applied:true})};}return {ok:true,json:async()=>({ok:true,snapshot:f.snapshot})};};
 assert.equal(await f.window.lwEstateTreasurySubmit({action:"contribute",amount:10}),true);assert.equal(f.window.lwEstateBalance(),60);assert.equal(f.window.lwEstateTreasury().balance,60);
});
test("uncertain contribution retries same event even after balance changes",async()=>{
 const f=fixture();f.enable();f.root.dataset.treasuryWriteEnabled="true";f.snapshot.treasury={enabled:true,balance:50,contributed:20};await f.window.lwEstateRefresh();const events=[];
 f.context.fetch=async(url,init)=>{if(url.endsWith("estate-treasury")){events.push(JSON.parse(init.body).event);if(events.length===1){f.snapshot.fang_balance=0;f.snapshot.treasury={enabled:true,balance:120,contributed:90};throw Error("lost response");}return {ok:true,json:async()=>({ok:true,applied:false})};}return {ok:true,json:async()=>({ok:true,snapshot:f.snapshot})};};
 const input={action:"contribute",amount:70};assert.equal(await f.window.lwEstateTreasurySubmit(input),false);assert.equal(f.window.lwEstateBalance(),0);
 assert.equal(await f.window.lwEstateTreasurySubmit({action:"contribute",amount:1}),false);
 assert.equal(await f.window.lwEstateTreasurySubmit(f.window.lwEstateTreasuryRetry()),true);assert.equal(events.length,2);assert.equal(events[0],events[1]);
});
test("treasury spending button requires explicit server permission",()=>{
 const f=fixture();f.enable();f.root.dataset.treasuryWriteEnabled="true";f.snapshot.treasury={enabled:true,balance:50,contributed:20};
 f.window.lwEstateApplyReadModel(f.snapshot);assert.equal(f.root.children[3].children[0].children.length,4);
 f.window.lwEstateApplyReadModel({...f.snapshot,can_spend_treasury:true});assert.equal(f.root.children[3].children[0].children[4].disabled,false);
});

test("contribute all submits exact displayed balance only after confirmation",async()=>{
 const f=fixture();f.enable();f.root.dataset.treasuryWriteEnabled="true";f.snapshot.treasury={enabled:true,balance:50,contributed:20};await f.window.lwEstateRefresh();
 let sent=0;f.context.fetch=async(url,init)=>{if(url.endsWith("estate-treasury")){sent++;assert.equal(JSON.parse(init.body).amount,70);f.snapshot.fang_balance=0;f.snapshot.treasury={enabled:true,balance:120,contributed:90};return {ok:true,json:async()=>({ok:true,applied:true})};}return {ok:true,json:async()=>({ok:true,snapshot:f.snapshot})};};
 const all=()=>f.root.children[2].children.find(x=>x.textContent==="Отдать всё");
 assert.equal(all().disabled,false);f.window.confirm=()=>false;await all().onclick();assert.equal(sent,0);
 f.window.confirm=()=>true;await all().onclick();assert.equal(sent,1);assert.equal(f.window.lwEstateBalance(),0);assert.equal(all().disabled,true);
});
