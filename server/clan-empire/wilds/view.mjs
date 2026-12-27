import {ANIMALS,INTENTS,TIERS,WEATHER} from "./animals.mjs";
import {QUESTS} from "./quests.mjs";
import {guestView} from "../../../release/clan-empire-preview/guest.mjs";
import {pitView} from "../../../release/clan-empire-preview/camp-pits.mjs";
import {flameView} from "../../../release/clan-empire-preview/flame.mjs";
import {sceneOf,danger,hunterRank,rankXp,MAX_RANK,TRAP_CLAWS} from "./engine.mjs";
// The only place that decides what a hunter can see. Never add raw state here.
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
export const cleanState=raw=>({xp:raw?.xp??0,kills:raw?.kills??{},recent:raw?.recent??[],run:raw?.run??null,camp:raw?.camp??null,...(raw?.guest?{guest:raw.guest}:{}),...(raw?.flame?{flame:raw.flame}:{}),...(raw?.pit?{pit:raw.pit}:{}),...(raw?.hero?{hero:raw.hero}:{})});
export function runView(run,{health,rank}){
 const f=run.fight,a=ANIMALS[run.animal],scene=sceneOf(run);
 const hidden=!!QUESTS[run.quest].rules.hidden&&!run.seen&&!run.outcome;
 const track=(WEATHER[run.weather].track??0)+rank*.01;
 const view={wild:true,run:run.id,step:run.step,phase:run.outcome?"done":run.phase,quest:run.quest,scene:run.scene,tier:run.tier,danger:danger(run),
  animal:hidden?null:run.animal,place:run.place,weather:run.weather,condition:hidden?null:run.condition,dark:!!QUESTS[run.quest].rules.dark,
  health,maxHealth:run.player.maxHealth,last:run.last};
 if(scene)view.choices=scene.map(c=>c.chance>=1?100:Math.round(clamp(c.chance+track,.1,.97)*100));
 if(f&&!run.outcome){
  // A cunning beast hides its feints until the hunter takes aim.
  const it=INTENTS[f.intent],bluff=!!it.sly&&!f.aimed;
  view.fight={turn:f.turn,turns:run.turns,hp:f.hp,max:f.max,intent:f.blind?null:bluff?"bite":f.intent,sly:!!a.sly,traps:f.traps,trapCost:f.traps>0?0:TRAP_CLAWS,
   aimed:!!f.aimed,bleed:!!f.bleed,stag:!!f.stag,blind:!!f.blind,helper:!!f.call,wave:run.wave,flight:f.flight,flightMax:a.flight};
 }
 return view;
}
export function hunterView(raw,stock,now){
 const s=cleanState(raw),rank=hunterRank(s.xp);
 return {xp:s.xp,rank,next:rank<MAX_RANK?rankXp(rank+1):null,from:rankXp(rank),
  species:Object.keys(s.kills).length,speciesTotal:Object.keys(ANIMALS).length,
  ...(now===undefined?{}:{guest:guestView(s.guest,now),flame:flameView(s.flame,now),pits:pitView(s.pit)}),
  // The hunter's book: whom and how many times.
  book:Object.keys(ANIMALS).filter(id=>s.kills[id]).map(id=>({id,kills:s.kills[id]})),
  tiers:TIERS.map(t=>({id:t.id,level:t.level,rank:t.rank,energy:t.energy})),
  run:s.run?{...runView(s.run,{health:s.run.health,rank:s.run.player.rank}),ongoing:true,stock:{meat:stock.meat??0,claw:stock.claw??0,trophy:stock.trophy??0}}:null};
}
