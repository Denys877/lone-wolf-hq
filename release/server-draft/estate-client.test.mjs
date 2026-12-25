import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const scripts=["estate-catalog.js","profile-cosmetics.js","estate-view.js","estate-read-client.js"].map(p=>readFileSync(new URL("../../js/"+p,import.meta.url),"utf8"));
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.textContent="";this.classList={contains:()=>true};}
 append(...nodes){this.children.push(...nodes);}
 replaceChildren(...nodes){this.children=nodes;}
 setAttribute(){}
}
function fixture(storage=new Map()){
 const root=new Element("div"),profile=new Element("span"),contribution=new Element("p"),cosmetics=new Element("div"),docEl=new Element("html");
 docEl.lang="ru";root.dataset.readEnabled="false";
 const calls=[];let now=100000;
 const window={localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},confirm:()=>true,alert:()=>{},Telegram:{WebApp:{initData:"user=%7B%22id%22%3A123%7D&hash=test"}},LWMultiSession:{start:async()=>({allowed:true}),credential:()=>"a".repeat(64)},addEventListener(){}};
 const document={documentElement:docEl,readyState:"complete",getElementById:id=>id==="lw-estates"?root:id==="lw-profile-cosmetics"?cosmetics:null,querySelector:selector=>selector==="[data-estate-fang-balance]"?profile:selector==="[data-estate-contributed]"?contribution:null,createElement:tag=>new Element(tag),addEventListener(){}};
 const snapshot={fang_balance:70,levels:{},costs:[{building_id:"alpha-throne",target_level:2,cost:30}]};
 const context=vm.createContext({window,document,MutationObserver:class{observe(){}},AbortController,URLSearchParams,crypto:{randomUUID:()=>"00000000-0000-4000-8000-000000000001"},setTimeout,clearTimeout,Date:{now:()=>now},fetch:async(url,init)=>{calls.push({url,init});return {ok:true,json:async()=>({ok:true,snapshot})};}});
 for(const source of scripts)vm.runInContext(source,context);
 for(const b of window.LWEstateCatalog)snapshot.levels[b.id]=1;
 return {root,profile,contribution,cosmetics,window,context,calls,snapshot,advance:()=>{now+=6000;},enable:()=>{root.dataset.readEnabled="true";}};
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
 assert.equal(f.calls.length,1);assert.equal(f.calls[0].init.headers["x-telegram-init-data"],"user=%7B%22id%22%3A123%7D&hash=test");assert.equal(f.calls[0].init.body,undefined);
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
 f.window.lwEstateApplyReadModel(f.snapshot);assert.equal(f.root.children[2].children[0].children.length,5);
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
 assert.equal(f.root.children[3].children[0].children.length,5);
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
 f.window.lwEstateApplyReadModel(f.snapshot);assert.equal(f.root.children[3].children[0].children.length,5);
 f.window.lwEstateApplyReadModel({...f.snapshot,can_spend_treasury:true});assert.equal(f.root.children[3].children[0].children[4].disabled,false);
});

test("contribute all submits exact displayed balance only after confirmation",async()=>{
 const f=fixture();f.enable();f.root.dataset.treasuryWriteEnabled="true";f.snapshot.treasury={enabled:true,balance:50,contributed:20};await f.window.lwEstateRefresh();
 let sent=0;f.context.fetch=async(url,init)=>{if(url.endsWith("estate-treasury")){sent++;assert.equal(JSON.parse(init.body).amount,70);f.snapshot.fang_balance=0;f.snapshot.treasury={enabled:true,balance:120,contributed:90};return {ok:true,json:async()=>({ok:true,applied:true})};}return {ok:true,json:async()=>({ok:true,snapshot:f.snapshot})};};
 const all=()=>f.root.children[2].children.find(x=>x.textContent==="Отдать всё");
 assert.equal(all().disabled,false);f.window.confirm=()=>false;await all().onclick();assert.equal(sent,0);
 f.window.confirm=()=>true;await all().onclick();assert.equal(sent,1);assert.equal(f.window.lwEstateBalance(),0);assert.equal(all().disabled,true);
});

