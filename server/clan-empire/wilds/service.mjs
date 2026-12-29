import {isForm} from "../../../release/clan-empire-preview/appearance.mjs";
import {combatStats} from "../combat-stats.mjs";
import {restoreHealth} from "../health.mjs";
import {progression,grantExperience,spendEnergy,restoreEnergy} from "../rules.mjs";
import {TIERS} from "./animals.mjs";
import {findQuest,choose,fight,settle,sceneOf,tierOpen,hunterRank,trapCost,MOVES,SKIP_ENERGY} from "./engine.mjs";
import {moonOf,moonFury,moonGift} from "../../../release/clan-empire-preview/moon.mjs";
import {guestChoice} from "../../../release/clan-empire-preview/guest.mjs";
import {pitChoice} from "../../../release/clan-empire-preview/camp-pits.mjs";
import {flameChoice,flameGift,blessing} from "../../../release/clan-empire-preview/flame.mjs";
import {allowedNickname} from "../nickname.mjs";
import {PRICES} from "../prices.mjs";
import {cleanState,runView} from "./view.mjs";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
export const WILD_ACTIONS=Object.freeze(["start","choose","move","leave","camp","guest","flame","pit","hero"]);
export const CAMP=Object.freeze({cook:{meat:5},trade:{trophy:1}});
// What is chosen in the camp itself, outside a hunt.
const OFFERS=Object.freeze({guest:guestChoice,flame:flameChoice,pit:pitChoice});
const invalid=()=>{throw Error("invalid_request");},unavailable=()=>{throw Error("enemy_unavailable");};
// Transaction contract is the hunt store's: the character row stays locked, and
// the run, its rewards and its receipt commit together. A run is one JSON value
// on that row, so a restart or a second device always continues the same hunt.
export function createWildService({verifySession,store,random,classicActive=async()=>false,moonAt=moonOf}){
 if(typeof verifySession!=="function"||typeof store?.transaction!=="function"||typeof random!=="function")throw Error("invalid_configuration");
 return async function wild({proof,requestId,action,arg,step,run:runId}){
  if(!uuid.test(requestId??"")||!WILD_ACTIONS.includes(action)||typeof arg!=="string")invalid();
  const inRun=["choose","move","leave"].includes(action);
  if(inRun?!Number.isInteger(step)||step<0||step>99||!uuid.test(runId??""):step!==undefined||runId!==undefined)invalid();
  const identity=await verifySession(proof);
  if(identity?.provider!=="telegram"||typeof identity.subject!=="string")throw Error("invalid_credentials");
  return store.transaction(identity,async tx=>{
   const character=await tx.lockCharacter();
   if(!character)throw Error("character_not_found");
   const {rules}=character,saved=cleanState(await tx.readWild()),level=progression(character.state.totalXp,rules).level;
   const stock=await tx.readStock();
   const show=run=>({...runView(run,{health:run.health,rank:run.player.rank}),ongoing:true,stock:{meat:stock.meat??0,claw:stock.claw??0,trophy:stock.trophy??0}});
   const spend=async(id,n)=>{if((stock[id]??0)<n)throw Error("insufficient_materials");await tx.spendMaterial(id,n);stock[id]-=n;};
   if(action==="camp")return camp();
   if(Object.hasOwn(OFFERS,action))return daily(action);
   if(action==="hero")return hero();
   const id=inRun?runId:requestId;
   const receipt=await tx.readReceipt(id);
   if(receipt){if(!receipt.wild)unavailable();return {...receipt,lootItemId:await tx.readLoot(id)};}
   const now=await tx.serverTime();
   if(action==="start"){
    // Another device may already be on a trail: join it instead of losing it.
    if(saved.run)return show(saved.run);
    const tier=Number(arg),rank=hunterRank(saved.xp);
    if(!/^[1-5]$/.test(arg)||!tierOpen(tier,level,rank)||await classicActive(identity.subject,now,tx))unavailable();
    const restored=restoreHealth(character.state,now,rules);
    if(!restored.health)throw Error("character_recovering");
    const energy=spendEnergy(character.state,"hunt",now,{...rules,costs:{...rules.costs,hunt:TIERS[tier-1].energy}});
    const base=progression(character.state.totalXp,rules).stats,stats=combatStats(character.state.totalXp,await tx.readEquipmentBonuses(),rules);
    // Stats are fixed for the whole hunt, so gear cannot be swapped mid-fight.
    const player={level,rank,maxHealth:base.health,strength:stats.strength,defense:stats.defense,mitigation:stats.mitigationPercent,base:{health:base.health,strength:base.strength,defense:base.defense}};
    const run={id,step:0,health:restored.health,player,...findQuest(tier,saved.recent,random)};
    // The whole hunt goes on under the moon it began with.
    const moon=moonAt(now),fury=moonFury(moon,level);
    if(moon)run.moon=moon;
    if(fury)run.mods={...run.mods,atk:(run.mods.atk??0)+fury};
    await tx.saveState({...character.state,...energy,...restored});
    await tx.saveWild({...saved,recent:[...saved.recent,run.quest].slice(-10),run});
    return show(run);
   }
   const current=saved.run;
   if(!current||current.id!==id)unavailable();
   // A repeated or stale press only reads the hunt; it never plays twice.
   if(current.step!==step)return show(current);
   const player={...current.player,health:current.health};
   let next;
   if(action==="leave"){
    if(current.phase==="fight")unavailable();
    next={run:current,health:current.health,outcome:"left"};
   }else if(action==="choose"){
    if(!/^[0-2]b?$/.test(arg)||!sceneOf(current))unavailable();
    const bait=arg.endsWith("b");
    if(bait)await spend("meat",1);
    next=choose(current,player,Number(arg[0]),{bait},random);
   }else{
    if(!MOVES.includes(arg)||current.phase!=="fight")unavailable();
    if(arg==="trap"){const claws=trapCost(current);if(claws)await spend("claw",claws);}
    next=fight(current,player,arg,random);
   }
   const run={...next.run,step:current.step+1,health:next.health};
   if(!next.outcome){await tx.saveWild({...saved,run});return show(run);}
   return finish(run,next.outcome);
   async function finish(run,outcome){
    const untouched=outcome==="left"&&run.step===1;
    let gain=outcome==="left"?{xp:0,gold:0,materials:{},hunterXp:0}:settle(run,{...player,level},outcome,random);
    let blessed,flame;
    if(outcome==="win"){const bless=blessing(saved.flame,now),{add,...rest}=flameGift(bless,gain,random);gain={...gain,...rest};if(add)flame={id:bless.id,add};}
    if(outcome==="win"&&run.moon){const {moon,...rest}=moonGift(run.moon,gain,random);gain={...gain,...rest};blessed=moon;}
    const victory=outcome==="win",progress=grantExperience(character.state.totalXp,gain.xp,rules);
    const energy=restoreEnergy(character.state,now,rules);
    // Turning back before the first decision costs only the walk.
    if(untouched)energy.energy=Math.min(rules.maxEnergy,energy.energy+TIERS[run.tier-1].energy-SKIP_ENERGY);
    const state={...energy,health:run.health,healthAt:now,totalXp:progress.totalXp};
    const xp=saved.xp+gain.hunterXp,first=victory&&!saved.kills[run.animal];
    const kills=victory?{...saved.kills,[run.animal]:(saved.kills[run.animal]??0)+1}:saved.kills;
    run.outcome=outcome;
    const {ongoing:_,stock:__,...view}=show(run);
    const result={...view,enemyId:run.animal,victory,outcome,rounds:(run.fight?.log??[]).map(([move,intent,dealt,received,health,enemyHealth],i)=>({turn:i+1,move:MOVES[move],intent,dealt,received,health,enemyHealth})),
     xp:gain.xp,level:progress.level,reward:{gold:gain.gold,crystals:0},materials:gain.materials,hunterXp:gain.hunterXp,hunterRank:hunterRank(xp),rankUp:hunterRank(xp)>hunterRank(saved.xp),first,state,...(blessed?{moon:blessed}:{}),...(flame?{bless:flame}:{})};
    await tx.saveState(state);
    if(gain.gold)await tx.creditReward(id,result.reward);
    await tx.insertReceipt(id,result);
    await tx.creditMaterials(id,gain.materials);
    await tx.saveWild({...saved,xp,kills,run:null});
    if(!["win","loss","timeout"].includes(outcome))return result;
    await tx.recordHuntChronicle(id,result,rules);
    await tx.recordAchievement(id,result,rules,true);
    return {...result,lootItemId:await tx.awardLoot(id,level)};
   }
   // The night guest, the camp fire and its pits: the choice, its gift and the day are saved together. A
   // repeated request reads the first answer; a second device finds the story told.
   async function daily(kind){
    if(saved[kind]?.last?.id===requestId)return saved[kind].last.result;
    const now=await tx.serverTime(),made=OFFERS[kind](saved[kind],arg,now);
    if(!made)unavailable();
    const {gold,xp,...materials}=made.gift,result={wild:true,...(made.result??{guest:made.story,pick:made.pick,gift:made.gift})};
    if(gold)await tx.creditReward(kind+":"+requestId,{gold,crystals:0});
    for(const [id,n] of Object.entries(materials))await tx.gainMaterial(id,n);
    if(made.cost){if(made.cost.crystals)await tx.debitCrystals("pit:"+requestId,made.cost.crystals);if(made.cost.meat)await spend("meat",made.cost.meat);if(made.cost.gold)await tx.debitGold("cook:"+requestId,made.cost.gold);}
    // Bank the old flame's recovery before replacing its time window.
    if(kind==="flame"&&result.flame==="moon"){
     await tx.saveState({...character.state,...restoreEnergy(character.state,now,rules)});
    }
    if(made.energy){
     // A meal never lifts energy above the usual limit, and is not wasted on a full wolf.
     const had=restoreEnergy(character.state,now,rules);
     result.energy=Math.min(rules.maxEnergy-had.energy,made.energy);
     if(result.energy<1)throw Error("already_full");
     await tx.saveState({...character.state,...had,energy:had.energy+result.energy});
    }
    if(xp){
     const progress=grantExperience(character.state.totalXp,xp,rules);
     await tx.saveState({...character.state,totalXp:progress.totalXp});
     await tx.recordLevel(kind,requestId,progress.level);
    }
    await tx.saveWild({...saved,[kind]:{...made.saved,last:{id:requestId,result}}});
    return result;
   }
   // Another name ("n2.NAME") or look ("f2.silver") of the hero, with the price
   // the player saw. Payment and change commit together; the same one is refused.
   async function hero(){
    if(saved.hero?.id===requestId)return saved.hero.result;
    const [,sign,price,text]=/^([nf])(\d{1,4})\.(.*)$/su.exec(arg)??[],kind=sign==="n"?"name":"form",value=text?.trim();
    if(!sign)invalid();
    if(typeof tx.changeHero!=="function"||Number(price)!==PRICES[kind])unavailable();
    if(kind==="name"?!allowedNickname(value):!isForm(value))throw Error("name_rejected");
    await tx.debitCrystals(kind+":"+requestId,PRICES[kind]);
    if(!await tx.changeHero(kind==="name"?value:null,kind==="form"?value:null))unavailable();
    const result={wild:true,hero:kind,value};
    await tx.saveWild({...saved,hero:{id:requestId,result}});
    return result;
   }
   // Two campfire deals keep meat and trophies useful outside a hunt.
   async function camp(){
    if(!Object.hasOwn(CAMP,arg))invalid();
    if(saved.camp?.id===requestId)return saved.camp.result;
    const now=await tx.serverTime();
    if(saved.run||await classicActive(identity.subject,now,tx))unavailable();
    const result={wild:true,camp:arg};
    if(arg==="cook"){
     const max=progression(character.state.totalXp,rules).stats.health,restored=restoreHealth(character.state,now,rules);
     if(restored.health>=max)throw Error("already_full");
     await spend("meat",CAMP.cook.meat);
     result.healed=Math.min(max-restored.health,Math.ceil(max*.35));
     await tx.saveState({...character.state,...restoreEnergy(character.state,now,rules),...restored,health:restored.health+result.healed});
    }else{
     await spend("trophy",CAMP.trade.trophy);
     result.gold=40+level*4;
     await tx.creditReward("trophy:"+requestId,{gold:result.gold,crystals:0});
    }
    await tx.saveWild({...saved,camp:{id:requestId,result}});
    return result;
   }
  });
 };
}
