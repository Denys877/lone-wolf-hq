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

test("two accounts sharing browser storage recover independently from a lost daily reward response",async()=>{
 const {createCharacterApi}=await import("./character-api.mjs");
 const {createV04Session}=await import("../../release/clan-empire-preview/v04-session.mjs");
 const proofB="hash="+"b".repeat(64),tokenB="B".repeat(43),idB="bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
 const players=new Map([[token,{id:character.gameId,gold:100,receipts:new Map()}],[tokenB,{id:idB,gold:200,receipts:new Map()}]]);
 const player=proof=>{const p=players.get(proof);assert.ok(p);return p;};
 const sharedId="cccccccc-cccc-4ccc-8ccc-cccccccccccc";
 let dropped=false;const sent=[];
 const handler=createCharacterApi({
  allowedOrigins:["https://alpha.example"],rateLimit:async()=>true,
  sessionService:{login:async p=>({token:p===proof?token:tokenB,expiresAt:session.expiresAt}),logout:async()=>{}},
  service:{get:async({proof})=>({...character,gameId:player(proof).id}),register:async()=>assert.fail("registration")},
  walletService:async p=>({gold:player(p).gold,crystals:0}),
  inventoryService:{list:async p=>{player(p);return {items:[],bonuses:{strength:0,defense:0,endurance:0}};},change:async()=>assert.fail("equipment")},
  dailyLoginService:async(p,id)=>{
   const a=player(p);
   if(!a.receipts.has(id)){a.gold+=10;a.receipts.set(id,{day:"2026-01-02",step:1,gold:10,alreadyClaimed:false});}
   return a.receipts.get(id);
  }
 });
 async function transport(url,options){
  const headers=new Headers(options.headers);headers.set("Origin","https://alpha.example");
  const reply=await handler(new Request(url,{...options,headers}),{rateKey:"local"});
  if(url.endsWith("/daily/claim")){
   const body=JSON.parse(options.body);sent.push(body);
   if(body.proof===token&&!dropped){dropped=true;throw Error("offline after commit");}
  }
  return reply;
 }
 const shared=new Map(),storage={getItem:k=>shared.get(k)??null,setItem:(k,v)=>shared.set(k,v),removeItem:k=>shared.delete(k)};
 const entries=[make(transport,{enableV04:true}),make(transport,{enableV04:true,getTelegramProof:()=>proofB})];
 await Promise.all(entries.map(e=>e.enter()));
 function panel(entry){
  let snapshot;
  const session=createV04Session({entry,storage,onSnapshot:s=>snapshot=s,onState(){},newId:()=>sharedId,reconnectMs:[]});
  return {session,snapshot:()=>snapshot};
 }
 const a=panel(entries[0]),b=panel(entries[1]);
 await Promise.all([a.session.refresh(),b.session.refresh()]);
 assert.deepEqual([a.snapshot().wallet.gold,b.snapshot().wallet.gold],[100,200]);
 await Promise.all([a.session.execute("daily"),b.session.execute("daily")]);
 assert.equal(a.session.getState().pending.requestId,sharedId);
 assert.equal(b.session.getState().pending,null);
 assert.equal(b.snapshot().wallet.gold,210);
 assert.equal(shared.size,1);
 assert.ok(!JSON.stringify([...shared]).includes(token));
 assert.ok(!JSON.stringify([...shared]).includes(tokenB));
 a.session.close();
 const recovered=panel(entries[0]);
 await Promise.all([recovered.session.refresh(),b.session.refresh()]);
 assert.deepEqual([recovered.snapshot().wallet.gold,b.snapshot().wallet.gold],[110,210]);
 assert.equal(sent.length,2);
 await Promise.all([recovered.session.retry(),b.session.retry()]);
 assert.equal(sent.length,3);
 assert.deepEqual(sent.filter(x=>x.proof===token).map(x=>x.requestId),[sharedId,sharedId]);
 assert.equal(players.get(token).receipts.size,1);
 assert.equal(players.get(tokenB).receipts.size,1);
 assert.deepEqual([recovered.snapshot().wallet.gold,b.snapshot().wallet.gold],[110,210]);
 assert.equal(shared.size,0);
 recovered.session.close();b.session.close();
});

for(const ending of ["logout","expiry"])test("do not dispatch an action whose captured credentials became invalid before fetch: "+ending,async()=>{
 let clock=now,mutations=0,logouts=0;
 const e=make(async url=>{
  if(url.endsWith("/login"))return response({session});
  if(url.endsWith("/logout")){logouts++;return response({ok:true});}
  if(url.endsWith("/training/resolve")){
   mutations++;return response({training:{level:1,xp:5,energy:95}});
  }
  return response({character});
 },{now:()=>clock,enableTraining:true});
 await e.enter();
 const action=e.training.train(character.gameId);
 // The action synchronously captured credentials, but its await has not
 // resumed to call fetch. Revoke or expire them before that microtask.
 const leave=ending==="logout"?e.logout():Promise.resolve(clock+=10000);
 await assert.rejects(action,/authentication_required/);
 await leave;
 assert.equal(mutations,0);
 assert.equal(logouts,ending==="logout"?1:0);
 assert.equal(e.hasSession(),false);
});

