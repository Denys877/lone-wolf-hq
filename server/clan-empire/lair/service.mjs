import {restoreHealth} from "../health.mjs";
import {progression,restoreEnergy} from "../rules.mjs";
import {combatStats} from "../combat-stats.mjs";
import {armyGear} from "../../../release/clan-empire-preview/forge-world.mjs";
import {UNITS,UNIT,RAIDS,MIN_SQUAD,MAX_ORDER,MAX_PARTS,total,capacity,headcount,heroBonus,squadPower,raidOffer,finishRaid,addHurt,wound,joinUnits,postsOf,withPosts} from "./army.mjs";
import {LEADERS,LEADER,leadership,leaderLevel,leaderBlock,raidXp} from "./leaders.mjs";
import {applyStrikes,settleStrikes,dismiss,guardRows,guarded,guardsAt,wounds,returnStrike,strikeOutcome,strikeRows,unitList,woodAtRisk} from "./strikes.mjs";
import {WALL_PRIZE,TRAPS_PER,isTrapOrder,trapCost} from "../../../release/clan-empire-preview/wall-world.mjs";
import {addDust,dailyDust,foundDust,hurry,addHaste,hasten,stockSpeed} from "./dust.mjs";
import {DUST_MAX,isGiftOrder,hasteKind,isHasteOrder,bossDust,isDustOrder} from "../../../release/clan-empire-preview/dust-world.mjs";
import {openChest,stow,today,weekGift} from "./gifts.mjs";
import {forget,leading,learn,quicker} from "./paths.mjs";
import {isPathOrder} from "../../../release/clan-empire-preview/path-world.mjs";
import {addBlow,bossRecords,bossState,pay as markPaid,rewardFor,roundOf} from "./world-boss.mjs";
import {parseClan,politeClan} from "./clan.mjs";
import {hurryFort,allOf,comeHome,fortBonus,setHerald,fortWorld,payments,recall,recallPart,saved as fortRows,sendTo,settleForts,prizeUntil,scoutFort} from "./forts.mjs";
import {FORT,FORT_PRIZE,fortOf,fortWalk,landOf} from "../../../release/clan-empire-preview/fort-world.mjs";
import {CIRCLE,circlePay,GIFTS,parsePack} from "../../../release/clan-empire-preview/invite-world.mjs";
import {CLAN,CLAN_TASKS,GIVE} from "../../../release/clan-empire-preview/clan-world.mjs";
import {districtOf,newHome,reopens,spendDay,worldRow,guardOf,levelOf} from "./map.mjs";
import {moonRoad} from "../../../release/clan-empire-preview/moon.mjs";
import {homeClash} from "../../../release/clan-empire-preview/map-rules.mjs";
import {at,near,staggered,sideBySide,blockOf,moveZone,placesIn,SIZE,zone,canLive,isCell,isLive,isPlace,openIn,pickHome,CAPACITY,sectorOf,tooClose,pointOf,leftToday,marchOffer,strikeWalk,STRIKE,GUARD,strikeBlock,walk,BOSS,bossCell,bossRound,bossDamage,bossWounds,bossReward} from "../../../release/clan-empire-preview/map-world.mjs";
import {PRICES,MOVE_CALM,GOODS,SPEED,nextVigor,parseBuy,restorePrices} from "../prices.mjs";
import {MARKET,cartOf,netOf,parseMarket,roadMs} from "../../../release/clan-empire-preview/market-world.mjs";
import {FIRST} from "../../../release/clan-empire-preview/district-world.mjs";
import {setLock,BELLS,ALL_BUILDINGS,LATER,restPause,firstShield,REST_ENERGY,REST_PERCENT,WOOD_CAP,newLair,cleanLair,settleLair,startBuild,buildMs,canTakeMove,giveAway,nextCost,buildBlock,speedCost} from "./rules.mjs";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const unavailable=()=>{throw Error("lair_unavailable");};
// A look at the palace is a day old at most, and the first to go when the row of a player (4 KB) gets full.
const forgetful=(state,now)=>{
 const seen=state.map?.scout;if(!seen||seen.at===now||now-seen.at<86400000&&Buffer.byteLength(JSON.stringify(state))<3300)return state;
 const {scout:_,...map}=state.map;return {...state,map};
};
// "found" | "rest" | "build:BUILDING:LEVEL" | "speed:BUILDING:LEVEL" | "train:UNIT:COUNT" |
// "raid:PLACE" | "raid:PLACE:COMMANDER" | "recall:START" | "return" | "recruit:COMMANDER" |
// "spy:CELL" | "strike:CELL:SCOUTS.GUARDS.FANGS" | "regroup" (raids on neighbours) |
// "disband:SCOUTS.GUARDS.FANGS" (warriors at home leave for good) |
// "hunt:SCOUTS.GUARDS.FANGS" | "rally" | "trophy:ROUND" (the world boss) |
// "guard:CELL:SCOUTS.GUARDS.FANGS" | "guard-back" | "guard-home" (a squad in the lair of a clanmate) |
// "fort-send:FORT:SCOUTS.GUARDS.FANGS" | "fort-back" | "fort-part:SCOUTS.GUARDS.FANGS" | "fort-home" | "fort-prize" | "fort-spy:CRYSTALS" (the palace) |
// "clan-..." (see clan.mjs) | "pack-..." (see invite-world.mjs) |
// "lock:EIGHT SIGNS:on" | "lock:EIGHT SIGNS:off" (a thing of the backpack) | "bell:LANGUAGE" | "bell:off" (messages of the bot about raids) | "herald:LANGUAGE" | "herald:off" (about the palace of the clan) |
// "traps:FROM:TO" (traps of the palisade) |
// "dust-day" | "dust:BUILDING.LEVEL|train:SIZE" (moon dust) |
// "market-..." (see market-world.mjs) |
// "path:SKILL:LEVEL" | "path-reset" (the trails of the wolf) |
// "chest:LAST" | "week:DAY" (gifts for coming often) |
// "haste:horn:START" | "haste:horn:TRIP-DIRECTION:DEADLINE" | "haste:feather:END" | "haste:rain:END" |
// "buy:WHAT.PACKS:CRYSTALS" (health, energy and resources for crystals) |
// "settle" | "move:CELL" (the free one) | "move:CELL:CRYSTALS" | "march:POINT:SCOUTS.GUARDS.FANGS" | "collect" (world map). The character row stays locked, so
// gold, materials, wood and the building commit together or not at all.
export function createLairService({verifySession,store,random,classicActive=async()=>false,tell=null}){
 if(typeof verifySession!=="function"||typeof store?.transaction!=="function"||typeof random!=="function")throw Error("invalid_configuration");
 return async function lair({proof,requestId,command}){
  const [action,id,level]=String(command).split(":");
  const clan=typeof command==="string"&&command.startsWith("clan-")?parseClan(command):null;
  const pack=parsePack(String(command));
  const buy=parseBuy(String(command));
  const trade=parseMarket(String(command));
  const build=action==="build",speed=action==="speed";
  const known=!!clan||!!trade||!!buy||!!pack||command==="pack-circles"||command==="found"||command==="rest"||command==="bell:off"||action==="lock"&&/^[0-9a-f]{8}$/.test(id??"")&&["on","off"].includes(level)&&command===`lock:${id}:${level}`||action==="bell"&&BELLS.includes(id)&&command==="bell:"+id||action==="herald"&&(id==="off"||BELLS.includes(id))&&command==="herald:"+id||command==="return"||command==="settle"||command==="collect"||command==="regroup"||command==="rally"||command==="guard-back"||command==="guard-home"||command==="fort-back"||command==="fort-home"||command==="fort-prize"||command==="path-reset"||command==="dust-day"||isDustOrder(String(command))||isHasteOrder(String(command))||isGiftOrder(String(command))||isTrapOrder(String(command))||isPathOrder(String(command))||
   action==="fort-send"&&!!fortOf(Number(id))&&/^(0|[1-9]\d{0,2})(\.(0|[1-9]\d{0,2})){2}$/.test(level??"")&&command===`fort-send:${Number(id)}:${level}`||
   action==="fort-part"&&/^(0|[1-9]\d{0,2})(\.(0|[1-9]\d{0,2})){2}$/.test(id??"")&&command==="fort-part:"+id||
   action==="fort-spy"&&/^\d{1,4}$/.test(id??"")&&command==="fort-spy:"+Number(id)||
   action==="hunt"&&/^(0|[1-9]\d{0,2})(\.(0|[1-9]\d{0,2})){2}$/.test(id??"")&&command==="hunt:"+id||
   action==="trophy"&&/^(0|[1-9]\d{0,5})$/.test(id??"")&&command==="trophy:"+id||
   action==="spy"&&isCell(Number(id))&&command==="spy:"+Number(id)||
   action==="guard"&&isCell(Number(id))&&/^(0|[1-9]\d{0,2})(\.(0|[1-9]\d{0,2})){2}$/.test(level??"")&&command===`guard:${Number(id)}:${level}`||
   action==="strike"&&isCell(Number(id))&&/^(0|[1-9]\d{0,2})(\.(0|[1-9]\d{0,2})){2}$/.test(level??"")&&command===`strike:${Number(id)}:${level}`||
   action==="move"&&isCell(Number(id))&&(level===undefined?command==="move:"+Number(id):/^\d{1,4}$/.test(level)&&command===`move:${Number(id)}:${level}`)||
   action==="march"&&isPlace(id)&&/^(0|[1-9]\d{0,2})(\.(0|[1-9]\d{0,2})){2}$/.test(level??"")&&command===`march:${id}:${level}`||
   (build||speed)&&ALL_BUILDINGS.includes(id)&&(LATER.includes(id)?/^[1-5]$/:id==="den"?/^([2-9]|10)$/:/^[2-5]$/).test(level??"")&&command===`${action}:${id}:${level}`||
   action==="train"&&UNITS.includes(id)&&/^[1-9]\d{0,2}$/.test(level??"")&&Number(level)<=MAX_ORDER&&command===`train:${id}:${level}`||
   action==="recall"&&Number.isSafeInteger(Number(id))&&Number(id)>=0&&command==="recall:"+Number(id)||
   action==="raid"&&Object.hasOwn(RAIDS,id??"")&&(level===undefined?command==="raid:"+id:LEADERS.includes(level)&&command===`raid:${id}:${level}`)||
   action==="disband"&&/^(0|[1-9]\d{0,2})(\.(0|[1-9]\d{0,2})){2}$/.test(id??"")&&command==="disband:"+id||
   action==="recruit"&&LEADERS.includes(id)&&command==="recruit:"+id;
  if(!uuid.test(requestId??"")||!known)throw Error("invalid_request");
  const identity=await verifySession(proof);
  if(identity?.provider!=="telegram"||typeof identity.subject!=="string")throw Error("invalid_credentials");
  return store.transaction(identity,async tx=>{
   const character=await tx.lockCharacter();
   if(!character)throw Error("character_not_found");
   const stored=cleanLair(await tx.readLair()),now=await tx.serverTime();
   const saved=stored&&typeof tx.readClanLevel==="function"?{...stored,clanLevel:await tx.readClanLevel()}:stored;
   if(saved?.last?.id===requestId){
    if(saved.last.result.command!==command)throw Error("request_conflict");
    return saved.last.result;
   }
   const finish=async(state,extra)=>{
    const result={command,...extra};
    await tx.saveLair({...forgetful(state,now),last:{id:requestId,result}});
    return result;
   };
   if(action==="found"){
    // Another device may have founded it: keep that lair untouched.
    if(saved)return {command,founded:true};
    // The referral mark, wallet and first lair are committed together.
    const gift=await tx.claimReferral?.(null,1);
    if(gift?.claimed===true){
     await tx.creditGold("lair:"+requestId,GIFTS[1].gold);
     return finish(newLair(now),{founded:true,welcome:GIFTS[1].gold});
    }
    return finish(newLair(now),{founded:true});
   }
   if(!saved)unavailable();
   // Raids that have arrived come first: every action sees what they left.
   const raids=saved.map&&typeof tx.readStrikes==="function"?strikeRows(await tx.readStrikes()):[];
   const s=settleLair(await settleStrikes(tx,saved,raids,now),now),{rules}=character,hero=progression(character.state.totalXp,rules);
   if(action==="herald"){
    if(typeof tx.readForts!=="function")unavailable();
    const {world,income}=settleForts(fortWorld(await tx.readForts(true)),now);
    await tx.saveForts({forts:fortRows(setHerald(world,id)),income:payments(income)});
    return finish({...s,herald:id},{herald:id});
   }
   // A thing under lock cannot be sold until its owner opens it.
   if(action==="lock"){const next=setLock(s,id,level==="on");if(!next)unavailable();return finish(next,{lock:id,on:level==="on"});}
   if(action==="bell"){const {bell:_,...rest}=s;return finish(id==="off"?rest:{...rest,bell:{l:id,to:identity.subject}},{bell:id});}
   // Everything is checked before the first payment.
   const pay=async({gold,wood,materials})=>{
    const stock=await tx.readStock();
    if(s.wood<wood||Object.entries(materials).some(([k,n])=>(stock[k]??0)<n))throw Error("insufficient_materials");
    await tx.debitGold("lair:"+requestId,gold);
    for(const [k,n] of Object.entries(materials))await tx.spendMaterial(k,n);
    return s.wood-wood;
   };
   if(trade){
    // The goods leave the backpack with the lot, the gold leaves the purse with the purchase.
    if(typeof tx.actMarket!=="function"||!s.levels.market||!s.map)unavailable();
    const ask=async(name,data)=>{const answer=await tx.actMarket(name,data);if(answer?.error)throw Error(["lot_gone","trade_limit"].includes(answer.error)?answer.error:"lair_unavailable");return answer;};
    if(trade.action==="sell"){
     const {item,n,price}=trade;
     if(n>cartOf(s.levels.market,item)||item==="wood"&&n%10)unavailable();
     if(item==="wood"?s.wood<n:((await tx.readStock())[item]??0)<n)throw Error("insufficient_materials");
     await ask("sell",{item,n,price,net:netOf(price),home:s.map.home,lots:MARKET.lots[s.levels.market-1],posts:MARKET.posts,keep:MARKET.keep});
     if(item!=="wood")await tx.spendMaterial(item,n);
     return finish(item==="wood"?{...s,wood:s.wood-n}:s,{trade:"sell",item,n});
    }
    const receive=async got=>{
     if(got.item!=="wood")await tx.gainMaterial(got.item,got.n);
     return got.item==="wood"?{...s,wood:s.wood+got.n}:s;
    };
    if(trade.action==="buy"){
     const lot=await ask("peek",{lot:trade.lot,buys:MARKET.buys});
     // The page showed this price; a lot never changes it.
     if(lot.price!==trade.price)throw Error("lot_gone");
     await tx.debitGold("lair:"+requestId,lot.price);
     const {arrives}=await ask("buy",{lot:trade.lot,road:roadMs(lot.home,s.map.home)});
     // Debit, reserve, collect and credit together. Any failure rolls all four back.
     const got=await ask("take",{lot:trade.lot});
     if(got.item!==lot.item||got.n!==lot.n)unavailable();
     return finish(await receive(got),{trade:"buy",item:got.item,n:got.n,arrives});
    }
    const got=await ask("take",{lot:trade.lot});
    if(got.gold!==undefined){if(got.gold)await tx.creditGold("lair:"+requestId,got.gold);return finish(s,{trade:"gold",gold:got.gold});}
    return finish(await receive(got),{trade:"goods",item:got.item,n:got.n});
   }
   if(clan){
    if(typeof tx.changeClan!=="function"||clan.action==="found"&&(s.levels.den<CLAN.den||clan.price!==PRICES.clan))unavailable();
    if(clan.action==="move"){
     if(!canTakeMove(s))unavailable();
     return finish({...s,clanMove:true,map:{...s.map,moved:false}},{clan:true});
    }
    if(clan.action==="help"){
     if(typeof tx.helpClan!=="function")unavailable();
     const helped=await tx.helpClan();
     if(!helped)unavailable();
     return finish(s,{clan:true,helped});
    }
    if(clan.action==="prize"){
     // The mark and the payment commit together, so a week is paid once.
     if(typeof tx.claimClanPrize!=="function"||!await tx.claimClanPrize(clan.data.week,clan.data.task))unavailable();
     const {gold,wood,dust}=CLAN_TASKS[clan.data.task];
     if(gold)await tx.creditGold("lair:"+requestId,gold);
     return finish({...addHaste(addDust(s,dust),"horn"),wood:s.wood+wood},{clan:true});
    }
    if(!politeClan(clan))throw Error("clan_name_rude");
    if(clan.action==="grow"&&typeof tx.readForts==="function"){
     // The strongholds pay what they owe before the treasury is spent.
     const {world,income}=settleForts(fortWorld(await tx.readForts(true)),now);
     if(income.size)await tx.saveForts({forts:fortRows(world),income:payments(income)});
    }
    const answer=await tx.changeClan(clan.action,clan.data);
    if(answer?.clan!==true)throw Error(["clan_name_taken","clan_full","clan_treasury_low"].includes(answer?.error)?answer.error:"lair_unavailable");
    const {gold=0,wood=0}=clan.action==="found"?CLAN:clan.action==="give"?clan.data:{};
    if(s.wood<wood)throw Error("insufficient_materials");
    if(gold)await tx.debitGold("lair:"+requestId,gold);
    if(clan.action==="found")await tx.debitCrystals("clan:"+requestId,PRICES.clan);
    const left={...s,wood:s.wood-wood};
    // Before the migration of the levels nothing promises a gift, and nothing gives it.
    if(clan.action==="give"&&s.clanLevel!==undefined){
     const {state,thanks}=giveAway(left,gold+wood,now);
     if(!thanks)return finish(state,{clan:true});
     let rewarded=addDust(state,GIVE.dust);
     const items=GIVE.items.filter(id=>(state.haste?.[id]??0)<DUST_MAX);
     for(const id of items)rewarded=addHaste(rewarded,id);
     return finish(rewarded,{clan:true,dust:{q:rewarded.dust.q-(state.dust?.q??0)},items});
    }
    return finish(left,{clan:true});
   }
   if(pack){
    // The mark in the database and the payment commit together, so it pays once.
    if(typeof tx.claimReferral!=="function")unavailable();
    const answer=await tx.claimReferral(pack.key,pack.level);
    if(answer?.claimed!==true)throw Error(answer?.error==="reward_limit"?"reward_limit":"lair_unavailable");
    const {loot}=pack;
    await tx.creditGold("lair:"+requestId,loot.gold);
    for(const [k,n] of Object.entries(loot.materials))await tx.gainMaterial(k,n);
    return finish({...s,wood:s.wood+loot.wood},{loot});
   }
   if(action==="pack-circles"){
    if(typeof tx.claimCircles!=="function")unavailable();
    const answer=await tx.claimCircles(),n=answer?.claimed;
    if(!(Number.isSafeInteger(n)&&n>0&&n<=CIRCLE.day))throw Error(answer?.error==="reward_limit"?"reward_limit":"lair_unavailable");
    const loot=circlePay(n);
    await tx.creditGold("lair:"+requestId,loot.gold);
    return finish(s,{loot});
   }
   const {army}=s,barracks=s.levels.barracks;
   const lead=async()=>leading(s,heroBonus(combatStats(character.state.totalXp,armyGear(await tx.readEquipmentBonuses()),rules)));
   if(action==="traps"){
    const from=Number(id),to=Number(level);
    if((s.traps??0)!==from||to>TRAPS_PER*s.levels.wall)unavailable();
    return finish({...s,wood:await pay(trapCost(to-from)),traps:to},{traps:to-from});
   }
   if(action==="dust-day"){
    const next=dailyDust(s,now);
    if(!next)unavailable();
    return finish(next,{dust:true});
   }
   if(action==="dust"){
    const next=hurry(s,id,level,now);
    if(!next)unavailable();
    return finish(settleLair(next.state,now),{dust:true,end:next.end});
   }
   if(action==="chest"||action==="week"){
    const step=action==="week"&&typeof tx.readLogin==="function"?await tx.readLogin(new Date(today(now)*86400000).toISOString().slice(0,10)):0;
    const next=action==="chest"?openChest(s,Number(id),now,random):weekGift(s,Number(id),step,hero.level,now);
    if(!next)unavailable();
    const gold=next.gifts.reduce((n,g)=>n+(g.gold??0),0);
    if(gold)await tx.creditGold("lair:"+requestId,gold);
    for(const g of next.gifts)for(const [k,n] of Object.entries(g.materials??{}))await tx.gainMaterial(k,n);
    return finish(stow(next.state,next.gifts),{gifts:next.gifts});
   }
   if(action==="haste"){
    const [, , ,stamp]=command.split(":"),target=stamp===undefined?null:level,deadline=Number(stamp??level);
    let forts;
    if(target?.startsWith("fort")){
     if(typeof tx.readForts!=="function")unavailable();
     forts=settleForts(fortWorld(await tx.readForts(true)),now);
    }
    const next=hasten(s,id,deadline,now,target,ms=>hurryFort(forts.world,s,target,deadline,now,ms));
    if(!next)unavailable();
    if(forts)await tx.saveForts({forts:fortRows(next.world),income:payments(forts.income)});
    return finish(hasteKind(id)==="feather"?settleLair(next.state,now):next.state,{haste:id,end:next.end});
   }
   if(action==="path"||action==="path-reset"){
    // The level in the request makes a doubled press harmless.
    const next=action==="path"?learn(s,id,Number(level),hero.level):forget(s,now);
    if(!next)unavailable();
    return finish(next,{path:true});
   }
   if(["hunt","rally","trophy"].includes(action)){
    if(!s.map||typeof tx.readHunters!=="function")unavailable();
    const {map}=s,h=army.boss,round=bossRound(now);
    if(action==="rally"){
     if(!h||h.end>now)unavailable();
     const {wounded,healthy}=wound(h.units,h.hurt),hurt=total(wounded);
     return finish({...s,army:{...army,boss:null,units:joinUnits(army.units,healthy),hurt:hurt?addHurt(army.hurt,{units:wounded,from:now,until:now+quicker(s,"herbs",leadership().heal)}):army.hurt}},{dmg:h.dmg,wounded:hurt});
    }
    const others=bossRecords(await tx.readHunters());
    if(action==="trophy"){
     const n=Number(id),won=rewardFor(map.boss,others,n,now);
     if(!won)unavailable();
     const loot=bossReward(won.stage,won.own);
     if(loot.gold)await tx.creditGold("lair:"+requestId,loot.gold);
     for(const [k,q] of Object.entries(loot.materials))await tx.gainMaterial(k,q);
     const dust=bossDust(won.stage);
     return finish(addHaste(addDust({...s,map:{...map,boss:markPaid(map.boss,n)}},dust),"feather"),{stage:won.stage,loot,dust});
    }
    const units=Object.fromEntries(id.split(".").map((n,i)=>[UNITS[i],Number(n)])),there=now+moonRoad(walk(map.home,bossCell(round.n)),now);
    if(h||total(units)<MIN_SQUAD||UNITS.some(u=>units[u]>army.units[u])||there>=round.until||(roundOf(map.boss,round.n)?.hits.length??0)>=BOSS.tries||
     bossState([map.boss,...others],round.n,now).dead)unavailable();
    const have=restoreEnergy(character.state,now,rules);
    if(have.energy<BOSS.energy)throw Error("insufficient_energy");
    await tx.saveState({...character.state,...have,energy:have.energy-BOSS.energy});
    const power=squadPower(units,await lead()),dmg=Math.max(1,Math.round(bossDamage(power)*(.85+random()*.3))),leave=there+BOSS.fight,end=leave+there-now;
    // The blow is written down at once and starts to count when the squad arrives.
    return finish({...s,map:{...map,boss:addBlow(map.boss,round.n,there,dmg)},army:{...army,units:Object.fromEntries(UNITS.map(u=>[u,army.units[u]-units[u]])),
     boss:{units,start:now,there,leave,end,dmg,hurt:bossWounds(power,total(units))}}},{end});
   }
   if(["spy","strike","regroup"].includes(action)){
    if(!s.map||typeof tx.lockRival!=="function")unavailable();
    const {map}=s,k=army.strike;
    if(action==="regroup"){
     if(!k||k.end>now)unavailable();
     // Whoever comes first counts the battle; the row lock keeps it single.
     const rival=await tx.lockRival(k.v);
     let theirs=null;
     try{
      const before=cleanLair(rival?.state);
      theirs=await settleStrikes(tx,before,strikeRows(rival?.strikes??[]),now);
     }catch(e){if(e?.message!=="invalid_lair_state")throw e;console.error("STRIKE_RIVAL_INVALID");}
     const out=strikeOutcome(k,theirs);
     if(theirs?.map){
      const {[k.there]:claimed,...pendingRaids}=theirs.map.pendingRaids??{};
      if(k.plunder&&!claimed)unavailable();
      await tx.saveRival(k.v,{...theirs,map:{...theirs.map,pendingRaids}});
     }else if(k.plunder&&rival?.state)unavailable();
     if(out.loot.gold)await tx.creditGold(k.plunder?"raid:win:"+k.v+":"+k.there:"lair:"+requestId,out.loot.gold);
     return finish(returnStrike(s,k,out,now),{won:out.won,wounded:total(out.wounded),...(out.dead?{dead:out.dead}:{}),loot:out.loot,name:k.name,...(out.traps?{traps:out.traps}:{})});
    }
    const cell=Number(id),found=await tx.lockTarget(districtOf(map),cell),target=found&&worldRow(found.row);
    if(!target||typeof tx.readMates==="function"&&(await tx.readMates()).includes(target.key))unavailable();
    const theirLevel=levelOf(target,now),guard=guardOf(target,found.strikes,now),block=strikeBlock(s.levels.den,{level:theirLevel,...guard},now);
    if(action==="spy"){
     if(block&&block!=="shield"&&block!=="busy")unavailable();
     const rival=await tx.lockRival(target.key),seen=settleLair(applyStrikes(cleanLair(rival.state),strikeRows(rival.strikes),now),now),help=guardsAt(seen,guardRows(rival.strikes),now);
     await tx.debitGold("lair:"+requestId,STRIKE.spy);
     const spy={home:cell,at:now,level:seen.levels.den,units:unitList(seen.army.units),defense:guarded(seen,help),wood:woodAtRisk(seen),wall:seen.levels.wall,traps:seen.traps??0,...(help.length?{help:help.reduce((n,g)=>n+g.fit,0)}:{})};
     return finish({...s,map:{...map,spy}},{spy});
    }
    const units=Object.fromEntries(level.split(".").map((n,i)=>[UNITS[i],Number(n)]));
    if(block||k||army.guard?.v===target.key||map.calm>now||total(units)<MIN_SQUAD||UNITS.some(u=>units[u]>army.units[u]))unavailable();
    const have=restoreEnergy(character.state,now,rules);
    if(have.energy<STRIKE.energy)throw Error("insufficient_energy");
    await tx.saveState({...character.state,...have,energy:have.energy-STRIKE.energy});
    const {attack,carry}=squadPower(units,await lead());
    const there=now+strikeWalk(map.home,cell),leave=there+STRIKE.fight,end=leave+there-now;
    // The neighbour hears of it once this order is saved, if they asked for it.
    if(tell){let bell=null;try{bell=cleanLair((await tx.lockRival(target.key))?.state)?.bell;}catch(e){if(e?.message!=="invalid_lair_state")throw e;}if(bell)tell({key:target.key,to:bell.to,language:bell.l,there,now});}
    // Whoever goes to war gives up their own shield. Strength decides the raid; roll only keeps a server of the time of dice working.
    return finish({...s,map:{...map,shield:0},
     army:{...army,units:Object.fromEntries(UNITS.map(u=>[u,army.units[u]-units[u]])),
      strike:{v:target.key,home:cell,name:String(target.name),level:theirLevel,units,start:now,there,leave,end,attack,carry,roll:5000,gold:0,plunder:true,mortal:true}}},{end});
   }
   if(["guard","guard-back","guard-home"].includes(action)){
    if(!s.map||typeof tx.saveGuarded!=="function"||typeof tx.readMates!=="function")unavailable();
    const g=army.guard;
    if(!g!==(action==="guard"))unavailable();
    if(action==="guard-back"){
     if(g.end!==undefined)unavailable();
     // From the road it turns around at once, otherwise the way back is as long as the way there.
     const end=now+(now>=g.there?(g.road??g.there-g.start):now-g.start);
     return finish({...s,army:{...army,guard:{...g,gone:now,end}}},{end});
    }
    if(action==="guard-home"){
     if(g.end===undefined||g.end>now)unavailable();
     // The raids it has seen are counted first; a damaged lair simply lets the squad go.
     const host=await tx.lockRival(g.v);
     let n=0;
     try{
      const seen=await settleStrikes(tx,cleanLair(host?.state),strikeRows(host?.strikes??[]),now);
      if(seen?.map){n=wounds(seen,g.id);await tx.saveGuarded(g.v,dismiss(seen,g.id));}
     }catch(e){if(e?.message!=="invalid_lair_state")throw e;console.error("GUARDED_LAIR_INVALID");}
     const {wounded,healthy}=wound(g.units,n),hurt=total(wounded);
     return finish({...s,army:{...army,guard:null,units:joinUnits(army.units,healthy),hurt:hurt?addHurt(army.hurt,{units:wounded,from:now,until:now+quicker(s,"herbs",leadership().heal)}):army.hurt}},{wounded:hurt,name:g.name});
    }
    const cell=Number(id),found=await tx.lockTarget(districtOf(s.map),cell),target=found&&worldRow(found.row),units=Object.fromEntries(level.split(".").map((n,i)=>[UNITS[i],Number(n)]));
    if(!target||!(await tx.readMates()).includes(target.key)||levelOf(target,now)<STRIKE.den||total(units)<MIN_SQUAD||UNITS.some(u=>units[u]>army.units[u]))unavailable();
    // The row of the host stays locked, so a fourth squad can never slip in.
    const host=await tx.lockRival(target.key);
    if(guardRows(host.strikes).filter(x=>x.gone===undefined).length>=GUARD.most)throw Error("clan_full");
    const there=now+strikeWalk(s.map.home,cell);
    return finish({...s,army:{...army,units:Object.fromEntries(UNITS.map(u=>[u,army.units[u]-units[u]])),
     guard:{id:requestId.slice(0,8),v:target.key,home:cell,name:String(target.name),units,defense:squadPower(units,await lead()).defense,start:now,there}}},{end:there});
   }
   if(action==="fort-prize"){
    // Once in a lifetime: the mark of the wolf, and one key for ever in the journal of the wallet.
    if(s.palace||typeof tx.readForts!=="function"||typeof tx.creditPrize!=="function"||!prizeUntil(settleForts(fortWorld(await tx.readForts(true)),now).world,now))unavailable();
    await tx.creditPrize("palace:first",FORT_PRIZE.gold,FORT_PRIZE.crystals);
    return finish({...s,wood:s.wood+FORT_PRIZE.wood,palace:true},{prize:true});
   }
   if(action==="fort-spy"){
    // Without the price it showed, a page never gets to spend crystals.
    if(!s.map||typeof tx.readForts!=="function"||Number(id)!==FORT.scout||s.levels.den<FORT.den)unavailable();
    const scout=scoutFort(settleForts(fortWorld(await tx.readForts(true)),now).world,now);
    if(!scout)unavailable();
    await tx.debitCrystals("lair:"+requestId,FORT.scout);
    return finish({...s,map:{...s.map,scout}},{crystals:FORT.scout});
   }
   if(["fort-send","fort-back","fort-part","fort-home"].includes(action)){
    if(!s.map||typeof tx.readForts!=="function")unavailable();
    const posts=postsOf(army);
    if(action==="fort-send"?posts.length>=FORT.waves:!posts.length)unavailable();
    const {world,income}=settleForts(fortWorld(await tx.readForts(true)),now),keep=next=>tx.saveForts({forts:fortRows(next),income:payments(income)});
    if(action==="fort-back"){
     const out=recall(world,now);
     if(!out)unavailable();
     await keep(out.world);
     return finish(s,{end:out.end});
    }
    if(action==="fort-part"){
     const u=Object.fromEntries(id.split(".").map((n,i)=>[UNITS[i],Number(n)])),parts=army.parts??[],fits=k=>UNITS.every(x=>k.units[x]>=u[x])&&total(k.units)-total(u)>=MIN_SQUAD&&allOf(world,world.me).some(p=>p.w===(k.w??0)&&p.phase==="in"),mine=posts.find(fits),out=mine&&parts.length<MAX_PARTS?recallPart(world,u,now,mine.w??0):null;
     if(!out)unavailable();
     await keep(out.world);
     return finish({...s,army:{...withPosts(army,posts.map(k=>k===mine?{...k,units:out.rest}:k)),parts:[...parts,{units:out.healthy,hurt:out.wounded,start:now,end:out.end,until:out.end+quicker(s,"herbs",leadership().heal)}]}},{end:out.end});
    }
    if(action==="fort-home"){
     // Every squad that has reached the gate comes in at once.
     let next=world,units=army.units,hurt=army.hurt,wounded=0,dead=0,why=null;const left=[];
     for(const k of posts){
      const out=comeHome(next,k,now);
      if(!out){left.push(k);continue;}
      const n=total(out.wounded);next=out.world;units=joinUnits(units,out.healthy);wounded+=n;dead+=out.dead??0;why??=out.why;
      if(n)hurt=addHurt(hurt,{units:out.wounded,from:now,until:now+quicker(s,"herbs",leadership().heal)});
     }
     if(why===null)unavailable();
     await keep(next);
     return finish({...s,army:{...withPosts(army,left),units,hurt}},{f:1,why,wounded,...(dead?{dead}:{})});
    }
    const f=Number(id),units=Object.fromEntries(level.split(".").map((n,i)=>[UNITS[i],Number(n)]));
    if(s.levels.den<FORT.den||total(units)<MIN_SQUAD||UNITS.some(u=>units[u]>army.units[u]))unavailable();
    const there=now+fortWalk(s.map.home,fortOf(f).cell),used=posts.map(k=>k.w??0),w=[0,1,2].find(n=>!used.includes(n)),target=world.forts.find(x=>x.id===f),next=sendTo(world,f,{w,used,units,power:squadPower(units,await lead()),home:s.map.home,now,there});
    if(!next)unavailable();
    const have=restoreEnergy(character.state,now,rules);
    if(have.energy<FORT.energy)throw Error("insufficient_energy");
    await tx.saveState({...character.state,...have,energy:have.energy-FORT.energy});
    await keep(next);
    if(tell&&target.clan&&target.clan!==world.clan)tell({palace:target.clan,foe:world.clans.get(world.clan).name,name:world.members.get(world.me).name,there,now});
    return finish({...s,army:{...withPosts(army,[...posts,{f,...(w?{w}:{}),units,start:now,there,...(target.clan===world.clan?{}:{mortal:true})}]),units:Object.fromEntries(UNITS.map(u=>[u,army.units[u]-units[u]]))}},{end:there});
   }
   if(["settle","move","march","collect"].includes(action)){
    if(typeof tx.lockHomes!=="function")unavailable();
    const {map}=s;
    if(action==="settle"){
     if(map)return finish(s,{home:map.home});
     const home=pickHome(await tx.lockHomes(FIRST),random,c=>homeClash(c)?1:0);
     if(home===null)throw Error("district_full");
     return finish({...s,map:{...newHome(home),aligned:true,...(firstShield(s)>now?{shield:firstShield(s)}:{})}},{home});
    }
    if(!map)unavailable();
    if(action==="move"){
     const home=Number(id);
     // The first move is a gift; every next one costs crystals.
     const paid=map.moved;
     if((level===undefined?paid:!paid||Number(level)!==PRICES.move)||army.march||army.strike||army.boss||army.fort||army.guard||raids.some(r=>r.strike.there>now)||home===map.home)unavailable();
     let holder=false;
     if(zone(home)==="yellow"){
      if(typeof tx.readForts!=="function")unavailable();
      const {world}=settleForts(fortWorld(await tx.readForts(true)),now);
      holder=!!world.clan&&world.forts[0].clan===world.clan;
     }
     const plot=blockOf(home);
     if(!moveZone(home,holder)||!plot.free&&!plot.seasonal)unavailable();
     const district=districtOf(map),others=await tx.lockHomes(district);
     // In the water, on a bridge or on a road: the page does not offer such a cell.
     if(homeClash(home)||tooClose(home,others))throw Error("cell_taken");
     const mates=await localMates(tx,home,district,others);
     if(staggered(home,mates))throw Error("cell_taken");
     if(plot.seasonal){
      if(!mates.some(h=>sideBySide(home,h)))unavailable();
      for(const sector of new Set(plot.cells.map(sectorOf))){
       const {here,all}=await tx.countHomes(district,sector);
       if(placesIn(sector,now,openIn(sector,here+1,all+CAPACITY/20)).some(p=>plot.cells.includes(p.cell)))throw Error("cell_taken");
      }
     }
     if(paid)await tx.debitCrystals("move:"+requestId,PRICES.move);
     // Free or paid, whoever has just moved leaves the neighbours alone for a while.
     return finish({...s,map:{...map,home,aligned:true,moved:true,calm:now+MOVE_CALM}},{home});
    }
    if(action==="march"){
     const units=Object.fromEntries(level.split(".").map((n,i)=>[UNITS[i],Number(n)])),point=isLive(id,now)?pointOf(id):null;
     if(!point||army.march||total(units)<MIN_SQUAD||UNITS.some(k=>units[k]>army.units[k]))unavailable();
     const district=districtOf(map),sector=sectorOf(point.cell),{here,all}=await tx.countHomes(district,sector);
     // The page may be a little behind: a place that has just closed still counts.
     if(!isLive(id,now,openIn(sector,here+1,all+CAPACITY/20)))unavailable();
     // A seasonal resource slot sleeps while an allied base occupies it.
     if([map.home,...await tx.lockHomes(district)].some(h=>near(h,point.cell)<2&&blockOf(h).cells.includes(point.cell)))throw Error("place_taken");
     const land=landOf(point.cell),bonus=land&&typeof tx.readForts==="function"?fortBonus(settleForts(fortWorld(await tx.readForts(false)),now).world,land):0;
     const {walk:road,work,energy,chance,loot}=marchOffer(point,map.home,squadPower(units,await lead()),leftToday(map.day,now),total(units),now,bonus);
     if(energy){
      const have=restoreEnergy(character.state,now,rules);
      if(have.energy<energy)throw Error("insufficient_energy");
      await tx.saveState({...character.state,...have,energy:have.energy-energy});
     }
     const there=now+road,leave=there+work,end=leave+road;
     // The last step before the squad leaves: only one player gets the place.
     if(!await tx.takePlace(district,id,reopens({p:id,leave})))throw Error("place_taken");
     return finish({...s,map:{...map,day:spendDay(map.day,loot,now)},
      army:{...army,units:Object.fromEntries(UNITS.map(k=>[k,army.units[k]-units[k]])),march:{p:id,units,start:now,there,leave,end,chance,loot}}},{end});
    }
    const m=army.march;
    if(!m||m.end>now)unavailable();
    const {won,wounded,healthy,loot}=finishRaid(m,random()),hurt=total(wounded);
    if(loot.gold)await tx.creditGold("lair:"+requestId,loot.gold);
    for(const [k,n] of Object.entries(loot.materials))await tx.gainMaterial(k,n);
    if(won&&typeof tx.countClanWork==="function")await tx.countClanWork(pointOf(m.p).kind==="beast"?"beasts":"places");
    const {state:base,gain}=won?foundDust(s,pointOf(m.p).level,now):{state:s,gain:null};
    return finish({...base,wood:s.wood+loot.wood,map,
     army:{...army,march:null,units:Object.fromEntries(UNITS.map(k=>[k,army.units[k]+healthy[k]])),
      hurt:hurt?addHurt(army.hurt,{units:wounded,from:now,until:now+quicker(s,"herbs",leadership().heal)}):army.hurt}},{won,wounded:hurt,loot,...(gain?{dust:gain}:{})});
   }
   if(action==="train"){
    const n=Number(level),unit=UNIT[id];
    if(army.train||barracks<unit.opens||headcount(army)+n>capacity(barracks,await lead()))unavailable();
    const wood=await pay({gold:unit.gold*n,wood:unit.wood*n,materials:Object.fromEntries(Object.entries(unit.materials).map(([k,v])=>[k,v*n]))});
    const end=now+quicker(s,"teacher",unit.ms)*n;
    return finish({...s,wood,army:{...army,train:{unit:id,n,start:now,end}}},{end});
   }
   if(action==="raid"){
    if(army.raid||total(army.units)<MIN_SQUAD)unavailable();
    // The offer is fixed at departure: later gear changes cannot move it.
    if(level!==undefined&&!Object.hasOwn(army.leaders,level))unavailable();
    const units=army.units,{ms,chance,loot}=raidOffer(id,units,await lead(),leadership(level,army.leaders[level])),end=now+ms;
    return finish({...s,army:{...army,units:Object.fromEntries(UNITS.map(k=>[k,0])),raid:{id,units,start:now,end,chance,loot,...(level?{lead:level}:{})}}},{end});
   }
   // Only warriors at home leave, and nothing is paid back for them.
   if(action==="disband"){
    const gone=Object.fromEntries(id.split(".").map((n,i)=>[UNITS[i],Number(n)])),n=total(gone);
    if(!n||UNITS.some(u=>gone[u]>army.units[u]))unavailable();
    return finish({...s,army:{...army,units:Object.fromEntries(UNITS.map(u=>[u,army.units[u]-gone[u]]))}},{disbanded:n});
   }
   if(action==="recruit"){
    const c=LEADER[id],beaten=!c.boss||await tx.hasBeaten(c.boss);
    if(leaderBlock(id,{leaders:army.leaders,barracks,beaten}))unavailable();
    const wood=await pay(c);
    return finish({...s,wood,army:{...army,leaders:{...army.leaders,[id]:0}}},{hired:true});
   }
   if(action==="recall"){
    const {raid}=army;
    // A delayed confirmation must never recall a later expedition.
    if(!raid||raid.start!==Number(id)||now>=raid.end)unavailable();
    return finish({...s,army:{...army,raid:null,units:joinUnits(army.units,raid.units)}},{recalled:true});
   }
   if(action==="return"){
    if(!army.raid||army.raid.end>now)unavailable();
    const {id:place,lead:guide}=army.raid,xp=army.leaders[guide],led=leadership(guide,xp);
    const {won,wounded,healthy,loot}=finishRaid(army.raid,random(),led.fewerHurt),hurt=total(wounded);
    const grown=guide?xp+raidXp(RAIDS[place].ms,won):0;
    if(loot.gold)await tx.creditGold("lair:"+requestId,loot.gold);
    for(const [k,n] of Object.entries(loot.materials))await tx.gainMaterial(k,n);
    const units=Object.fromEntries(UNITS.map(k=>[k,army.units[k]+healthy[k]]));
    // Loot is never lost to a full storehouse; the saws just wait.
    return finish({...s,wood:s.wood+loot.wood,army:{...army,units,raid:null,leaders:guide?{...army.leaders,[guide]:grown}:army.leaders,
     hurt:hurt?addHurt(army.hurt,{units:wounded,from:now,until:now+quicker(s,"herbs",led.heal)}):army.hurt}},
     {won,wounded:hurt,loot,...(guide?{lead:guide,xp:grown-xp,level:leaderLevel(grown),promoted:leaderLevel(grown)>leaderLevel(xp)}:{})});
   }
   if(speed){
    // Names the construction, so a late press can never pay for the next one.
    const slot=["build","second"].find(k=>s[k]?.id===id&&s[k].to===Number(level));
    if(!slot)unavailable();
    const crystals=speedCost(s[slot],now);
    await tx.debitCrystals("lair:"+requestId,crystals);
    return finish(settleLair({...s,[slot]:{...s[slot],end:now}},now),{end:now,crystals});
   }
   if(build){
    // The level in the request makes a stale or doubled press harmless.
    const to=Number(level),cost=nextCost(s,id);
    if(id==="market"&&typeof tx.actMarket!=="function"||to!==s.levels[id]+1||buildBlock(s,id,hero.level))unavailable();
    const wood=await pay(cost);
    const end=now+buildMs(s,cost.ms);
    const begun=startBuild({...s,wood},{id,to,start:now,end});
    return finish(id==="den"&&to===STRIKE.den&&begun.map?{...begun,map:{...begun.map,shield:Math.max(begun.map.shield??0,firstShield(begun))}}:begun,{end});
   }
   if(buy){
    // An older page may have shown another price: then nothing is taken.
    const cost=buy.restore?restorePrices(s.vigor,now)[buy.id]:buy.cost;
    if(buy.price!==cost)unavailable();
    const paid=()=>tx.debitCrystals("buy:"+requestId,cost);
    if(buy.restore){
     if((await tx.readWild())?.run||await classicActive(identity.subject,now,tx))unavailable();
     const fresh={...character.state,...restoreHealth(character.state,now,rules),...restoreEnergy(character.state,now,rules)},full=buy.id==="health"?hero.stats.health:rules.maxEnergy,amount=full-fresh[buy.id];
     if(amount<=0)throw Error("already_full");
     await paid();
     await tx.saveState({...fresh,[buy.id]:full,[buy.id+"At"]:now});
     return finish(buy.id==="energy"?{...s,vigor:nextVigor(s.vigor,now)}:s,{bought:buy.id,amount,crystals:cost});
    }
    // Only the last pack of wood may rise above the storehouse; nothing of it is lost.
    if(buy.id==="wood"&&s.wood+(buy.n-1)*GOODS.wood[0]>=WOOD_CAP[s.levels.store-1])unavailable();
    const stocked=Object.hasOwn(SPEED,buy.id)?stockSpeed(s,buy.id,buy.amount):null;
    if(Object.hasOwn(SPEED,buy.id)&&!stocked)unavailable();
    await paid();
    if(stocked)return finish(stocked,{bought:buy.id,amount:buy.amount,crystals:cost});
    if(buy.id==="gold")await tx.creditGold("lair:"+requestId,buy.amount);
    else if(buy.id!=="wood")await tx.gainMaterial(buy.id,buy.amount);
    return finish(buy.id==="wood"?{...s,wood:s.wood+buy.amount}:s,{bought:buy.id,amount:buy.amount,crystals:cost});
   }
   if(s.restAt>now||(await tx.readWild())?.run||await classicActive(identity.subject,now,tx))unavailable();
   const max=hero.stats.health,restored=restoreHealth(character.state,now,rules);
   const awake=restoreEnergy(character.state,now,rules),vigour=Math.min(rules.maxEnergy-awake.energy,REST_ENERGY);
   if(restored.health>=max&&vigour<=0)throw Error("already_full");
   const healed=Math.min(max-restored.health,Math.ceil(max*REST_PERCENT[s.levels.den-1]/100));
   await tx.saveState({...character.state,...awake,energy:awake.energy+vigour,...(awake.energy+vigour>=rules.maxEnergy?{energyAt:now}:{}),...restored,health:restored.health+healed});
   return finish({...s,restAt:now+restPause(s)},{healed,energy:vigour});
  });
 };
}

