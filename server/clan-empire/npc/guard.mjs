import {DEFAULT_RULES} from "../rules.mjs";
import {combatStats} from "../combat-stats.mjs";
import {forgeBonuses} from "../forge.mjs";
import {armyGear} from "../../../release/clan-empire-preview/forge-world.mjs";
import {cleanLair,settleLair} from "../lair/rules.mjs";
import {heroBonus,squadPower,UNITS} from "../lair/army.mjs";
import {leading} from "../lair/paths.mjs";
// The gate in front of every raid of a wolf of the server. It knows both lairs, so it
// answers with one word only: the wolf learns that it may not go, never why it is so strong.
export const WHY=Object.freeze({gone:"цель уже не на месте",power:"силы слишком неравны",shield:"действует защита",newbie:"действует защита новичка",players:"нападения на игроков выключены",npc:"нападения на NPC выключены",
 pack:"это своя стая",clan:"это соклановец",together:"на цель уже идёт другой NPC",wolf_limit:"свои нападения на сегодня закончились",target_limit:"цель сегодня уже тревожили",off:"система остановлена",lease:"решение устарело",repeated:"нападение уже записано",dry:"режим наблюдения"});
// The hero and every wolf of the lair, wounded or not: a wounded pack is not a weak one.
export function might({state,xp,base,max,worn},now){
 const rules={...DEFAULT_RULES,xpBase:base??DEFAULT_RULES.xpBase,maxLevel:max??DEFAULT_RULES.maxLevel},sum={strength:0,defense:0,endurance:0};
 for(const i of worn)for(const [k,n] of Object.entries(forgeBonuses(i.id,i.rank)))sum[k]+=n;
 const hero=combatStats(xp,sum,rules),lair=cleanLair(state);let army=0;
 if(lair){
  const s=settleLair(lair,now),a=s.army,all=Object.fromEntries(UNITS.map(id=>[id,a.units[id]+a.hurt.reduce((n,h)=>n+h.units[id],0)+[a.strike,a.march,a.raid,a.guard].reduce((n,k)=>n+(k?.units?.[id]??0),0)]));
  const p=squadPower(all,leading(s,heroBonus(combatStats(xp,armyGear(sum),rules))));army=p.attack+p.defense;
 }
 return hero.strength+hero.defense+Math.floor(hero.health/10)+army;
}
export function createAttackGuard({store,now=Date.now}){
 return Object.freeze({
  // What can be known without writing anything: used before scouts are paid for and while only watching.
  async look(wolf,home,settings){
   const {own,foe}=await store.match(wolf.id,home)??{},t=now();
   if(!own||!foe)return {ok:false,why:"gone"};
   const told=why=>({ok:false,why,key:foe.key});
   if(foe.npc?!settings.attackNpc:!settings.attackPlayers)return told(foe.npc?"npc":"players");
   if(foe.npc&&foe.pack===wolf.pack)return told("pack");
   if(!foe.npc&&foe.since>t-settings.newbieHours*3600000)return told("newbie");
   if((foe.state?.map?.shield??0)>t)return told("shield");
   const ratio=might(foe,t)/Math.max(1,might(own,t))*100;
   return ratio<settings.minPower||ratio>settings.maxPower?told("power"):{ok:true,key:foe.key,real:!foe.npc};
  },
  claim:(id,lease,wolf,key,settings)=>store.claim(id,lease,wolf.id,key,{newbie:settings.newbieHours,most:settings.attacks,target:settings.targetAttacks}),
  release:(id,wolf)=>store.release(id,wolf.id)
 });
}