function shopFixture(storage){
 const f=fixture(storage);f.enable();f.cosmetics.dataset.enabled="true";f.cosmetics.dataset.writeEnabled="true";
 f.snapshot.cosmetics={enabled:true,catalog:[{item_id:"frame-bronze",category:"frame",cost:25,available:true}],owned:[],equipped:{}};
 return f;
}
test("cosmetic purchase confirms and refreshes without optimistic debit",async()=>{
 const f=shopFixture();await f.window.lwEstateRefresh();let sent=0;
 f.context.fetch=async(url,init)=>{if(url.endsWith("profile-cosmetics")){sent++;assert.equal(f.window.lwEstateBalance(),70);assert.equal(JSON.parse(init.body).cost,25);f.snapshot.fang_balance=45;f.snapshot.cosmetics.owned=["frame-bronze"];return {ok:true,json:async()=>({ok:true,applied:true})};}return {ok:true,json:async()=>({ok:true,snapshot:f.snapshot})};};
 const buy={action:"buy",item:"frame-bronze",cost:25};
 f.window.confirm=()=>false;assert.equal(await f.window.lwCosmeticsSubmit(buy),false);assert.equal(sent,0);
 f.window.confirm=()=>true;assert.equal(await f.window.lwCosmeticsSubmit(buy),true);assert.equal(sent,1);assert.equal(f.window.lwEstateBalance(),45);
 assert.equal(await f.window.lwCosmeticsSubmit(buy),false);assert.equal(sent,1);
});
test("cosmetic writes require independent rollout flag",async()=>{
 const f=shopFixture();f.cosmetics.dataset.writeEnabled="false";await f.window.lwEstateRefresh();assert.equal(await f.window.lwCosmeticsSubmit({action:"buy",item:"frame-bronze",cost:25}),false);assert.equal(f.calls.length,1);
});
test("equip and remove are free and only owned items allowed",async()=>{
 const f=shopFixture();f.snapshot.cosmetics.owned=["frame-bronze"];await f.window.lwEstateRefresh();let sent=0;
 f.context.fetch=async(url,init)=>{if(url.endsWith("profile-cosmetics")){sent++;const body=JSON.parse(init.body);assert.equal(body.cost,undefined);assert.equal(body.event,undefined);f.snapshot.cosmetics.equipped=body.item?{frame:body.item}:{};return {ok:true,json:async()=>({ok:true})};}return {ok:true,json:async()=>({ok:true,snapshot:f.snapshot})};};
 assert.equal(await f.window.lwCosmeticsSubmit({action:"equip",category:"frame",item:"frame-gold"}),false);
 assert.equal(await f.window.lwCosmeticsSubmit({action:"equip",category:"frame",item:"frame-bronze"}),true);
 assert.equal(await f.window.lwCosmeticsSubmit({action:"equip",category:"frame",item:null}),true);
 assert.equal(f.window.lwEstateBalance(),70);assert.equal(sent,2);
});
test("lost cosmetic purchase response retries same event",async()=>{
 const f=shopFixture();await f.window.lwEstateRefresh();const events=[];
 f.context.fetch=async(url,init)=>{if(url.endsWith("profile-cosmetics")){events.push(JSON.parse(init.body).event);if(events.length===1)throw Error("offline");f.snapshot.fang_balance=45;f.snapshot.cosmetics.owned=["frame-bronze"];return {ok:true,json:async()=>({ok:true,applied:true})};}return {ok:true,json:async()=>({ok:true,snapshot:f.snapshot})};};
 const buy={action:"buy",item:"frame-bronze",cost:25};assert.equal(await f.window.lwCosmeticsSubmit(buy),false);assert.equal(await f.window.lwCosmeticsSubmit(buy),true);assert.equal(events.length,2);assert.equal(events[0],events[1]);
});

test("treasury restart restores exact event with refreshed Telegram identity",async()=>{
 const storage=new Map(),a=fixture(storage);a.enable();a.root.dataset.treasuryWriteEnabled="true";a.snapshot.treasury={enabled:true,balance:0,contributed:0};await a.window.lwEstateRefresh();
 let event;a.context.fetch=async(url,init)=>{if(url.endsWith("estate-treasury")){event=JSON.parse(init.body).event;throw Error("lost");}return {ok:true,json:async()=>({ok:true,snapshot:a.snapshot})};};
 assert.equal(await a.window.lwEstateTreasurySubmit({action:"contribute",amount:70}),false);
 assert.equal(storage.size,1);assert.ok(![...storage.values()][0].includes("hash=test"));
 const b=fixture(storage);b.window.Telegram.WebApp.initData="user=%7B%22id%22%3A123%7D&hash=new";b.enable();b.root.dataset.treasuryWriteEnabled="true";b.snapshot.fang_balance=0;b.snapshot.treasury={enabled:true,balance:70,contributed:70};await b.window.lwEstateRefresh();
 assert.equal(b.window.lwEstateTreasuryRetry().amount,70);
 b.context.fetch=async(url,init)=>{if(url.endsWith("estate-treasury")){assert.equal(JSON.parse(init.body).event,event);return {ok:true,json:async()=>({ok:true,applied:false})};}return {ok:true,json:async()=>({ok:true,snapshot:b.snapshot})};};
 assert.equal(await b.window.lwEstateTreasurySubmit(b.window.lwEstateTreasuryRetry()),true);assert.equal(storage.size,0);
});
test("treasury recovery is isolated by Telegram account",()=>{
 const storage=new Map([["lw:treasury:pending:v1:123",JSON.stringify({input:{action:"contribute",amount:20},event:"00000000-0000-4000-8000-000000000001"})]]);
 const f=fixture(storage);f.window.Telegram.WebApp.initData="user=%7B%22id%22%3A456%7D";assert.equal(f.window.lwEstateTreasuryRetry(),null);
});
test("unavailable recovery storage prevents treasury debit",async()=>{
 const f=fixture();f.enable();f.root.dataset.treasuryWriteEnabled="true";f.snapshot.treasury={enabled:true,balance:0,contributed:0};await f.window.lwEstateRefresh();f.window.localStorage.setItem=()=>{throw Error("blocked");};
 assert.equal(await f.window.lwEstateTreasurySubmit({action:"contribute",amount:20}),false);assert.equal(f.calls.length,1);
});