async function localMates(tx,home,district,others){
 // Two touching footprints can have their saved cells up to three cells apart.
 const close=others.filter(h=>near(home,h)<=3);
 if(!close.length||!tx.readMates||!tx.lockTarget)return [];
 const keys=new Set(await tx.readMates()),mates=[];
 if(keys.size)for(const h of close.sort((a,b)=>a-b)){
  const target=await tx.lockTarget(district,h);
  if(target&&keys.has(target.row.key))mates.push(h);
 }
 return mates;
}
// Undo only BASTET's temporary test placement. A later manual move
// (including a deliberate return to the test square) must always win.
const testHome=69*SIZE+122,originalHome=73*SIZE+117;
export function restoreCandidate(map,name){
 return name==="BASTET"&&map?.aligned===true&&!map.testReturned&&districtOf(map)===FIRST&&map.home===testHome;
}
async function restoreTestHome(tx,map,army){
 if(!map||army.march||army.strike||army.boss||army.guard||army.fort||army.parts?.length)return map;
 const world=fortWorld(await tx.readForts(true));
 if(!restoreCandidate(map,world.members.get(world.me)?.name))return map;
 const others=await tx.lockHomes(FIRST);
 if(!canLive(originalHome,true)||tooClose(originalHome,others)||(await tx.readStrikes()).length)return map;
 return {...map,home:originalHome,testReturned:true};
}
// A lair that was settled before the rules of the ground and stands in a river, on a bridge or on a road
// steps once to the nearest good square of the same land, beside its clanmate when it stood beside one.
// Free of charge, and the gift of the first move stays. Who has squads away or an enemy on the way waits.
export const shaky=map=>Number.isInteger(map?.home)&&homeClash(map.home)!=="";
const STEP_ASIDE=14;
export async function firmGround(tx,map,army){
 if(!shaky(map)||army.march||army.strike||army.boss||army.guard||army.fort||army.parts?.length)return map;
 const district=districtOf(map),others=await tx.lockHomes(district);
 if((await tx.readStrikes()).length)return map;
 const from=at(blockOf(map.home).cells[0]),mates=await localMates(tx,map.home,district,others),list=[];
 for(let y=-STEP_ASIDE;y<=STEP_ASIDE;y++)for(let x=-STEP_ASIDE;x<=STEP_ASIDE;x++){
  const X=from.x+x,Y=from.y+y,c=Y*SIZE+X;
  if(X<1||Y<1||X>SIZE-2||Y>SIZE-2||zone(c)!==zone(map.home)||!canLive(c,true)||blockOf(c).cells[0]!==c||homeClash(c)||tooClose(c,others))continue;
  list.push([mates.some(h=>sideBySide(c,h))?0:1,x*x+y*y,c]);
 }
 list.sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]);
 for(const [,,c] of list.slice(0,24))if(!staggered(c,await localMates(tx,c,district,others)))return {...map,home:c};
 return map;
}
export async function payLairRewards(tx,welcomeDue,align=false){
 if(!await tx.lockCharacter())return;
 const raw=await tx.readLair(),saved=cleanLair(raw);
 if(!saved)return;
 let next=raw;
 if(raw.dust?.e>0)next={...next,dust:saved.dust};
 if(align){
  const map=await firmGround(tx,await restoreTestHome(tx,raw.map,saved.army),saved.army);
  if(map!==raw.map)next={...next,map};
 }
 if(!saved.wallPaid&&settleLair(saved,await tx.serverTime()).levels.wall>0){
  await tx.creditPrize("lair:wall:first",0,WALL_PRIZE);
  next={...next,wallPaid:true};
 }
 if(next!==raw)await tx.saveLair(next);
 if(welcomeDue&&tx.claimReferral){
  for(const level of [1,5]){
   const gift=await tx.claimReferral(null,level);
   if(gift?.claimed===true)await tx.creditGold("lair:welcome:"+level,GIFTS[level].gold);
  }
 }
 return next.map?.home!==raw.map?.home;
}
