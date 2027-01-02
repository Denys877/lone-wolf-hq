import {createCharacterApi} from "./character-api.mjs";
import {createCharacterService} from "./character-service.mjs";
import {createCharacterStore} from "./character-store.mjs";
import {createTelegramSessionService,createTelegramSessionStore} from "./telegram-session.mjs";
import {createSnapshotService} from "./snapshot-service.mjs";
import {createRateLimiter} from "./runtime.mjs";
import {createInventoryService} from "./inventory-service.mjs";
import {createInventoryStore} from "./inventory-store.mjs";
import {createEncounters} from "./hunt-encounter.mjs";
import {createHuntService} from "./hunt-service.mjs";
import {createLairService,payLairRewards} from "./lair/service.mjs";
import {createDistrictMemory,createMapService} from "./lair/map.mjs";
import {FIRST} from "../../release/clan-empire-preview/district-world.mjs";
import {burnsUntil} from "./lair/strikes.mjs";
import {createAlarm} from "./alarm.mjs";
import {fortWorld,newsOf,payments,saved as fortRows,settleForts} from "./lair/forts.mjs";
import {createFireService} from "./lair/fire.mjs";
import {createClanService} from "./lair/clan.mjs";
import {createMarketService} from "./lair/market.mjs";
import {createPresence} from "./presence.mjs";
import {createInviteService} from "./invites.mjs";
import {createPlayerService} from "./players.mjs";
import {createWildService} from "./wilds/service.mjs";
import {createHuntStore} from "./hunt-store.mjs";
import {FORMER_CATALOG,saleGold} from "./shop-catalog.mjs";
import {createSessionShop} from "./shop-purchase-adapter.mjs";
import {createForgeWork,readAnvil} from "./forge-work.mjs";
import {createCraftingService} from "./crafting-service.mjs";
import {createCraftingStore} from "./crafting-store.mjs";
import {createDailyLoginService,createDailyLoginStore} from "./daily-login-store.mjs";
import {createQuestReward} from "./quest-reward.mjs";
import {createTrainingService} from "./training-service.mjs";
import {createTrainingStore} from "./training-store.mjs";
import {createPotionService} from "./potion-service.mjs";
import {createPotionStore,sipsToday} from "./potion-store.mjs";
import {createSnapshotV2Service} from "./snapshot-v2-service.mjs";
import {NOBODY} from "./npc/wire.mjs";
import {randomInt,randomUUID,createHash} from "node:crypto";

