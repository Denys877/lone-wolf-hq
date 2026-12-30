import test from "node:test";
import assert from "node:assert/strict";
import {bootClosedAlpha,restoreLanguage,setupBackButton,setupInvite} from "./closed-alpha-bootstrap.mjs";
import {startIsolatedAlpha} from "./alpha-entry.mjs";
import {craftActions,craftMessage,renderCraftCards} from "./closed-alpha-craft.mjs";
import {RECIPES} from "../../server/clan-empire/crafting.mjs";
const origin="https://isolated.example",url=origin+"/clan-empire-test/config.json";
const proof="hash="+"a".repeat(64),telegram={initData:proof};
function fixtures(href=origin+"/clan-empire-test/"){
 const status={textContent:""},doc={location:new URL(href),getElementById:id=>id==="invite"?null:status};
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
 for(const lang of ["ru","uk","en","fr","zh","ar"]){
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

test("closed alpha entry reports only bounded stage and status, never raw errors, credentials, or responses",async()=>{
 const cases=[
  ["session/login",409,"authentication_required","LOGIN-409-AUTH"],
  ["session/login",401,"authentication_required","LOGIN-401-AUTH"],
  ["session/login",429,"rate_limited","LOGIN-429-RATE"],
  ["session/login",503,"service_unavailable","LOGIN-503-SERVICE"],
  ["session/login",200,"invalid_response","LOGIN-200-INVALID"],
  ["character/read",503,"service_unavailable","CHARACTER-503-SERVICE"],
  ["character/read",200,"invalid_response","CHARACTER-200-INVALID"],
  ["character/read",null,"service_unavailable","CHARACTER-NETWORK-SERVICE"],
  ["character/read",666,"secret raw exception","CHARACTER-UNKNOWN-UNKNOWN"]
 ];
 for(const [path,http,error,expected] of cases){
  const {doc,status}=fixtures();
  const result=await bootClosedAlpha({doc,telegram,fetchImpl:async u=>{
   if(u===url)return config({enabled:true,apiOrigin:origin});
   if(http===null)throw Error("secret raw network error");
   return {status:http,body:"secret server data"};
  },start:async o=>{
   try{await o.fetchImpl(origin+"/v1/"+path,{body:"secret proof"});}catch{}
   return {getState:()=>({phase:"error",error})};
  }});
  assert.equal(result.getState().phase,"error");
  assert.ok(status.textContent.endsWith(expected),status.textContent);
  assert.doesNotMatch(status.textContent,/secret|hash=/);
 }
});
test("successful closed alpha entry does not display a diagnostic or retry requests",async()=>{
 const {doc,status}=fixtures();
 let calls=0;
 const handle={getState:()=>({phase:"ready"})};
 assert.equal(await bootClosedAlpha({doc,telegram,fetchImpl:async u=>{
  calls++;return u===url?config({enabled:true,apiOrigin:origin}):{status:200};
 },start:async o=>{await o.fetchImpl(origin+"/v1/session/login",{});await o.fetchImpl(origin+"/v1/character/read",{});return handle;}}),handle);
 assert.equal(calls,3);
 assert.equal(status.textContent,"");
});
test("real bootstrap entry distinguishes rejected Telegram session from failed character read without retry",async()=>{
 for(const [loginStatus,readStatus,expected,callsExpected] of [
  [409,200,"LOGIN-409-AUTH",["config","login"]],
  [401,200,"LOGIN-401-AUTH",["config","login"]],
  [200,503,"CHARACTER-503-SERVICE",["config","login","read"]]
 ]){
  const status={textContent:""},lang={value:"ru",addEventListener(){},removeEventListener(){}};
  const doc={location:new URL(origin+"/clan-empire-test/"),getElementById:id=>id==="alpha-status"?status:id==="lang"?lang:{}};
  const calls=[];
  const h=await bootClosedAlpha({doc,telegram,fetchImpl:async u=>{
   if(u===url){calls.push("config");return config({enabled:true,apiOrigin:origin});}
   if(u===origin+"/v1/session/login"){
    calls.push("login");
    return new Response(JSON.stringify({session:{token:"b".repeat(43),expiresAt:"2099-01-01T00:00:00Z"}}),{status:loginStatus});
   }
   assert.equal(u,origin+"/v1/character/read");calls.push("read");
   return new Response(JSON.stringify({error:"private"}),{status:readStatus});
  }});
  assert.equal(h.getState().phase,"error");
  assert.ok(status.textContent.endsWith(expected),status.textContent);
  assert.deepEqual(calls,callsExpected);
  assert.doesNotMatch(status.textContent,/private|bbbb/);
 }
});
test("isolated departure during character read and failed entry release only the issued session",async()=>{
 for(const leaving of [true,false]){
  const win=new EventTarget(),status={},lang={value:"uk",addEventListener(){},removeEventListener(){}};
  const doc={defaultView:win,location:new URL(origin+"/clan-empire-test/"),getElementById:id=>id==="alpha-status"?status:id==="lang"?lang:{replaceChildren(){}}};
  const token="z".repeat(43),calls=[];
  const h=await bootClosedAlpha({doc,telegram,fetchImpl:async(u,o)=>{
   if(u===url)return config({enabled:true,apiOrigin:origin});
   const route=u.split("/").pop();
   calls.push([route,o.keepalive]);
   if(route==="login")return Response.json({session:{token,expiresAt:"2099-01-01T00:00:00Z"}});
   if(route==="logout"){
    calls.push([JSON.parse(o.body).proof===token,o.credentials,o.redirect]);
    return Response.json({ok:true});
   }
   win.dispatchEvent(Object.assign(new Event("pagehide"),{persisted:true}));
   calls.push(["cached"]);
   if(leaving)win.dispatchEvent(new Event("pagehide"));
   return Response.json({},{status:503});
  }});
  if(!leaving)assert.match(status.textContent,/CHARACTER-503-SERVICE$/);
  win.dispatchEvent(new Event("pagehide"));
  await h.close();
  assert.deepEqual(calls,[["login",false],["read",false],["cached"],["logout",true],[true,"omit","error"]]);
 }
});
test("language changes translate terminal entry errors without repeating login",async()=>{
 for(const configured of [true,false]){
  const lang=Object.assign(new EventTarget(),{value:"ru"}),status={};
  const doc={location:new URL(origin+"/clan-empire-test/"),getElementById:id=>id==="lang"?lang:status};
  let calls=0;
  await bootClosedAlpha({doc,telegram,fetchImpl:async u=>{
   calls++;
   return u===url?config({enabled:configured,apiOrigin:origin}):{status:409};
  },start:async o=>{
   await o.fetchImpl(origin+"/v1/session/login",{});
   return {getState:()=>({phase:"error",error:"authentication_required"})};
  }});
  for(const [value,prefix] of [["ru","Вход"],["uk","Вхід"],["en","Sign-in"]]){
   lang.value=value;lang.dispatchEvent(new Event("change"));
   assert.ok(status.textContent.startsWith(configured?prefix:({ru:"Закрытая",uk:"Закрита",en:"Closed"})[value]));
   if(configured)assert.match(status.textContent,/LOGIN-409-AUTH$/);
  }
  assert.equal(calls,configured?2:1);
 }
});
test("only bounded login conflicts display a cause and wait, without retry",async()=>{
 for(const [reason,minutes,expected] of [["ACTIVE",480,"480 мин. LOGIN-409-AUTH-ACTIVE"],["WINDOW",10,"10 мин. LOGIN-409-AUTH-WINDOW"],["REPLAY",null,"LOGIN-409-AUTH-REPLAY"],["ACTIVE",999,"LOGIN-409-AUTH"],["secret",1,"LOGIN-409-AUTH"]]){
  const {doc,status}=fixtures();
  let calls=0;
  await bootClosedAlpha({doc,telegram,fetchImpl:async u=>{
   if(u===url)return config({enabled:true,apiOrigin:origin});
   calls++;return Response.json({reason,minutes,private:"secret"},{status:409});
  },start:async o=>{
   const r=await o.fetchImpl(origin+"/v1/session/login",{});
   assert.equal((await r.json()).reason,reason);
   return {getState:()=>({phase:"error",error:"authentication_required"})};
  }});
  assert.equal(calls,1);
  assert.ok(status.textContent.endsWith(expected),status.textContent);
  assert.doesNotMatch(status.textContent,/secret/);
 }
});

test("Telegram 7.7+ reserves vertical swipes for game scrolling without blocking older clients",async()=>{
 for(const version of [7.6,7.7,8]){
  let calls=0;
  const client={...telegram,isVersionAtLeast:v=>version>=Number(v),disableVerticalSwipes(){
   calls++;
   if(version===8)throw Error("bridge unavailable");
  }};
  const handle={getState:()=>({phase:"ready"})};
  const result=await bootClosedAlpha({doc:fixtures().doc,telegram:client,
   fetchImpl:async()=>config({enabled:true,apiOrigin:origin}),start:async()=>handle});
  assert.equal(result,handle);
  assert.equal(calls,version>=7.7?1:0);
 }
});

test("language choice survives reopening; unknown values and blocked storage are ignored",()=>{
 const data=new Map(),storage=()=>({getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)});
 const select=()=>{let change;return {value:"ru",addEventListener:(_,f)=>{change=f;},pick(v){this.value=v;change();}};};
 const first=select();restoreLanguage(first,storage);assert.equal(first.value,"ru");first.pick("uk");
 const second=select();restoreLanguage(second,storage);assert.equal(second.value,"uk");
 data.set("clan-empire.language","xx");const third=select();restoreLanguage(third,storage);assert.equal(third.value,"ru");
 data.clear();const french=select();restoreLanguage(french,storage,()=>"fr-CA");assert.equal(french.value,"fr");const chinese=select();restoreLanguage(chinese,storage,()=>"zh-hans");assert.equal(chinese.value,"zh");const arabic=select();arabic.ownerDocument={documentElement:{}};restoreLanguage(arabic,storage,()=>"ar-EG");assert.equal(arabic.value,"ar");assert.equal(arabic.ownerDocument.documentElement.dir,"rtl");const other=select();restoreLanguage(other,storage,()=>"de");assert.equal(other.value,"ru");
 const blocked=select();restoreLanguage(blocked,()=>{throw Error("blocked");});blocked.pick("en");assert.equal(blocked.value,"en");
});

test("Back folds open sections, then hides so Telegram can close",()=>{
 let click,toggle,visible=false;
 const sections=[{open:true},{open:false}];
 const doc={querySelectorAll:()=>sections.filter(s=>s.open),addEventListener:(_,f)=>{toggle=f;}};
 const app={isVersionAtLeast:()=>true,BackButton:{show(){visible=true;},hide(){visible=false;},onClick(f){click=f;}}};
 setupBackButton(doc,app);toggle();assert.equal(visible,true);
 click();assert.deepEqual(sections.map(s=>s.open),[false,false]);assert.equal(visible,false);
 setupBackButton(doc,undefined);setupBackButton(doc,{isVersionAtLeast:()=>false,BackButton:{}});
});

test("invite opens Telegram sharing with the game link in the chosen language",()=>{
 const button={hidden:true},on={},lang={value:"ru",addEventListener:(k,f)=>{on[k]=f;}},opened=[];
 const doc={getElementById:id=>({invite:button,lang})[id],defaultView:{open:u=>opened.push(u)}};
 setupInvite(doc,{openTelegramLink:u=>opened.push(u)});
 assert.equal(button.hidden,false);assert.match(button.textContent,/Пригласить волка/);
 button.onclick();lang.value="uk";on.change();assert.match(button.textContent,/Запросити вовка/);button.onclick();
 setupInvite(doc,{openTelegramLink(){throw Error("old client");}});button.onclick();
 assert.equal(opened.length,3);
 for(const u of opened){const x=new URL(u);assert.equal(x.origin+x.pathname,"https://t.me/share/url");assert.equal(x.searchParams.get("url"),"https://t.me/LoneWolfClanEmpireTestBot?startapp");}
 assert.match(new URL(opened[0]).searchParams.get("text"),/^Вступай в мою/);assert.match(new URL(opened[1]).searchParams.get("text"),/зграї/);
 button.dataset={code:"abc_123"};button.onclick();assert.equal(new URL(opened[3]).searchParams.get("url"),"https://t.me/LoneWolfClanEmpireTestBot?startapp=abc_123");
 button.dataset.personal="abc_123-ff";button.onclick();assert.equal(new URL(opened[4]).searchParams.get("url"),"https://t.me/LoneWolfClanEmpireTestBot?startapp=abc_123-ff");
 assert.doesNotThrow(()=>setupInvite({getElementById:()=>null}));
});
test("craft cards show the stock, what is missing and send exactly one recipe",async()=>{
 const node=tag=>({tag,children:[],className:"",dataset:{},append(...n){this.children.push(...n);},setAttribute(k,v){this[k]=v;},addEventListener(){}});
 const doc={createElement:node},root={...node("div"),ownerDocument:doc},all=n=>[n,...n.children.flatMap(all)],sent=[];
 const snap={version:2,character:{},inventory:{items:[]},materials:{hide:3,bone:1,fang:0}};
 for(const lang of ["ru","uk","en","fr","zh","ar"]){
  root.children=[];renderCraftCards(root,craftActions(snap,lang),{language:lang,run:async a=>sent.push(a.args[0])});
  const nodes=all(root),buttons=nodes.filter(n=>n.tag==="button");
  assert.equal(buttons.length,9);assert.deepEqual(buttons.map(b=>b.disabled),[true,true,true,false,true,true,true,true,true]);
  assert.doesNotMatch(nodes.map(n=>n.textContent??"").join(" "),/undefined|NaN/);
  await buttons[3].onclick();
  assert.match(craftMessage({templateId:"gloves_common",item:{templateId:"gloves_common"},materials:{}},lang),/✅/);
 }
 assert.deepEqual(sent,Array(6).fill("gloves_common"));assert.equal(craftMessage({templateId:"x"}),"");assert.equal(craftMessage(null),"");
 root.children=[];renderCraftCards(root,craftActions(snap),{locked:true,run(){}});
 assert.ok(all(root).filter(n=>n.tag==="button").every(b=>b.disabled));
});
