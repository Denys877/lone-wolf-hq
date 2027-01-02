import {ANIMALS,INTENTS,TIERS,mercy,PLACES,WEATHER,CONDITIONS} from "./animals.mjs";
import {QUESTS,EVENTS} from "./quests.mjs";
// Pure rules: (run, player, move, random) -> next run or a final outcome.
// The service owns time, storage, energy and rewards. Nothing here trusts a client.
export const MOVES=Object.freeze(["strike","power","guard","dodge","aim","trap","retreat"]);
export const TRAP_CLAWS=2,SKIP_ENERGY=2,MAX_RANK=10;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
export const rankXp=rank=>20*rank*(rank+1);
export function hunterRank(xp){let r=0;while(r<MAX_RANK&&xp>=rankXp(r+1))r++;return r;}
export const tierOpen=(tier,level,rank)=>!!TIERS[tier-1]&&level>=TIERS[tier-1].level&&rank>=TIERS[tier-1].rank;
function weighted(table,random){
 const entries=Object.entries(table).map(([k,v])=>[k,typeof v==="number"?v:v.w]);
 let roll=random()*entries.reduce((n,[,w])=>n+w,0);
 for(const [k,w] of entries)if((roll-=w)<0)return k;
 return entries.at(-1)[0];
}
const pick=(list,random)=>list[Math.floor(random()*list.length)];
export function findQuest(tier,recent,random){
 const all=Object.keys(QUESTS).filter(id=>QUESTS[id].tier===tier);
 const fresh=all.filter(id=>!recent.includes(id));
 const id=pick(fresh.length?fresh:all,random),q=QUESTS[id];
 return {quest:id,tier,animal:pick(q.animals,random),place:q.place,weather:q.rules.weather??weighted(WEATHER,random),
  condition:weighted(CONDITIONS,random),scene:"start",phase:"scene",events:0,mods:{},last:null};
}
export const sceneOf=run=>run.phase==="event"?EVENTS[run.scene].scene:run.phase==="scene"?QUESTS[run.quest].scenes[run.scene]:null;
// 1..5, shown to the player before the fight.
export function danger(run){
 const m=run.mods,c=CONDITIONS[run.condition],w=WEATHER[run.weather],rules=QUESTS[run.quest].rules;
 const extra=(m.hp??0)+(m.atk??0)+(c.hp??0)+(c.atk??0)+(w.atk??0)+(m.duo?.3:0)+(run.swapped?.5:0)+(rules.waves?.3:0)+(rules.joins?.15:0)+(rules.dark?.08:0)-(m.open?.1:0);
 return clamp(Math.round(run.tier+extra*2),1,5);
}
function applyWords(run,words,player,random){
 let hp=player.health,end=null,go=null;const m=run.mods;
 for(const word of words){
  const [,name,num]=/^([a-z]+)(\d*)$/.exec(word.split(":")[0]),n=Number(num)/100;
  if(name==="go")go=word.slice(3);
  else if(name==="open"||name==="aim"||name==="ambush"||name==="duo"||name==="loot")m[name]=(m[name]??0)+1;
  else if(name==="trap")m.trap=Math.min(2,(m.trap??0)+1);
  else if(name==="far")m.far=(m.far??0)+1;
  else if(name==="weak")m.hp=(m.hp??0)-n;
  else if(name==="strong")m.hp=(m.hp??0)+n;
  else if(name==="fury")m.atk=(m.atk??0)+.12;
  // An approach can wound the hunter but never finish the hunt by itself.
  else if(name==="hurt")hp=Math.max(1,hp-Math.ceil(player.maxHealth*n));
  else if(name==="heal")hp=Math.min(player.maxHealth,hp+Math.ceil(player.maxHealth*n));
  else if(name==="clear"||name==="storm")run.weather=name;
  else if(name==="swap"){const list=Object.keys(ANIMALS).filter(id=>ANIMALS[id].tier===Math.min(5,run.tier+1));run.animal=pick(list,random);run.swapped=true;}
  else if(name==="peace")end="spared";
  else if(name==="lost")end="lost";
  else throw Error("invalid_scenario");
 }
 return {hp,end,go};
}
const habits=(run,f)=>ANIMALS[run.animal][f.hp*5<=f.max*2?"hurt":"calm"];
function nextIntent(run,f,random){
 let id=weighted(habits(run,f),random);
 if(id===f.intent)id=weighted(habits(run,f),random);
 return id;
}
function beginFight(run,player,random){
 const a=ANIMALS[run.animal],t=TIERS[run.tier-1],c=CONDITIONS[run.condition],m=run.mods,rules=QUESTS[run.quest].rules;
 const scale=clamp(1+(m.hp??0)+(c.hp??0),.5,1.8);
 // Half of the hunter's gear counts, so good equipment helps without trivialising.
 const max=Math.max(4,Math.round((player.base.strength+player.strength)/2*.7*t.blows*a.hp*scale));
 const f={hp:max,max,turn:1,intent:null,traps:1+(m.trap??0),flight:Math.min(a.flight-1,m.far??0),buff:0,log:[]};
 if(m.aim)f.aimed=true;
 if(m.duo)f.call=4;
 f.intent=m.open?"stagger":m.ambush?(a.prey?"charge":"pounce"):nextIntent(run,f,random);
 run.phase="fight";run.fight=f;run.scene=null;
 run.turns=rules.limit??12;run.wave=1;
}
function afterScene(run,player,random){
 const rules=QUESTS[run.quest].rules;
 const limit=rules.event===0?0:run.tier>=3?2:1;
 if(run.phase==="scene"&&run.events<limit||run.events>0&&run.events<limit){
  if(random()<(run.events?.3:.65)){
   const ctx={tier:run.tier,place:run.place,prey:!!ANIMALS[run.animal].prey};
   const pool=Object.fromEntries(Object.entries(EVENTS).filter(([id,e])=>id!==run.scene&&(!e.when||e.when(ctx))));
   run.phase="event";run.scene=weighted(pool,random);run.events++;return;
  }
 }
 beginFight(run,player,random);
}
export function choose(input,player,index,{bait=false}={},random){
 const run=structuredClone(input),scene=sceneOf(run),choice=scene?.[index];
 if(!choice)throw Error("enemy_unavailable");
 const track=(WEATHER[run.weather].track??0)+player.rank*.01;
 const ok=choice.chance>=1||random()<clamp(choice.chance+track+(bait?.2:0),.1,.97);
 const key=[run.phase,run.scene,index],words=ok?choice.ok:choice.fail;
 const {hp,end,go}=applyWords(run,words,player,random);
 run.last={kind:"choice",where:key[0],scene:key[1],index,ok,bait,effects:words.map(w=>w.split(":")[0].replace(/\d+$/,"")).filter(w=>w!=="go"),health:hp-player.health};
 if(end)return {run,health:hp,outcome:end};
 if(go)run.scene=go;else afterScene(run,player,random);
 return {run,health:hp,outcome:null};
}
export function trapCost(run){return run.fight?.traps>0?0:TRAP_CLAWS;}
export function fight(input,player,move,random){
 const run=structuredClone(input),f=run.fight,a=ANIMALS[run.animal],it=INTENTS[f?.intent];
 if(run.phase!=="fight"||!it||!MOVES.includes(move))throw Error("enemy_unavailable");
 const t=TIERS[run.tier-1],place=PLACES[run.place],weather=WEATHER[run.weather],rules=QUESTS[run.quest].rules;
 const notes=[],exposed=!!it.open;
 let hp=player.health,dealt=0,received=0,opened=false,snared=false;
 const armor=player.base.strength*a.armor;
 const force=Math.max(1,player.strength-armor)*(f.stag?.6:1)*(it.armor?1-it.armor:1);
 const evade=exposed?0:a.evade+(it.evade??0)+(place.evade??0)+(weather.evade??0)+(rules.dark?.05:0)+(f.blind?.2:0)-player.rank*.01;
 const attack=(mult,accuracy)=>{
  const sure=f.aimed||exposed;
  if(!sure&&random()<clamp(evade-accuracy,0,.85)){notes.push("miss");return;}
  dealt=Math.min(f.hp,Math.max(1,Math.floor(force*mult*(f.aimed?1.6:1)*(exposed?1.25:1))));
 };
 // The first tiers stay gentle for newcomers and bite harder from level six.
 const bite=mercy(player.level)*t.bite*(1+(t.growth??0)*clamp((player.level-1)/5,0,1));
 const baseBite=player.base.health*bite*a.atk*clamp(1+(run.mods.atk??0)+(CONDITIONS[run.condition].atk??0)+(place.atk??0)+(weather.atk??0)+f.buff,.6,2);
 // Armour works against the average beast of this level, never to immunity.
 const hurt=d=>d?Math.max(1,Math.round(Math.max(baseBite*.25,baseBite-(player.defense-player.base.defense)*.5)*d*(100-player.mitigation)/100)):0;
 let incoming=hurt((it.d??0)*(it.hits??1));
 const wasAimed=f.aimed;delete f.stag;delete f.blind;
 if(move==="strike"){attack(1,.1);delete f.aimed;}
 else if(move==="power"){attack(1.9,-.25);delete f.aimed;incoming=Math.round(incoming*1.25);}
 else if(move==="guard"){
  if(it.sly)notes.push("fooled");
  else if(it.heavy){attack(it.pierce?.6:1.2,1);notes.push("counter");}
  else attack(.35,.2);
  incoming=Math.round(incoming*(it.pierce?.55:.2));
  if(dealt)delete f.aimed;
 }else if(move==="dodge"){
  if(random()<clamp(.7+(it.dodge??0)+(place.dodge??0),.15,.95)){if(incoming)notes.push("dodged");incoming=0;opened=!!it.opens;}
  else if(incoming)notes.push("caught");
 }else if(move==="aim"){f.aimed=true;if(it.hide){notes.push("spotted");opened=true;}}
 else if(move==="trap"){
  if(f.traps>0)f.traps--;
  const chance=it.flee||it.heavy||exposed?1:(a.sly?.5:.75)+(place.trap??0);
  if(random()<chance){snared=true;incoming=0;notes.push("snared");}else notes.push("trap_missed");
 }else if(move==="retreat"){
  // A quick predator gets a parting bite. It cannot kill.
  if(a.fast&&!exposed){received=Math.min(hp-1,Math.ceil(hurt(.5)));hp-=received;}
  run.last={kind:"move",move,intent:f.intent,dealt:0,received,notes,health:hp,enemy:f.hp};
  return {run,health:hp,outcome:"retreat"};
 }
 f.hp-=dealt;
 if(dealt&&wasAimed&&move!=="aim")notes.push("aimed");
 const dead=f.hp<=0;let gone=false;
 if(!dead&&!snared){
  if(it.flee){
   if(dealt>=f.max*.22||dealt&&random()<.45)notes.push("cut_off");
   else{f.flight++;gone=f.flight>=a.flight;notes.push("running");}
   incoming=0;
  }
  received=Math.min(hp,incoming);
  if(received&&move!=="guard"){
   if(it.bleed){f.bleed=it.bleed;notes.push("bleeding");}
   if(it.stag){f.stag=1;notes.push("staggered");}
   if(it.steal){f.stolen=true;notes.push("robbed");}
  }else if(it.stag&&!it.d&&move!=="guard"){f.stag=1;notes.push("staggered");}
  if(it.blind&&move!=="aim"){f.blind=1;notes.push("blinded");}
  if(it.heal&&!dealt){f.hp=Math.min(f.max,f.hp+Math.ceil(f.max*it.heal));notes.push("healed");}
  if(it.buff){f.buff=Math.min(.6,f.buff+it.buff);notes.push("enraged");}
  if(it.call&&!f.call){f.call=it.call+1;notes.push("helper");}
 }
 hp-=received;
 if(!dead&&f.call){
  f.call--;
  if(!f.call){delete f.call;notes.push("helper_gone");}
  else if(hp>0&&!notes.includes("helper")){const bite=Math.min(hp,Math.max(1,Math.round(hurt(.4)*(move==="guard"?.4:1))));hp-=bite;received+=bite;notes.push("helper_bite");}
 }
 if(!dead&&f.bleed&&!notes.includes("bleeding")){const loss=Math.min(hp,Math.ceil(player.maxHealth*.03));hp-=loss;received+=loss;notes.push("bled");if(!--f.bleed)delete f.bleed;}
 const turn=f.turn;
 f.log.push([MOVES.indexOf(move),f.intent,dealt,received,hp,f.hp]);
 run.last={kind:"move",move,intent:f.intent,dealt,received,notes,health:hp,enemy:f.hp};
 if(dealt)run.seen=true;
 if(hp<=0)return {run,health:0,outcome:"loss"};
 if(dead){
  if(rules.waves&&run.wave===1){
   run.wave=2;const max=Math.max(3,Math.round(f.max*.6));
   Object.assign(f,{hp:max,max,turn:turn+1,flight:0,buff:0,intent:"charge"});delete f.call;notes.push("second_wave");
   if(turn>=run.turns)return {run,health:hp,outcome:"timeout"};
   return {run,health:hp,outcome:null};
  }
  return {run,health:hp,outcome:"win"};
 }
 if(gone)return {run,health:hp,outcome:"lost"};
 if(turn>=run.turns)return {run,health:hp,outcome:"timeout"};
 f.turn=turn+1;
 if(turn+1>=3)run.seen=true;
 if(rules.joins===f.turn&&!f.call){f.call=4;notes.push("helper");}
 f.intent=snared?"snared":opened?"stagger":it.next?it.next:nextIntent(run,f,random);
 return {run,health:hp,outcome:null};
}
const WILD_LEVEL_XP=6.5,WILD_LEVEL_GOLD=3;
export function settle(run,player,outcome,random){
 const t=TIERS[run.tier-1],a=ANIMALS[run.animal],win=outcome==="win",m=run.mods;
 const value=(1+(CONDITIONS[run.condition].reward??0)+(m.duo?.25:0)+Math.max(0,m.hp??0)*.6)*(QUESTS[run.quest].rules.waves?1.35:1)*(run.swapped?1.3:1)*t.reward;
 const xp=(20+WILD_LEVEL_XP*(player.level-1))*value,gold=(10+WILD_LEVEL_GOLD*(player.level-1))*value;
 const materials={};
 if(win){
  Object.assign(materials,a.drops);
  if(run.fight?.stolen)delete materials[Object.keys(a.drops)[0]];
  const lucky=Math.min(2,m.loot??0),main=Object.keys(a.drops).at(-1);
  if(lucky&&materials[main])materials[main]+=lucky;
  const trophies=Number(random()<t.trophy+lucky*.2)+Number(t.id===5&&lucky>0&&random()<.35);
  if(trophies)materials.trophy=trophies;
 }else if(outcome==="spared"&&m.loot)materials.essence=1;
 return {xp:Math.round(win?xp:0),gold:Math.round(win?gold:0),materials,
  hunterXp:win?t.hunterXp:outcome==="spared"?Math.round(t.hunterXp*.8):outcome==="loss"||outcome==="timeout"?2:1};
}