test("cosmetic purchase survives restart after committed debit and lost response",async()=>{
 const storage=new Map(),a=shopFixture(storage);await a.window.lwEstateRefresh();
 let event;
 a.context.fetch=async(url,init)=>{if(url.endsWith("profile-cosmetics")){event=JSON.parse(init.body).event;throw Error("response lost");}return {ok:true,json:async()=>({ok:true,snapshot:a.snapshot})};};
 const buy={action:"buy",item:"frame-bronze",cost:25};
 assert.equal(await a.window.lwCosmeticsSubmit(buy),false);assert.equal(storage.size,1);
 assert.ok(![...storage.values()][0].includes("hash=test"));
 const b=shopFixture(storage);b.context.crypto.randomUUID=()=>"00000000-0000-4000-8000-000000000099";
 b.window.Telegram.WebApp.initData="user=%7B%22id%22%3A123%7D&hash=new";
 b.snapshot.fang_balance=0;b.snapshot.cosmetics.owned=["frame-bronze"];b.snapshot.cosmetics.catalog[0].cost=40;
 await b.window.lwEstateRefresh();
 assert.equal(b.window.lwCosmeticsRetry().cost,25);
 const panel=b.cosmetics.children.at(-1);assert.match(panel.children[1].textContent,/25/);
 assert.equal(panel.children[2].disabled,false);
 assert.equal(b.cosmetics.children.find(n=>n.className==="lw-cosmetic-grid").children[0].children[3].disabled,true);
 let sent=0;
 b.context.fetch=async(url,init)=>{if(url.endsWith("profile-cosmetics")){sent++;const body=JSON.parse(init.body);assert.equal(body.event,event);assert.equal(body.cost,25);return {ok:true,json:async()=>({ok:true,applied:false})};}return {ok:true,json:async()=>({ok:true,snapshot:b.snapshot})};};
 assert.equal(await b.window.lwCosmeticsSubmit({action:"equip",category:"frame",item:"frame-bronze"}),false);
 assert.equal(await panel.children[2].onclick(),true);assert.equal(sent,1);assert.equal(storage.size,0);assert.equal(b.window.lwCosmeticsRetry(),null);
});
test("cosmetic recovery is account scoped and malformed records are ignored",()=>{
 const storage=new Map([["lw:cosmetic:pending:v1:123",JSON.stringify({input:{action:"buy",item:"frame-bronze",cost:25},event:"00000000-0000-4000-8000-000000000001"})]]);
 const f=shopFixture(storage);f.window.Telegram.WebApp.initData="user=%7B%22id%22%3A456%7D";assert.equal(f.window.lwCosmeticsRetry(),null);
 f.window.Telegram.WebApp.initData="user=%7B%22id%22%3A123%7D";assert.equal(f.window.lwCosmeticsRetry().cost,25);
 storage.set("lw:cosmetic:pending:v1:123",JSON.stringify({input:{action:"buy",item:"rank-alpha",cost:1},event:"00000000-0000-4000-8000-000000000001"}));assert.equal(f.window.lwCosmeticsRetry(),null);
});
test("cosmetic purchase is not sent when recovery storage is unavailable",async()=>{
 const f=shopFixture();await f.window.lwEstateRefresh();f.window.localStorage.setItem=()=>{throw Error("blocked");};
 assert.equal(await f.window.lwCosmeticsSubmit({action:"buy",item:"frame-bronze",cost:25}),false);assert.equal(f.calls.length,1);
});

test("all eight buildings select each of their five authoritative level artworks",()=>{
 const f=fixture(),catalog=f.window.LWEstateCatalog;
 for(let level=1;level<=5;level++){
  const levels=Object.fromEntries(catalog.map(b=>[b.id,level]));
  assert.equal(f.window.lwEstateApplyReadModel({...f.snapshot,levels}),true);
  const cards=f.root.children[2].children;
  for(let i=0;i<8;i++){
   const frame=cards[i].children.at(-1),image=frame.children[0],placeholder=frame.children[1];
   assert.equal(frame.className,"lw-estate-art");assert.equal(frame.dataset.level,String(level));
   assert.equal(image.src,catalog[i].levels[level-1].artwork);assert.equal(frame.dataset.state,"loading");assert.equal(image.hidden,false);
   image.onload();assert.equal(image.hidden,false);assert.equal(placeholder.hidden,true);assert.equal(frame.dataset.state,"ready");
   image.onerror();assert.equal(image.hidden,true);assert.equal(placeholder.hidden,false);assert.equal(frame.dataset.state,"unavailable");
  }
 }
 f.window.lwEstateApplyReadModel(null);
 assert.ok(f.root.children[2].children.every(card=>!card.children.some(x=>x.className==="lw-estate-art")));
});