// A raid touches two lairs and never waits for the second one, so two players
// cannot block each other; it steps back and tries again instead.
async function patiently(run){
 for(let i=0;;i++)try{return await run();}catch(e){if(e?.code!=="55P03"||i>=8)throw e;await new Promise(r=>setTimeout(r,20+randomInt(60)));}
}
// Private Postgres adapter. Caller supplies isolated role-bound transaction drivers.
// No listener, default database, credentials, or fallback to an owner connection.
export function createClosedAlpha({enabled,botToken,origin,allowSubject,rateSecret,roleQuery,transaction,random=()=>randomInt(2**32)/2**32,extended=false,rateLimit,invite=null,npcs=NOBODY,salesAvailable=async()=>false,setsAvailable=async()=>false,battlesAvailable=async()=>false,bossesAvailable=async()=>false,wildsAvailable=async()=>false,lairsAvailable=async()=>false,mapAvailable=async()=>false,strikesAvailable=async()=>false,worldBossAvailable=async()=>false,clansAvailable=async()=>false,clanWorkAvailable=async()=>false,clanPerksAvailable=async()=>false,guardsAvailable=async()=>false,marketAvailable=async()=>false,forgeAvailable=async()=>false,fortsAvailable=async()=>false,playersAvailable=async()=>false,invitesAvailable=async()=>false,inviterAvailable=async()=>false,circlesAvailable=async()=>false,heroAvailable=async()=>false,fireAvailable=async()=>false,questsAvailable=async()=>false,remediesAvailable=async()=>false,yardsAvailable=async()=>false,pricesAvailable=async()=>false,post=null}={}){
 if(enabled!==true||typeof allowSubject!=="function"||typeof transaction!=="function"||typeof roleQuery!=="function"||!botToken?.trim())throw Error("alpha_disabled");
 const encounter=createEncounters(random);
 // One adventure at a time: a wild hunt fixes health and gear until it ends.
 const classicEncounter=async a=>{if((await a.tx.readWild())?.run)throw Error("enemy_unavailable");return encounter(a);};
 const runtimeQuery=(s,p)=>roleQuery("clan_empire_runtime",s,p);
 const sessions=createTelegramSessionService({botToken,store:createTelegramSessionStore(runtimeQuery),allowSubject});
 const presence=createPresence({verifySession:sessions.verify,invite});
 const players=createPlayerService({verifySession:sessions.verify,read:(s,p)=>roleQuery("clan_empire_snapshot_v2_runtime",s,p),change:runtimeQuery,online:presence.subjects,leaders:invitesAvailable,yards:yardsAvailable,people:npcs.people});
 const ready=method=>extended===true?async a=>{if(!await playersAvailable())throw Error("players_unavailable");return players[method](a);}:undefined;
 const invites=createInviteService({verifySession:sessions.verify,code:invite,question:inviterAvailable,circles:circlesAvailable,change:runtimeQuery,read:(s,p)=>roleQuery("clan_empire_snapshot_v2_runtime",s,p)});
 const unavailable=()=>{throw Error("invalid_credentials");};
 const service=createCharacterService({store:createCharacterStore(runtimeQuery),verifyTelegram:unavailable,verifyWeb:unavailable,verifyTelegramSession:sessions.verify});
 // Each action verifies its token again under a row lock on the same connection.
 const action=(name,proof,build)=>transaction(name,async({lock,query})=>{
  if(typeof proof!=="string"||!/^[A-Za-z0-9_-]{43}$/.test(proof))throw Error("invalid_credentials");
  const subject=await lock(createHash("sha256").update(proof).digest("hex"));
  if(typeof subject!=="string"||!/^[1-9][0-9]{0,15}$/.test(subject)||Number(subject)>4503599627370495||await allowSubject(subject)!==true)throw Error("invalid_credentials");
  const verifySession=async token=>{
   if(token!==proof)throw Error("invalid_credentials");
   return {provider:"telegram",subject};
  };
  return build(verifySession,{transaction:fn=>fn(query)},async(s,p)=>({rows:await query(s,p)}));
 });
 const reconcileLair=async(proof,welcomeDue,align)=>{
  const persistInvites=welcomeDue&&await invitesAvailable();
  const moved=await patiently(()=>action("hunt",proof,async(verify,d)=>{
   const store=createHuntStore(d,{persistLairs:true,persistInvites,persistClans:align,persistMap:align,persistStrikes:align,persistForts:align});
   return store.transaction(await verify(proof),tx=>payLairRewards(tx,welcomeDue,align));
  }));
  if(moved){districts.stale(proof);console.log("HOME_STEPPED_ASIDE");}
 };
 const readSips=(proof,now)=>action("potion",proof,async(verify,d)=>{const who=await verify(proof);return d.transaction(query=>sipsToday(query,who,now));});
 const inventory=async(method,proof,...args)=>{
  const enableSale=args[1]==="sell"&&await salesAvailable();
  return action("inventory",proof,(verifySession,driver)=>createInventoryService({verifySession,enableSale,store:createInventoryStore(driver,()=>{throw Error("missing_rules");},{includeStats:true,enableForge:true,enableAchievements:true,enableChronicle:true})})[method](proof,...args));
 };
 const shop=(method,proof,...args)=>action("shop",proof,(verify,driver,query)=>createSessionShop({sessions:{verify},query})[method](proof,...args));
 const alarm=post?createAlarm({post,look:(proof,subject)=>{districts.stale(proof);return districts.read(proof,subject,FIRST);},claim:async(proof,late)=>await fortsAvailable()?action("hunt",proof,async(verify,d)=>createHuntStore(d,{persistLairs:true,persistForts:true}).transaction(await verify(proof),async tx=>{
  await tx.lockCharacter();
  const now=await tx.serverTime(),{world,income}=settleForts(fortWorld(await tx.readForts(true)),now),got=newsOf(world,now,30*60000);
  if(got)await tx.saveForts({forts:fortRows(got.world),income:payments(income)});
  return got;
 })):null}):null;
 const districts=createDistrictMemory({burns:burnsUntil,query:async(s,p,proof)=>{const r=await roleQuery("clan_empire_snapshot_v2_runtime",s,p),world=r?.rows?.[0]?.world;if(alarm){alarm.seen(world);if(!npcs.quiet.has(proof))void alarm.hall(world,proof);}return r;}});
 // The name of the attacker is on the map; the answer to the attacker does not wait for the message.
 async function ring(news,proof){
  try{const {subject}=await sessions.verify(proof);districts.stale(proof);const w=await districts.read(proof,subject,FIRST),me=w.rows.find(r=>r.subject===subject);if(news.palace)alarm.siege(news,{rows:w.rows,forts:settleForts(fortWorld(w.raw.forts),w.raw.now).world},proof,subject);else if(me)alarm.coming(news,String(me.name),proof,subject);}
  catch{console.error("BELL_FAILED");}
 }
 return createCharacterApi({service,npcService:npcs.act?async a=>npcs.act((await sessions.verify(a.proof)).subject,a):undefined,presenceService:extended===true?presence.ping:undefined,playersService:ready("list"),friendService:ready("friend"),yardService:ready("yard"),
  inviteService:extended===true?async a=>{if(!await invitesAvailable())throw Error("invites_unavailable");return invites.read(a);}:undefined,
  answerService:extended===true?async a=>{if(!await inviterAvailable())throw Error("answer_unavailable");return invites.answer(a);}:undefined,
  sessionService:{login:sessions.login,logout:async proof=>{await sessions.logout(proof);presence.leave(proof);}},allowedOrigins:[origin],rateLimit:rateLimit??createRateLimiter(runtimeQuery,rateSecret),
  snapshotService:createSnapshotService({verifySession:sessions.verify,query:(s,p)=>roleQuery("clan_empire_snapshot_runtime",s,p)}),
  snapshotV2Service:extended===true?createSnapshotV2Service({isAdmin:npcs.isAdmin,quiet:npcs.quiet,forgeAvailable,setsAvailable,readAnvil,readSips,reconcileLair,guardsAvailable,bossesAvailable,wildsAvailable,lairsAvailable,mapAvailable,strikesAvailable,worldBossAvailable,clansAvailable,heroAvailable,fireAvailable,questsAvailable,remediesAvailable,verifySession:sessions.verify,query:(s,p)=>roleQuery("clan_empire_snapshot_v2_runtime",s,p)}):undefined,
  inventoryService:{change:(...a)=>inventory("change",...a),list:(...a)=>inventory("list",...a)},
  shopService:{catalog:async(...a)=>{const fresh=await shop("catalog",...a),rows=await pricesAvailable()?fresh:FORMER_CATALOG;return await salesAvailable()?rows.map(r=>({...r,saleGold:saleGold(r.templateId)})):rows;},purchase:(...a)=>shop("purchase",...a)},
  // The snapshot already shows every quest, so only the reward has a route.
  questService:extended===true?{list:async()=>{throw Error("quests_unavailable");},claim:async(proof,questId)=>{
   if(!await questsAvailable())throw Error("quests_unavailable");
   return action("training",proof,(verifySession,driver)=>createQuestReward({verifySession,driver})(proof,questId));
  }}:undefined,
  trainingService:a=>action("training",a.proof,(verifySession,d)=>createTrainingService({verifySession,store:createTrainingStore(d,{enableAchievements:true,enableChronicle:true})})(a)),
  huntService:async a=>{const persistBattles=await battlesAvailable(),enableBosses=await bossesAvailable(),persistWilds=await wildsAvailable();return action("hunt",a.proof,(verifySession,d)=>createHuntService({random,encounter:persistWilds?classicEncounter:encounter,enableBosses,verifySession,store:createHuntStore(d,{random,enableForge:true,persistBattles,persistWilds}),enableLoot:true,enableRewards:true,enableEquipment:true,enableMaterials:true,enableAchievements:true,enableChronicle:true})(a));},
  wildService:extended===true?async a=>{
   // Unavailable until the owner migration; nothing is written before it.
   if(!await wildsAvailable())throw Error("enemy_unavailable");
   const persistHero=await heroAvailable();
   return action("hunt",a.proof,(verifySession,d)=>createWildService({verifySession,random,
    classicActive:(subject,now,tx)=>encounter.hasActive(subject,now,id=>tx.readReceipt(id),tx.readBattle),
    store:createHuntStore(d,{random,enableForge:true,persistBattles:true,persistWilds:true,persistHero})})(a));
  }:undefined,
  mapService:extended===true?async a=>{
   if(!await mapAvailable())throw Error("lair_unavailable");
   return createMapService({verifySession:sessions.verify,memory:districts})(a);
  }:undefined,
  clanService:extended===true?async a=>{
   if(!await clansAvailable())throw Error("lair_unavailable");
   return createClanService({forts:fortsAvailable,work:clanWorkAvailable,verifySession:sessions.verify,query:(s,p)=>roleQuery("clan_empire_snapshot_v2_runtime",s,p)})(a);
  }:undefined,
  marketService:extended===true?async a=>{
   if(!await marketAvailable())throw Error("lair_unavailable");
   return createMarketService({verifySession:sessions.verify,query:(s,p)=>roleQuery("clan_empire_snapshot_v2_runtime",s,p)})(a);
  }:undefined,
  fireService:extended===true?async a=>{
   if(!await fireAvailable())throw Error("lair_unavailable");
   return createFireService({verifySession:sessions.verify,query:(s,p)=>roleQuery("clan_empire_snapshot_v2_runtime",s,p)})(a);
  }:undefined,
  lairService:extended===true?async a=>{
   if(!await lairsAvailable())throw Error("lair_unavailable");
   const persistMap=await mapAvailable(),persistStrikes=persistMap&&await strikesAvailable(),persistBoss=persistMap&&await worldBossAvailable(),persistClans=await clansAvailable(),persistClanWork=persistClans&&await clanWorkAvailable(),persistClanPerks=persistClans&&await clanPerksAvailable(),persistGuards=persistClans&&persistStrikes&&await guardsAvailable(),persistForts=persistClans&&persistMap&&await fortsAvailable(),persistMarket=persistMap&&await marketAvailable(),persistInvites=await invitesAvailable(),persistCircles=persistInvites&&await circlesAvailable();
   let news=null;
   try{const done=await patiently(()=>{news=null;return action("hunt",a.proof,(verifySession,d)=>createLairService({verifySession,random,tell:alarm?n=>{news=n;}:null,
    classicActive:(subject,now,tx)=>encounter.hasActive(subject,now,id=>tx.readReceipt(id),tx.readBattle),
    store:createHuntStore(d,{enableForge:true,persistBattles:true,persistWilds:true,persistLairs:true,persistMap,persistStrikes,persistBoss,persistClans,persistClanWork,persistClanPerks,persistGuards,persistForts,persistMarket,persistInvites,persistCircles})})(a));});
    if(news)void ring(news,a.proof);
    return done;
   // A refusal such as a taken place also means the shown map is old.
   }finally{if(/^(settle|move|march|collect|strike|regroup|hunt|rally|trophy|fort|clan|guard|haste)/.test(a.command))districts.stale(a.proof);}
  }:undefined,
  potionService:extended===true?async a=>{const persistBattles=await battlesAvailable(),persistWilds=await wildsAvailable(),remedies=await remediesAvailable();return action("potion",a.proof,(verifySession,d)=>createPotionService({verifySession,store:createPotionStore(d,{persistBattles,persistWilds}),remedies,hasActiveHunt:encounter.hasActive})(a));}:undefined,
  // One step of the forge: paid, made and written down together, once per request.
  forgeWorkService:extended===true?async a=>{
   if(!await forgeAvailable())throw Error("upgrade_unavailable");
   return action("craft",a.proof,(verifySession,d)=>createForgeWork({verifySession,driver:d,enableChronicle:true,setsAvailable})(a));
  }:undefined,
  craftingService:a=>action("craft",a.proof,(verifySession,d)=>createCraftingService({verifySession,store:createCraftingStore(d,{enableChronicle:true}),newItemId:randomUUID})(a)),
  dailyLoginService:(proof,id)=>action("daily",proof,(verifySession,d)=>createDailyLoginService({verifySession,store:createDailyLoginStore(d,{enableChronicle:true,enableCrystals:extended===true})})(proof,id))
 });
}
