import test from "node:test";
import assert from "node:assert/strict";
import {createGameEntry} from "../../release/clan-empire-preview/game-entry.mjs";
const now=1000000,token="A".repeat(43),proof="auth_date=1&hash="+"a".repeat(64);
const character={gameId:"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",nickname:"Wolf",form:"silver",appearanceStage:1,level:1,totalXp:0,xpIntoLevel:0,xpToNext:100,health:100,maxHealth:100,energy:100,maxEnergy:100,strength:10,defense:5,endurance:10,serverTime:now,nextEnergyInMs:null};
const response=(body,status=200)=>new Response(JSON.stringify(body),{status});
const session={token,expiresAt:new Date(now+10000).toISOString()};
const make=(fetchImpl,extra={})=>createGameEntry({apiOrigin:"https://api.example",getTelegramProof:()=>proof,now:()=>now,fetchImpl,onState:()=>{},...extra});
test("explicit entry, registration, refresh and logout; raw proof only goes to login",async()=>{
 const calls=[];let saved=null;
 const e=make(async(url,opts)=>{const body=JSON.parse(opts.body);calls.push([url,body]);if(url.endsWith("/login"))return response({session});if(url.endsWith("/logout"))return response({ok:true});if(url.endsWith("/register"))saved=character;return response({character:saved});});
 assert.equal(e.getState().phase,"idle");assert.equal(calls.length,0);await e.enter();assert.equal(e.getState().phase,"new");await e.register("Wolf","silver");assert.equal(e.getState().character.form,"silver");await e.refresh();assert.equal(e.getState().character.gameId,character.gameId);await e.logout();assert.equal(e.getState().phase,"idle");assert.equal(e.hasSession(),false);
 assert.deepEqual(calls.map(x=>x[1]),[{proof},{provider:"telegram_session",proof:token},{provider:"telegram_session",proof:token,nickname:"Wolf",form:"silver"},{provider:"telegram_session",proof:token},{proof:token}]);
});
test("missing Telegram proof never sends a request",async()=>{const e=make(()=>{assert.fail("network");},{getTelegramProof:()=>undefined});await e.enter();assert.equal(e.getState().error,"authentication_required");});
test("logout failure clears character and reports unconfirmed revocation",async()=>{const e=make(async url=>url.endsWith("/login")?response({session}):url.endsWith("/logout")?response({},503):response({character}));await e.enter();assert.equal(e.getState().phase,"ready");await e.logout();assert.equal(e.getState().error,"logout_unconfirmed");assert.equal(e.getState().character,null);assert.equal(e.hasSession(),false);});
test("logout during character read discards stale response",async()=>{let resolve,started;const ready=new Promise(r=>started=r);const e=make(async url=>{if(url.endsWith("/login"))return response({session});if(url.endsWith("/logout"))return response({ok:true});started();return new Promise(r=>resolve=r);});const pending=e.enter();await ready;await e.logout();resolve(response({character}));await pending;assert.equal(e.getState().phase,"idle");assert.equal(e.getState().character,null);});
test("expired session requires fresh proof, never resends used proof",async()=>{let clock=now,logins=0;const e=make(async url=>{if(url.endsWith("/login")){logins++;return response({session});}return response({character});},{now:()=>clock});await e.enter();clock+=10000;await e.refresh();assert.equal(e.getState().error,"authentication_required");assert.equal(logins,1);assert.equal(e.getState().character,null);});

test("revoked session requires new Telegram proof without replaying a purchase",async()=>{
 let logins=0,purchases=0;
 const e=make(async(url,options)=>{
  if(url.endsWith("/login")){
   logins++;
   return response({session:{...session,token:logins===1?token:"B".repeat(43)}});
  }
  if(url.endsWith("/purchase")){purchases++;return response({},401);}
  if(logins===2)assert.equal(JSON.parse(options.body).proof,"B".repeat(43));
  return response({character});
 },{getTelegramProof:()=>logins===0?proof:"hash="+"b".repeat(64)});
 await e.enter();
 await assert.rejects(e.shop.purchase("weapon_common",character.gameId),/authentication_required/);
 assert.equal(e.hasSession(),false);
 await e.enter();
 assert.equal(e.getState().phase,"ready");
 assert.equal(logins,2);assert.equal(purchases,1);
});

