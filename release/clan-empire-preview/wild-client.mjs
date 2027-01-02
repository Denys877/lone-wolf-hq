import {isRemedyStock} from "./remedies.mjs";
import {apiBase} from "./api-base.mjs";
import {isMoonGift} from "./moon.mjs";
import {isGuestResult,isGuestView} from "./guest.mjs";
import {BLESS,isFlameGift,isFlameResult,isFlameView} from "./flame.mjs";
import {isPitResult,isPitView} from "./camp-pits.mjs";
// Wild hunts travel through the hunt journal as one short string:
//  wild:start:TIER | wild:choose:0b:STEP:RUN | wild:move:strike:STEP:RUN | wild:leave:x:STEP:RUN | wild:camp:cook | wild:guest:3b | wild:flame:t3b | wild:pit:bmoon |
//  wild:hero:n2.NAME (another name, any letters) | wild:hero:f2.silver (another look); 2 is the price shown
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const word=/^[a-z][a-z_]{0,39}$/;
const outcomes=["win","loss","timeout","lost","retreat","spared","left"];
const materials=["hide","bone","fang","ore","essence","meat","claw","trophy"];
export const isWildCommand=command=>String(command).startsWith("wild:");
const int=n=>Number.isSafeInteger(n)&&n>=0;
const plain=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const need=ok=>{if(!ok)throw Error("invalid_response");};
const name=v=>typeof v==="string"&&word.test(v);
function counts(v,ids){need(plain(v)&&Object.entries(v).every(([id,n])=>ids.includes(id)&&int(n)));}
function rounds(list){
 need(Array.isArray(list)&&list.length<=100);
 for(const [i,r] of list.entries())need(plain(r)&&r.turn===i+1&&name(r.move)&&name(r.intent)&&["dealt","received","health","enemyHealth"].every(k=>int(r[k])));
}
function freeze(v){if(v&&typeof v==="object"){Object.values(v).forEach(freeze);Object.freeze(v);}return v;}
export function validateWild(r){
 need(plain(r)&&r.wild===true);
 if(r.camp!==undefined){
  need(r.camp==="cook"?int(r.healed):r.camp==="trade"&&int(r.gold));
  return freeze(r);
 }
 if(r.guest!==undefined){need(isGuestResult(r));return freeze(r);}
 if(r.pit!==undefined){need(isPitResult(r));return freeze(r);}
 if(r.hero!==undefined){need(["name","form"].includes(r.hero)&&typeof r.value==="string"&&r.value.length>0&&r.value.length<=64);return freeze(r);}
 if(r.flame!==undefined){need(isFlameResult(r));return freeze(r);}
 need(uuid.test(r.run)&&int(r.step)&&name(r.quest)&&name(r.place)&&name(r.weather)&&int(r.health)&&int(r.maxHealth)&&r.health<=r.maxHealth);
 need([r.tier,r.danger].every(n=>int(n)&&n>=1&&n<=5)&&(r.animal===null||name(r.animal))&&(r.condition===null||name(r.condition)));
 if(r.last!==null){
  const l=r.last;
  need(plain(l));
  if(l.kind==="choice")need(["scene","event"].includes(l.where)&&name(l.scene)&&[0,1,2].includes(l.index)&&typeof l.ok==="boolean"&&Array.isArray(l.effects)&&l.effects.every(name)&&Number.isSafeInteger(l.health));
  else need(l.kind==="move"&&name(l.move)&&name(l.intent)&&Array.isArray(l.notes)&&l.notes.every(name)&&[l.dealt,l.received,l.health,l.enemy].every(int));
 }
 if(r.phase==="done"){
  need(outcomes.includes(r.outcome)&&r.victory===(r.outcome==="win")&&name(r.enemyId)&&[r.xp,r.level,r.hunterXp,r.hunterRank,r.reward?.gold,r.reward?.crystals].every(int));
  counts(r.materials,materials);rounds(r.rounds);need(r.moon===undefined||isMoonGift(r.moon));need(r.bless===undefined||plain(r.bless)&&BLESS.ids.includes(r.bless.id)&&isFlameGift(r.bless.add,4));
  return freeze(r);
 }
 need(r.ongoing===true);counts(r.stock,["meat","claw","trophy"]);
 if(r.phase==="fight"){
  const f=r.fight;
  need(plain(f)&&[f.turn,f.turns,f.hp,f.max,f.traps,f.trapCost,f.flight,f.flightMax].every(int)&&f.hp<=f.max&&(f.intent===null||name(f.intent)));
 }else need(["scene","event"].includes(r.phase)&&name(r.scene)&&Array.isArray(r.choices)&&r.choices.length===3&&r.choices.every(n=>int(n)&&n<=100));
 return freeze(r);
}
export function validateHunter(h){
 need(plain(h)&&[h.xp,h.rank,h.from,h.species,h.speciesTotal].every(int)&&(h.next===null||int(h.next))&&Array.isArray(h.tiers)&&h.tiers.length<=9);
 need(h.tiers.every(t=>plain(t)&&[t.id,t.level,t.rank,t.energy].every(int)));
 if(h.book!==undefined)need(Array.isArray(h.book)&&h.book.length<=99&&h.book.every(b=>plain(b)&&name(b.id)&&int(b.kills)&&b.kills>0));
 need(h.guest===undefined||isGuestView(h.guest));need(h.flame===undefined||isFlameView(h.flame));need(h.pits===undefined||isPitView(h.pits));need(h.sips===undefined||int(h.sips));need(h.mend===undefined||int(h.mend));need(h.remedies===undefined||isRemedyStock(h.remedies));need(h.fire===undefined||h.fire===true);need(h.quests===undefined||h.quests===true);need(h.hero===undefined||plain(h.hero)&&int(h.hero.name)&&int(h.hero.form));
 if(h.run!==null)validateWild(h.run);
 return freeze(h);
}
export function parseWildCommand(command){
 const own=/^wild:hero:([nf]\d{1,4}\..{1,64})$/su.exec(command);
 if(own)return {action:"hero",arg:own[1]};
 const [,action,arg,step,run,...tail]=String(command).split(":");
 const inRun=["choose","move","leave"].includes(action);
 if(tail.length||typeof arg!=="string"||!/^[a-z0-9]{1,16}$/.test(arg)||!inRun&&(!["start","camp","guest","flame","pit"].includes(action)||step!==undefined)||
    inRun&&(!/^\d{1,2}$/.test(step??"")||!uuid.test(run??"")))throw Error("invalid_request");
 return {action,arg,...(inRun?{step:Number(step),run}:{})};
}
export function createWildClient({apiOrigin,getCredentials,fetchImpl=fetch}){
 const base=apiBase(apiOrigin);
 return Object.freeze({async act(command,requestId){
  const body=parseWildCommand(command);
  if(!uuid.test(requestId))throw Error("invalid_request");
  const c=await getCredentials();
  if(c?.provider!=="telegram_session"||typeof c.proof!=="string"||!c.proof||c.proof.length>16384)throw Error("authentication_required");
  let r;try{r=await fetchImpl(base+"/v1/wild/act",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...body,requestId,proof:c.proof}),credentials:"omit",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(10000)});}catch{throw Error("service_unavailable");}
  if(r.status===401)throw Error("authentication_required");
  if(r.status===429)throw Error("rate_limited");
  let d;try{d=await r.json();}catch{throw Error(r.ok?"invalid_response":"service_unavailable");}
  // A refused name or look was rolled back as a whole: the shown data still holds.
  const refuse=error=>Object.assign(Error(error),body.action==="hero"?{refused:true}:{});
  if(r.status===409&&d?.error==="name_rejected")throw refuse("name_rejected");
  // Only refusals made before the commit may discard a pending request.
  if(r.status===409&&["enemy_unavailable","character_recovering","insufficient_energy","insufficient_materials","insufficient_gold","insufficient_crystals","already_full","character_not_found"].includes(d?.error))throw refuse("hunt_unavailable");
  if(!r.ok)throw Error("service_unavailable");
  return validateWild(d?.wild);
 }});
}
