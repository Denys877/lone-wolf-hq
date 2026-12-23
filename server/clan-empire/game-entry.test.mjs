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