for(const status of [200,401])test("late wallet "+status+" cannot affect a new login to the same character",async()=>{
 let logins=0;
 const started=Promise.withResolvers(),reply=Promise.withResolvers();
 const e=make(async url=>{
  if(url.endsWith("/login"))return response({session:{...session,token:++logins===1?token:"B".repeat(43)}});
  if(url.endsWith("/logout"))return response({ok:true});
  if(url.endsWith("/wallet/read")){started.resolve();return reply.promise;}
  return response({character});
 },{getTelegramProof:()=>logins===0?proof:"hash="+"b".repeat(64)});
 await e.enter();
 const old=e.wallet.read();
 await started.promise;
 await e.logout();await e.enter();
 reply.resolve(response({wallet:{gold:100,crystals:0}},status));
 await assert.rejects(old,/authentication_required/);
 assert.equal(e.hasSession(),true);
 assert.equal(e.getState().phase,"ready");
});

test("one entry coalesces overlapping reads and waits after 429 without automatically sending a mutation",async()=>{
 let clock=now,reads=0,mutations=0;
 const e=make(async url=>{
  if(url.endsWith("/login"))return response({session});
  if(url.endsWith("/wallet/read")){
   reads++;
   if(reads===1)return new Response(null,{status:429,headers:{"Retry-After":"3"}});
   return response({wallet:{gold:100,crystals:0}});
  }
  if(url.endsWith("/training/resolve")){mutations++;return response({training:{level:1,xp:5,energy:95}});}
  return response({character});
 },{now:()=>clock,enableTraining:true});
 await e.enter();
 const results=await Promise.allSettled([e.wallet.read(),e.wallet.read()]);
 assert.ok(results.every(r=>r.reason?.message==="rate_limited"));
 assert.equal(reads,1);
 assert.equal(e.retryAfterSeconds(),3);
 await assert.rejects(e.training.train(character.gameId),/rate_limited/);
 await assert.rejects(e.wallet.read(),/rate_limited/);
 assert.equal(reads,1);
 clock+=3000;
 assert.equal(e.retryAfterSeconds(),0);
 assert.equal((await e.wallet.read()).gold,100);
 assert.equal(reads,2);assert.equal(mutations,0);
 await e.training.train(character.gameId);
 assert.equal(mutations,1);
});

test("session hunt uses one snapshot, standalone hunt still refreshes the character",async()=>{
 let reads=0;
 const e=make(async url=>{
  if(url.endsWith("/login"))return response({session});
  if(url.endsWith("/hunt/resolve"))return response({hunt:{enemyId:"forest_beast",victory:true,level:1,xp:20,rounds:[{turn:1,dealt:35,received:0,health:100,enemyHealth:0}]}});
  reads++;return response({character});
 });
 await e.enter();
 await e.hunt.resolve("forest_beast",character.gameId);
 assert.equal(reads,1);
 await e.hunt.hunt("forest_beast",character.gameId);
 assert.equal(reads,2);
});

test("HTTP 429 at login pauses requests then permits explicit retry of unconsumed Telegram proof",async()=>{
 let clock=now,logins=0,reads=0;
 const e=make(async(url,opts)=>{
  if(url.endsWith("/login")){
   assert.deepEqual(JSON.parse(opts.body),{proof});
   if(++logins===1)return new Response(null,{status:429,headers:{"Retry-After":"60"}});
   return response({session:{token,expiresAt:new Date(clock+10000).toISOString()}});
  }
  reads++;return response({character});
 },{now:()=>clock});
 await e.enter();
 assert.equal(e.getState().error,"rate_limited");
 assert.equal(e.retryAfterSeconds(),60);
 await e.enter();
 assert.equal(logins,1);
 clock+=59999;await e.enter();
 assert.equal(logins,1);
 clock++;
 assert.equal(e.retryAfterSeconds(),0);
 assert.equal(reads,0);
 await e.enter();
 assert.equal(e.getState().phase,"ready");
 assert.equal(logins,2);assert.equal(reads,1);
});