test("legacy hunt hides the receipt if its follow-up read invalidates the session",async()=>{
 let reads=0,hunts=0;
 const e=make(async url=>{
  if(url.endsWith("/login"))return response({session});
  if(url.endsWith("/hunt/resolve")){
   hunts++;
   return response({hunt:{enemyId:"forest_beast",victory:true,level:1,xp:20,rounds:[{turn:1,dealt:35,received:0,health:100,enemyHealth:0}]}});
  }
  return ++reads===1?response({character}):response({},401);
 });
 await e.enter();
 await assert.rejects(e.hunt.hunt("forest_beast",character.gameId),/authentication_required/);
 assert.equal(hunts,1);
 assert.equal(e.hasSession(),false);
});

test("legacy hunt cannot publish a receipt after same-character relogin during its follow-up read",async()=>{
 let clock=now,logins=0,reads=0;
 const started=Promise.withResolvers(),reply=Promise.withResolvers();
 const e=make(async url=>{
  if(url.endsWith("/login"))return response({session:{token:++logins===1?token:"B".repeat(43),expiresAt:new Date(clock+10000).toISOString()}});
  if(url.endsWith("/hunt/resolve"))return response({hunt:{enemyId:"forest_beast",victory:true,level:1,xp:20,rounds:[{turn:1,dealt:35,received:0,health:100,enemyHealth:0}]}});
  if(++reads===2){started.resolve();return reply.promise;}
  return response({character});
 },{now:()=>clock,getTelegramProof:()=>logins===0?proof:"hash="+"b".repeat(64)});
 await e.enter();
 const old=e.hunt.hunt("forest_beast",character.gameId);
 await started.promise;
 clock+=10000;
 await e.enter();
 assert.equal(e.getState().phase,"ready");
 reply.resolve(response({character:{...character,totalXp:20}}));
 await assert.rejects(old,/authentication_required/);
 assert.equal(e.getState().character.totalXp,0);
 assert.equal(e.hasSession(),true);
});

test("legacy quest preserves a confirmed claim when only the follow-up read fails",async()=>{
 let reads=0,claims=0;
 const expected={alreadyClaimed:false,reward:{gold:20,crystals:0,xp:5}};
 const e=make(async url=>{
  if(url.endsWith("/login"))return response({session});
  if(url.endsWith("/quests/claim")){claims++;return response({claim:expected});}
  if(++reads===2)throw Error("offline after confirmed reward");
  return response({character});
 });
 await e.enter();
 assert.deepEqual(await e.quests.claim("daily_hunts"),expected);
 assert.equal(claims,1);
 assert.equal(reads,2);
 assert.equal(e.hasSession(),true);
});

test("confirmed training followed by authorization failure retires the journal and requests sign-in",async()=>{
 const {createV04Session}=await import("../../release/clan-empire-preview/v04-session.mjs");
 let trained=false,actions=0,lastState,snapshot;
 const e=make(async url=>{
  if(url.endsWith("/login"))return response({session});
  if(url.endsWith("/training/resolve")){
   actions++;trained=true;return response({training:{level:1,xp:5,energy:95}});
  }
  if(url.endsWith("/wallet/read"))return trained?response({},401):response({wallet:{gold:100,crystals:0}});
  if(url.endsWith("/inventory/list"))return response({inventory:{items:[],bonuses:{strength:0,defense:0,endurance:0}}});
  return response({character});
 },{enableV04:true,enableTraining:true});
 const memory=new Map(),storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)};
 await e.enter();
 const panel=createV04Session({entry:e,storage,onSnapshot:s=>snapshot=s,onState:s=>lastState=s,newId:()=>character.gameId});
 await panel.refresh();
 assert.ok(snapshot);
 await panel.execute("training");
 assert.equal(actions,1);
 assert.equal(snapshot,null);
 assert.equal(lastState.pending,null);
 assert.equal(memory.size,0);
 assert.equal(lastState.refreshRequired,true);
 assert.equal(lastState.error,"authentication_required");
 assert.equal(e.hasSession(),false);
 await assert.rejects(async()=>panel.retry(),/authentication_required/);
 assert.equal(actions,1);
 panel.close();
});

test("authorization failure on the action itself preserves its original pending UUID",async()=>{
 const {createV04Session}=await import("../../release/clan-empire-preview/v04-session.mjs");
 let actions=0,lastState;
 const e=make(async url=>{
  if(url.endsWith("/login"))return response({session});
  if(url.endsWith("/training/resolve")){actions++;return response({},401);}
  if(url.endsWith("/wallet/read"))return response({wallet:{gold:100,crystals:0}});
  if(url.endsWith("/inventory/list"))return response({inventory:{items:[],bonuses:{strength:0,defense:0,endurance:0}}});
  return response({character});
 },{enableV04:true,enableTraining:true});
 const memory=new Map(),storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)};
 await e.enter();
 const panel=createV04Session({entry:e,storage,onSnapshot(){},onState:s=>lastState=s,newId:()=>character.gameId});
 await panel.refresh();
 await panel.execute("training");
 assert.equal(actions,1);
 assert.equal(lastState.error,"authentication_required");
 assert.equal(lastState.refreshRequired,true);
 assert.equal(lastState.pending.requestId,character.gameId);
 assert.equal(memory.size,1);
 assert.equal(e.hasSession(),false);
 panel.close();
});