test("two entries share server quota and recover manually after 429, without automatic training replay",async()=>{
 const {createCharacterApi}=await import("./character-api.mjs");
 let clock=now,hits=0,network=0,limited=0,energy=100,logins=0;
 const receipts=new Map(),tokens=["A".repeat(43),"B".repeat(43)];
 const verify=proof=>assert.ok(tokens.includes(proof));
 const handler=createCharacterApi({
  allowedOrigins:["https://alpha.example"],
  rateLimit:async({key})=>{assert.equal(key,"shared-test-key");if(hits===30)return false;hits++;return true;},
  sessionService:{login:async()=>({token:tokens[logins++],expiresAt:new Date(now+120000).toISOString()}),logout:async()=>{}},
  service:{get:async({proof})=>{verify(proof);return {...character,energy};},register:async()=>assert.fail("registration")},
  walletService:async proof=>{verify(proof);return {gold:100,crystals:0};},
  trainingService:async({proof,requestId})=>{
   verify(proof);
   if(!receipts.has(requestId)){energy-=5;receipts.set(requestId,{level:1,xp:5,energy});}
   return receipts.get(requestId);
  }
 });
 const transport=async(url,options)=>{
  network++;
  const headers=new Headers(options.headers);headers.set("Origin","https://alpha.example");
  const reply=await handler(new Request(url,{...options,headers}),{rateKey:"shared-test-key"});
  if(reply.status===429)limited++;
  return reply;
 };
 const entries=[make(transport,{now:()=>clock,enableTraining:true}),make(transport,{now:()=>clock,enableTraining:true})];
 await Promise.all(entries.map(e=>e.enter()));
 assert.ok(entries.every(e=>e.getState().phase==="ready"));
 assert.equal(hits,4);
 for(let i=0;i<13;i++)await Promise.all(entries.map(e=>e.wallet.read()));
 assert.equal(hits,30);
 const requestId=character.gameId;
 await Promise.all(entries.map(e=>assert.rejects(e.training.train(requestId),/rate_limited/)));
 assert.equal(limited,2);assert.equal(network,32);assert.equal(receipts.size,0);
 await Promise.all(entries.map(e=>assert.rejects(e.wallet.read(),/rate_limited/)));
 assert.equal(network,32);
 clock+=59999;
 await assert.rejects(entries[0].training.train(requestId),/rate_limited/);
 assert.equal(network,32);
 // Simulated next server window. Actual PostgreSQL minute-boundary test lives in rate-window.integration.mjs.
 clock++;hits=0;
 assert.equal(receipts.size,0);
 await Promise.all(entries.map(e=>e.wallet.read()));
 assert.equal(network,34);
 assert.equal(receipts.size,0);
 const results=await Promise.all(entries.map(e=>e.training.train(requestId)));
 assert.deepEqual(results,[{level:1,xp:5,energy:95},{level:1,xp:5,energy:95}]);
 assert.equal(receipts.size,1);assert.equal(energy,95);
});

for(const replacement of ["logout","expiry"])test("old game panel cannot act after same-character session replacement: "+replacement,async()=>{
 const {createV04Session}=await import("../../release/clan-empire-preview/v04-session.mjs");
 let clock=now,logins=0,mutations=0,reads=0;
 const e=make(async(url,opts)=>{
  if(url.endsWith("/login"))return response({session:{token:++logins===1?token:"B".repeat(43),expiresAt:new Date(clock+10000).toISOString()}});
  if(url.endsWith("/logout"))return response({ok:true});
  if(url.endsWith("/training/resolve")){
   mutations++;
   assert.equal(JSON.parse(opts.body).proof,"B".repeat(43));
   return response({training:{level:1,xp:5,energy:95}});
  }
  reads++;
  if(url.endsWith("/wallet/read"))return response({wallet:{gold:100,crystals:0}});
  if(url.endsWith("/inventory/list"))return response({inventory:{items:[],bonuses:{strength:0,defense:0,endurance:0}}});
  return response({character:{...character,energy:100-5*mutations}});
 },{now:()=>clock,enableV04:true,enableTraining:true,getTelegramProof:()=>logins===0?proof:"hash="+"b".repeat(64)});
 const memory=new Map(),storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)};
 const mount=()=>createV04Session({entry:e,storage,onSnapshot(){},onState(){},newId:()=>character.gameId});
 await e.enter();
 const old=mount();await old.refresh();
 assert.equal(old.getState().refreshRequired,false);
 if(replacement==="logout")await e.logout();else clock+=10000;
 await e.enter();
 assert.equal(e.getState().phase,"ready");
 assert.equal(e.getState().character.gameId,character.gameId);
 const before=reads;
 await assert.rejects(async()=>old.execute("training"),/authentication_required/);
 await assert.rejects(old.refresh(),/authentication_required/);
 assert.equal(reads,before);
 assert.equal(mutations,0);
 assert.equal(memory.size,0);
 const fresh=mount();await fresh.refresh();await fresh.execute("training");
 assert.equal(mutations,1);
 assert.equal(memory.size,0);
 old.close();fresh.close();
});