test("equipment settlement emits one read hint per attempted change, including lost response, without retry",async()=>{
 const {createV04Session}=await import("../../release/clan-empire-preview/v04-session.mjs");
 let equipped=false,drop=false,changes=0,hints=0,snapshot;
 const itemId=character.gameId,inventory=()=>({items:[{id:itemId,templateId:"weapon_common",equipped}],bonuses:{strength:0,defense:0,endurance:0}});
 const e=make(async(url,opts)=>{
  if(url.endsWith("/login"))return response({session});
  if(url.endsWith("/wallet/read"))return response({wallet:{gold:100,crystals:0}});
  if(url.endsWith("/inventory/list"))return response({inventory:inventory()});
  if(url.endsWith("/inventory/change")){
   changes++;equipped=JSON.parse(opts.body).action==="equip";
   if(drop)throw Error("offline after change");
   return response({inventory:inventory()});
  }
  return response({character});
 },{enableV04:true});
 const memory=new Map(),storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)};
 await e.enter();
 const panel=createV04Session({entry:e,storage,onSnapshot:s=>snapshot=s,onState(){},
  onEquipmentSettled(){hints++;throw Error("unavailable broadcast");}});
 await assert.rejects(panel.changeEquipment(itemId,"equip"),/snapshot_required/);
 assert.equal(hints,0);
 assert.equal(changes,0);
 await panel.changeEquipment(itemId,"equip");
 assert.equal(snapshot.inventory.items[0].equipped,true);
 assert.equal(hints,1);
 drop=true;
 await assert.rejects(panel.changeEquipment(itemId,"unequip"),/service_unavailable/);
 assert.equal(snapshot.inventory.items[0].equipped,false);
 assert.equal(hints,2);
 assert.equal(changes,2);
 assert.equal(memory.size,0);
 panel.close();
});

test("a lost answer is asked for again with the same request ID while the game stays on the screen",async()=>{
 const {createV04Session}=await import("../../release/clan-empire-preview/v04-session.mjs");
 const id="cccccccc-cccc-4ccc-8ccc-cccccccccccc",gameId="g",shared=new Map(),storage={getItem:k=>shared.get(k)??null,setItem:(k,v)=>shared.set(k,v),removeItem:k=>shared.delete(k)};
 const world=(plan,reads=[])=>{
  const seen=[],waits=[],states=[],snaps=[];let live=true;
  const entry={getState:()=>({phase:"ready",character:{gameId}}),hasSession:()=>live,snapshotVersion:1,
   readSnapshot:async()=>{const e=reads.shift();if(e)throw Error(e);return {version:1,character:{gameId},wallet:{},inventory:{}};},
   hunt:{hunt:async(command,requestId)=>{seen.push([command,requestId]);const e=plan.shift();if(e)throw Error(e);return {ok:true};}},
   v04:{boss(){},potion(){},forge(){},craft(){},daily(){}}};
  const session=createV04Session({entry,storage,newId:()=>id,mutationLocks:null,onSnapshot:s=>snaps.push(s),onState:s=>states.push(s),sleep:async ms=>{waits.push(ms);if(plan.stop)live=false;}});
  return {session,seen,waits,states,snaps};
 };
 const down="service_unavailable";
 const a=world([down,down],[null,down]);await a.session.refresh();await a.session.execute("hunt","wild:start:1");
 assert.deepEqual(a.seen,Array(3).fill(["wild:start:1",id]));assert.deepEqual(a.waits,[1000,3000,1000]);
 assert.ok(a.snaps.every(Boolean),"the character never disappears");assert.ok(a.states.some(s=>s.reconnecting&&s.busy));
 const end=a.session.getState();assert.deepEqual([end.pending,end.error,end.busy,end.reconnecting,shared.size],[null,null,false,undefined,0]);
 // A refusal is an answer: it is never repeated.
 const b=world(["hunt_unavailable"]);await b.session.refresh();await b.session.execute("hunt","wild:start:1");assert.equal(b.seen.length,1);assert.equal(b.session.getState().pending,null);
 // No connection at all: after the last try the command waits for the player, as before.
 const c=world(Array(9).fill(down));await c.session.refresh();await c.session.execute("hunt","wild:start:1");
 assert.equal(c.seen.length,6);assert.equal(c.session.getState().pending.requestId,id);assert.equal(shared.size,1);shared.clear();
 // Signing out while waiting stops the repeats.
 const plan=[down,down];plan.stop=true;const d=world(plan);await d.session.refresh();await d.session.execute("hunt","wild:start:1");assert.equal(d.seen.length,1);
});
