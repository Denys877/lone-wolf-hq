import {CLAN,CLAN_TASKS,HELP,isClanName} from "../../../release/clan-empire-preview/clan-world.mjs";
import {KINDS,MIN_MARCH,NEED,STRIKE,isLive,marchOffer,near,odds,openIn,placesIn,sectorOf,strikeBlock,strikeWalk,crowdOf} from "../../../release/clan-empire-preview/map-world.mjs";
import {raidForce,trapCost} from "../../../release/clan-empire-preview/wall-world.mjs";
import {SKILLS} from "../../../release/clan-empire-preview/path-world.mjs";
import {breakOf,recipeOf,stepOf,topOf} from "../../../release/clan-empire-preview/forge-world.mjs";
import {kindOf} from "../../../release/clan-empire-preview/set-world.mjs";
import {MIN_SQUAD,squadPower} from "../lair/army.mjs";
import {WOOD_CAP} from "../lair/rules.mjs";
import {QUESTS,EVENTS} from "../wilds/quests.mjs";
import {ITEM_CATALOG} from "../item-catalog.mjs";
import {PRICES} from "../prices.mjs";
import {forgeBonuses} from "../forge.mjs";
import {LEADER_SLUG,PACK_CLAN,isNpcName,weightOf} from "./settings.mjs";
import {LEVELS,angerNow,levelOfAnger} from "./memory.mjs";
// What a wolf of the server wants to do next. Pure: the page of its own game in, a list
// of wishes with a score and a reason out. It sees what a player in its place would see
// and nothing else; every wish is an ordinary order that the game may still refuse.
const HOUR=3600000,MINUTE=60000;
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.codePointAt(0),16777619)>>>0;return h;};
export const names={den:"ратушу",sawmill:"лесопилку",store:"склад",barracks:"казармы",wall:"частокол",market:"рынок",gold:"золота",wood:"дерева",hide:"шкур",bone:"костей",fang:"клыков",ore:"руды",essence:"эссенции",meat:"мяса",claw:"когтей",trophy:"трофеев",
 scout:"разведчиков",guard:"стражей",fang_unit:"клыков стаи",mine:"рудник",wood_place:"лес",beast:"логово зверя",ruins:"руины",vault:"хранилище",grove:"рощу",pass:"перевал",old:"старые руины"};
export const MODES=Object.freeze({active:"активен",normal:"обычный режим",reduced:"пониженная активность",rest:"отдых",recovery:"восстановление",waiting:"ждёт завершения"});
// The day of a wolf: a lively start, an ordinary middle, a quiet evening and sleep.
export function phaseOf(wolf,settings,now){
 const day=Math.floor(now/86400000),shift=(hash(wolf.slug+day)%60)*MINUTE,wakes=wolf.schedule.wakes*HOUR+shift,since=((now-wakes)%(24*HOUR)+24*HOUR)%(24*HOUR),awake=(24-settings.restHours)*HOUR;
 if(since>=awake)return {mode:"rest",until:now+24*HOUR-since};
 return {mode:since<awake*.35?"active":since<awake*.8?"normal":"reduced",until:0};
}
// How long until the next look, never the same twice and never in step with the others.
export function pauseFor(mode,settings,random,{until=0,ready=0,now=0}={}){
 const min=settings.minMinutes*MINUTE,max=settings.maxMinutes*MINUTE,usual=min+random()*(max-min);
 if(mode==="rest")return Math.max(min,until-now)+random()*40*MINUTE;
 if(mode==="waiting")return Math.min(Math.max(min,ready-now+random()*3*MINUTE),Math.max(max,60*MINUTE));
 return usual*(mode==="active"?1:mode==="reduced"?3:mode==="recovery"?2:1.6);
}
const lacks=(cost,have)=>Object.fromEntries(Object.entries({gold:cost.gold??0,wood:cost.wood??0,...cost.materials}).map(([k,n])=>[k,n-(have[k]??0)]).filter(([,n])=>n>0));
const listed=o=>Object.entries(o).map(([k,n])=>`${names[k]??k} ${n}`).join(", ");
const PLANS=[["den","den",44],["barracks","barracks",42],["sawmill","wood",34],["store","store",34],["wall","wall",36]];
// Where a missing thing can be found, and how good that place is.
const WHERE={gold:["hunt","mine","beast","vault"],wood:["wood","grove"],hide:["hunt","beast","ruins","grove"],bone:["hunt","ruins","grove","pass"],fang:["hunt","vault"],ore:["mine","pass"],essence:["vault"],meat:["hunt","beast"],claw:["hunt","beast"],trophy:["hunt"]};
const BEST={weapon:3,armor:3,helmet:2,shield:2,gloves:2,boots:1,amulet:1,ring:2,artifact:1};
const worth=(id,rank=0)=>{const b=forgeBonuses(id,rank);return (b.strength??0)*1.2+(b.defense??0)+(b.endurance??0)*.7;};
// snapshot: the game of this wolf; map: the land around; ctx: what its memory holds.
export function think({wolf,settings,snapshot,map=null,ctx,clan=null,late=false,phase,tired=0,random}){
 const {character:c,wallet,materials,lair}=snapshot,now=c.serverTime,wishes=[],stop=[];
 const have={gold:wallet.gold,wood:lair.wood??0,...materials};
 const w=what=>weightOf(wolf,what);
 const wish=(what,score,reason,order)=>{if(score>0)wishes.push({what,score:Math.round(score*(.92+random()*.16)*10)/10,reason,order});};
 const recovery=phase.mode==="recovery",run=snapshot.wilds?.run;
 const army=lair.army,den=lair.buildings.find(b=>b.id==="den"),blds=[...lair.buildings,army.barracks,lair.wall];
 const ready=Object.fromEntries(army.units.map(u=>[u.id,u.ready])),home=army.units.reduce((n,u)=>n+u.ready,0),danger=(lair.map?.threats??[]).length>0;
 const cap=WOOD_CAP[lair.buildings.find(b=>b.id==="store").level-1];
 // What is wanted most among the buildings, and what is still missing for it.
 const busy=!!lair.build;
 let plan=null;
 for(const [id,what,base] of PLANS){
  const b=blds.find(x=>x.id===id);if(!b?.next||b.block==="max")continue;
  let score=base*w(what)*(1-.06*b.level);
  if(id==="store"&&(have.wood>=cap*.85||PLANS.some(([other])=>(blds.find(x=>x.id===other)?.next?.wood??0)>cap)))score*=1.7;
  if(id==="den"&&den.level<3)score*=1.3;
  if(id==="barracks"&&!b.level)score*=1.4;
  if(id==="wall"&&(danger||tired))score*=1.6;
  if(b.block==="hero"||b.block==="den"||b.block==="busy"&&!lair.build)continue;
  const missing=lacks(b.next,have);
  if(!plan||score>plan.score)plan={id,score,missing,to:b.next.to,cap:b.next.wood>cap};
  if(!settings.build||b.block||busy)continue;
  if(!Object.keys(missing).length)wish("build",score+18,`Улучшаю ${names[id]} до ${b.next.to} уровня: ресурсов хватает`,{do:"lair",command:`build:${id}:${b.next.to}`});
 }
 if(busy)stop.push("стройка занята");
 const short=plan?.missing??{},wants=k=>short[k]?1+Math.min(.8,short[k]/Math.max(20,(have[k]??0)+20)):1,pull=place=>Math.max(1,...Object.keys(short).filter(k=>WHERE[k]?.includes(place)).map(wants));
 const why=place=>{const k=Object.keys(short).filter(k=>WHERE[k]?.includes(place));return k.length&&plan?`: для постройки (${names[plan.id]}) не хватает ${listed(Object.fromEntries(k.map(x=>[x,short[x]])))}`:"";};
 // The hunt feeds everything in the beginning: experience, gold and hides.
 if(settings.farm&&!run){
  const strong=c.health/c.maxHealth,tiers=snapshot.wilds?.tiers??[],open=tiers.filter(t=>c.level>=t.level&&snapshot.wilds.rank>=t.rank&&c.energy>=t.energy);
  if(strong>=.55&&open.length){
   const tier=open[Math.max(0,open.length-1-(wolf.caution>60||strong<.8?1:0))],need=den.block==="hero"?1.25:1;
   wish("hunt",(40+Math.min(20,c.energy/5))*w("hunt")*need*(recovery?.7:1)*Math.min(1.5,pull("hunt")),`Иду на охоту${why("hunt")||": нужны опыт и добыча"}`,{do:"hunt",tier:tier.id});
  }else if(strong<.55)stop.push("мало здоровья");else stop.push("мало энергии");
  if(strong<.6&&lair.rest.readyAt<=now)wish("rest",60*(recovery?1.3:1),"Отдыхаю в логове: здоровья мало",{do:"lair",command:"rest"});
  else if(strong<.6&&(materials.meat??0)>=10)wish("rest",48,"Готовлю мясо у костра, чтобы восстановить здоровье",{do:"wild",action:"camp",arg:"cook"});
  if((materials.trophy??0)>=4)wish("trade",30*wants("gold"),"Меняю трофей на золото",{do:"wild",action:"camp",arg:"trade"});
 }
 const units=n=>army.units.map(u=>Math.min(u.ready,Math.round(u.ready*n))),orderOf=list=>list.join("."),sum=list=>list.reduce((a,n)=>a+n,0),named=list=>Object.fromEntries(army.units.map((u,i)=>[u.id,list[i]]));
 // Never empty the lair while somebody is on the way to it.
 const share=danger?0:recovery?.5:1-wolf.caution/250;
 if(settings.expeditions&&lair.map?.home!=null&&map&&!army.march&&share>0&&home>=MIN_MARCH){
  const sector=sectorOf(lair.map.home),closed=new Set(map.closed.filter(([,until])=>until>now).map(([id])=>id)),crowd=map.crowd??crowdOf([]),all=crowd.reduce((a,n)=>a+n,0);
  const sectors=[...new Set([sector,...[-26,26].flatMap(d=>[d,d*200]).map(d=>lair.map.home+d).filter(x=>x>=0&&x<40000).map(sectorOf)])];
  let squad=units(share);if(sum(squad)<MIN_SQUAD)squad=units(1);
  const power=squadPower(named(squad),army.bonus);
  let best=null;
  for(const s of sectors)for(const p of placesIn(s,now,openIn(s,crowd[s]??0,all))){
   if(closed.has(p.id)||(ctx.avoid?.[p.id]??0)>now||!isLive(p.id,now)||near(p.cell,lair.map.home)>30)continue;
   const kind=KINDS[p.kind];if(kind.energy&&c.energy<kind.energy)continue;
   const chance=kind.fight?odds(power,NEED[p.level]):100;if(chance<45+wolf.caution*.35)continue;
   const o=marchOffer(p,lair.map.home,power,lair.map.left,sum(squad),now),l=o.loot,gain=l.gold*wants("gold")+l.wood*.8*wants("wood")*(have.wood+l.wood>cap*1.2?.3:1)+Object.entries(l.materials).reduce((n,[k,q])=>n+q*(k==="essence"?60:9)*wants(k),0);
   const rate=gain*chance/100/Math.max(.5,(o.walk*2+o.work)/HOUR);
   if(gain>0&&(!best||rate>best.rate))best={p,rate,chance,squad};
  }
  if(best){const word=best.p.kind==="wood"?names.wood_place:names[best.p.kind];wish("march",(26+Math.min(26,best.rate*.8))*w("march")*pull(best.p.kind),`Отправляю отряд (${sum(best.squad)}) в ${word}, шанс ${best.chance}%${why(best.p.kind)}`,{do:"lair",command:`march:${best.p.id}:${orderOf(best.squad)}`});}
 }
 // The long roads take every warrior, so they are for quiet hours and no enemy in sight.
 if(settings.expeditions&&!army.raid&&home>=MIN_SQUAD&&!danger&&!recovery){
  const lead=army.leaders.filter(l=>l.hired).sort((a,b)=>b.level-a.level)[0]?.id;
  for(const r of army.raids){
   const chance=lead?r.led[lead]?.chance??r.chance:r.chance;if(chance<50+wolf.caution*.3)continue;
   const gain=r.loot.gold*wants("gold")+r.loot.wood*.8*wants("wood")+Object.entries(r.loot.materials).reduce((n,[k,q])=>n+q*9*wants(k),0),word=r.id==="ruins"?names.old:names[r.id];
   wish("raid",(16+Math.min(18,gain/(r.ms/HOUR)*.5))*w("raid")*(phase.mode==="reduced"?1.7:.8)*(1-wolf.caution/300),`Отправляю стаю в поход: ${word}, шанс ${chance}%`,{do:"lair",command:`raid:${r.id}`+(lead?":"+lead:"")});
  }
 }
 if(settings.build&&army.barracks.level&&!army.train&&army.used<army.capacity){
  const wantsType=wolf.nature==="guardian"||wolf.focus==="defense"?["guard","fang","scout"]:wolf.focus==="gather"||wolf.focus==="economy"?["scout","guard","fang"]:["fang","guard","scout"];
  const counts=Object.fromEntries(army.units.map(u=>[u.id,u.ready+u.hurt]));
  for(const [i,id] of wantsType.entries()){
   const u=army.units.find(x=>x.id===id);if(army.barracks.level<u.opens)continue;
   const n=Math.min(army.capacity-army.used,10,Math.floor(have.gold*.6/u.gold),Math.floor(have.wood*.6/u.wood),...Object.entries(u.materials).map(([k,q])=>Math.floor((have[k]??0)/q)));
   if(n<1){if(!i)stop.push(`на ${names[id==="fang"?"fang_unit":id]} не хватает ресурсов`);continue;}
   wish("train",(38-6*i-Math.min(12,counts[id]/2))*w("train")*(danger||recovery?1.5:1)*(home<MIN_SQUAD?1.4:1),`Обучаю ${names[id==="fang"?"fang_unit":id]}: ${n}`,{do:"lair",command:`train:${id}:${n}`});break;
  }
 }
 if(settings.build&&lair.wall.level&&lair.wall.traps<lair.wall.room&&!Object.keys(lacks(trapCost(1),have)).length)wish("traps",20*w("wall")*(danger||tired?1.8:1),"Ставлю ловушку на частоколе",{do:"lair",command:`traps:${lair.wall.traps}:${lair.wall.traps+1}`});
 if(settings.build)for(const l of army.leaders)if(!l.block&&!l.hired&&!Object.keys(lacks(l,have)).length)wish("leader",28*w("raid"),"Нанимаю командира отряда",{do:"lair",command:"recruit:"+l.id});
 gear();social();war();
 wishes.sort((a,b)=>b.score-a.score);
 // Nothing to do now: wake up when the first of the running works is over.
 const ends=[lair.build?.end,lair.second?.end,army.train?.end,army.march?.end,army.raid?.end,army.strike?.end,army.guard?.end,snapshot.forge?.until,army.healAt||null,...(lair.map?.threats??[]).map(t=>t.there)].filter(t=>t>now);
 const thrifty=wishes.filter(x=>x.score>=12);
 return {wishes:thrifty,choice:thrifty[0]??null,plan:plan&&{id:plan.id,to:plan.to,missing:plan.missing},stop,ready:ends.length?Math.min(...ends):0};

 function gear(){
  if(!settings.equipment)return;
  const {items}=snapshot.inventory,locks=new Set(lair.locks??[]),waits=i=>snapshot.forge?.item===i.id,worn=Object.fromEntries(items.filter(i=>i.equipped).map(i=>[kindOf(i.templateId).slot,i])),bag=items.filter(i=>!i.equipped&&!waits(i));
  for(const i of bag){
   const k=kindOf(i.templateId),own=worn[k.slot];if(k.minLevel>c.level||run)continue;
   const gain=worth(i.templateId,i.upgrade)-(own?worth(own.templateId,own.upgrade):0);
   if(gain>0)wish("equip",46+Math.min(20,gain),"Надеваю вещь лучше прежней",{do:"item",itemId:i.id,action:"equip"});
  }
  // What is worse than the worn thing goes to the anvil or to the trader before the backpack is full.
  const spare=bag.filter(i=>{const own=worn[kindOf(i.templateId).slot];return own&&worth(own.templateId,own.upgrade)>=worth(i.templateId,i.upgrade)&&!locks.has(i.id.slice(0,8));}).sort((a,b)=>worth(a.templateId,a.upgrade)-worth(b.templateId,b.upgrade))[0];
  if(spare&&(bag.length>=12||short.gold))wish("sell",bag.length>=17?70:22*wants("gold"),"Продаю лишнюю вещь"+(short.gold?": не хватает золота":", в рюкзаке тесно"),{do:"item",itemId:spare.id,action:"sell"});
  else if(spare&&bag.length>=8&&Object.keys(breakOf(spare.templateId,spare.upgrade)).some(k=>short[k]))wish("break",24*w("gear"),"Разбираю лишнюю вещь на материалы",{do:"forge",itemId:spare.id,action:"break:"+spare.upgrade});
  if(bag.length>=18)return;
  // The next step of a worn thing, the cheapest first, while the buildings keep their share.
  const saved=plan&&!busy&&!plan.missing.gold?blds.find(b=>b.id===plan.id)?.next?.gold??0:0;
  const steps=Object.values(worn).filter(i=>!waits(i)&&i.upgrade<topOf(i.templateId)).map(i=>({i,s:stepOf(i.templateId,i.upgrade)})).filter(({s})=>!Object.keys(lacks(s,{...have,...Object.fromEntries(Object.keys(short).map(k=>[k,0])),gold:have.gold-saved*.7})).length&&!(s.ms&&snapshot.forge?.item)).sort((a,b)=>a.s.gold-b.s.gold);
  if(steps.length)wish("upgrade",30*w("gear"),`Улучшаю снаряжение до +${steps[0].s.to}`,{do:"forge",itemId:steps[0].i.id,action:"upgrade:"+steps[0].i.upgrade});
  const free=Object.keys(BEST).filter(s=>!worn[s]&&!bag.some(i=>kindOf(i.templateId).slot===s&&kindOf(i.templateId).minLevel<=c.level)).sort((a,b)=>BEST[b]-BEST[a]);
  for(const slot of free){
   const t=ITEM_CATALOG.filter(t=>t.slot===slot&&t.minLevel<=c.level).sort((a,b)=>b.minLevel-a.minLevel).find(t=>!Object.keys(lacks({materials:recipeOf(t.id)},{...have,...Object.fromEntries(Object.entries(short).map(([k])=>[k,0]))})).length);
   if(t){wish("craft",32*w("gear")*BEST[slot]/2,"Создаю в кузнице недостающую вещь",{do:"craft",templateId:t.id});break;}
  }
  for(const slot of Object.keys(worn)){
   const own=worn[slot],t=ITEM_CATALOG.filter(t=>t.slot===slot&&t.minLevel<=c.level&&worth(t.id)>worth(own.templateId,own.upgrade)*1.15).sort((a,b)=>b.minLevel-a.minLevel).find(t=>!Object.keys(lacks({materials:recipeOf(t.id)},{...have,...Object.fromEntries(Object.entries(short).map(([k])=>[k,0]))})).length);
   if(t){wish("craft",30*w("gear"),"Создаю вещь лучше прежней",{do:"craft",templateId:t.id});break;}
  }
 }
 function social(){
  if(!settings.clan||!lair.clans)return;
  const leads=wolf.slug===LEADER_SLUG&&wolf.pack==="black";
  if(!ctx.clan){
   if(ctx.lead&&ctx.lead!==clan?.asked)wish("clan",50*w("clan"),"Прошусь в клан своей стаи",{do:"lair",command:"clan-ask:"+ctx.lead});
   else if(leads&&!ctx.lead&&den.level>=CLAN.den&&have.gold>=CLAN.gold&&wallet.crystals>=PRICES.clan&&isClanName(PACK_CLAN.name))wish("clan",80,`Создаю клан «${PACK_CLAN.name}»`,{do:"lair",command:`clan-found:${PACK_CLAN.crest}:${PRICES.clan}:${PACK_CLAN.name}`});
   return;
  }
  const mine=clan?.mine;if(!mine)return;
  const own=new Set(ctx.mates.map(m=>m.name)),rich=mine.role!=="member";
  // The pack takes in its own wolves only; a player who asks gets an answer, not silence.
  const ask=rich&&mine.asks.find(a=>own.has(a.name));if(ask)wish("clan",74,`Принимаю в клан: ${ask.name}`,{do:"lair",command:"clan-take:"+ask.key});
  const other=rich&&mine.asks.find(a=>!own.has(a.name));if(other)wish("clan",40,"Отвечаю отказом на просьбу вступить: в клане только своя стая",{do:"lair",command:"clan-refuse:"+other.key});
  if(mine.role==="leader"&&isNpcName(c.nickname)){const next=[null,null,[5000,2000],[20000,6000],[60000,15000],[150000,35000]][mine.level+1];if(next&&mine.gold>=next[0]&&mine.wood>=next[1])wish("clan",66,`Развиваю клан до ${mine.level+1} уровня`,{do:"lair",command:"clan-grow:"+(mine.level+1)});}
  if(mine.team){
   const helped=mine.team.works.filter(x=>x.n<HELP.most&&!x.done&&x.end>now&&!mine.members.find(m=>m.key===x.key)?.me);if(helped.length)wish("clan",30*w("clan"),"Помогаю соклановцам со стройкой",{do:"lair",command:"clan-help"});
   const week=mine.team.weeks.map(k=>({k,id:Object.keys(CLAN_TASKS).find(id=>{const goal=CLAN_TASKS[id].each*k.wolves;return !k.paid.includes(id)&&k.all[id]>=goal&&k.own[id]>0;})})).find(x=>x.id);
   if(week)wish("clan",52,"Забираю награду за общее задание клана",{do:"lair",command:`clan-prize:${week.k.week}.${week.id}`});
  }
  // Only a true surplus goes to the treasury, once in a while.
  const gold=Math.floor((have.gold-Math.max(600,(plan?blds.find(b=>b.id===plan.id)?.next?.gold??0:0)*1.5))/3),wood=have.wood>cap*.9?Math.floor(have.wood*.15):0;
  if(!busy&&gold+wood>=80&&!short.gold)wish("clan",18*w("clan"),"Отдаю излишек в казну клана",{do:"lair",command:`clan-give:${Math.max(0,Math.min(2000,gold))}.${wood}`});
  const mate=!army.guard&&home>=MIN_SQUAD&&!danger&&ctx.mates.find(m=>m.clan===ctx.clan&&m.raid&&m.home!=null&&m.den>=STRIKE.den&&now+strikeWalk(lair.map.home,m.home)<m.raid-30000);
  if(mate)wish("guard",56*w("wall"),`Иду на помощь: на логово ${mate.name} идёт враг`,{do:"lair",command:`guard:${mate.home}:${orderOf(units(.6).every(n=>!n)||sum(units(.6))<MIN_SQUAD?units(1):units(.6))}`});
 }
 // A raid takes two decisions: scouts first, as a careful player would do.
 function war(){
  if(!settings.attackNpc&&!settings.attackPlayers||late||recovery||danger||!map||lair.map?.home==null||army.strike||home<MIN_SQUAD||den.level<STRIKE.den||(lair.map.calm??0)>now||c.energy<STRIKE.energy||ctx.raids>=settings.attacks)return;
  const spy=lair.map.spy,attack=squadPower(named(units(share)),army.bonus).attack;
  for(const p of map.players){
   const npc=isNpcName(p.name);if(p.me||p.clan?.mine||(npc?!settings.attackNpc:!settings.attackPlayers)||ctx.mates.some(m=>m.home===p.home)||(ctx.avoid?.[p.home]??0)>now)continue;
   if(strikeBlock(den.level,{level:p.level,shield:p.shield??0,busy:p.busy},now))continue;
   const past=ctx.memory.find(m=>m.home===p.home),anger=past?angerNow(past,now):0,level=levelOfAnger(anger),revenge=settings.revenge&&anger?anger*(wolf.nature==="avenger"?.5:.3):0,bad=past&&past.losses>past.wins?12:0;
   const score=(10+wolf.aggression*.35+revenge-bad-near(p.home,lair.map.home)*.25)*w("strike"),grudge=revenge>8?`, месть (${LEVELS[level][1].toLowerCase()})`:"";
   if(!spy||spy.home!==p.home||spy.at<now-HOUR){if(have.gold>=STRIKE.spy+100)wish("spy",score,`Отправляю разведчиков к логову ${p.name}${grudge}`,{do:"spy",home:p.home,name:p.name,command:"spy:"+p.home});continue;}
   const squad=units(share),force=raidForce(attack,sum(squad),spy.traps);
   // Strength decides, and the lair may be stronger by the time of arrival: the careful ones want a bigger lead.
   if(sum(squad)<MIN_SQUAD||force<=spy.defense*(1.02+wolf.caution*.004)){stop.push(`${p.name}: сил мало, ${force} против ${spy.defense}`);continue;}
   wish("strike",score+16+(spy.wood>50?6:0),`Нападаю на логово ${p.name}: ${force} против ${spy.defense}${grudge}`,{do:"strike",home:p.home,name:p.name,command:`strike:${p.home}:${orderOf(squad)}`});
  }
 }
}
// What is finished and only waits to be taken: no choice is needed for it.
export function chores(snapshot,settings){
 const list=[],{lair,character:c}=snapshot,now=c.serverTime,done=t=>t&&t.end<=now;
 if(!lair?.founded)return [{note:"Основываю логово",order:{do:"lair",command:"found"}}];
 if(lair.map&&lair.map.home===null)return [{note:"Выбираю место на карте",order:{do:"lair",command:"settle"}}];
 const {army}=lair,add=(note,command)=>list.push({note,order:{do:"lair",command}});
 if(done(army.strike))add("Отряд вернулся из набега","regroup");
 if(done(army.march))add("Отряд вернулся с добычей","collect");
 if(done(army.raid))add("Стая вернулась из похода","return");
 if(army.guard&&army.guard.end===undefined&&army.guard.there+30*MINUTE<now)add("Отзываю подкрепление домой","guard-back");
 if(army.guard?.end<=now)add("Подкрепление вернулось","guard-home");
 if(snapshot.forge?.item&&snapshot.forge.until<=now)list.push({note:"Забираю вещь с наковальни",order:{do:"forge",itemId:snapshot.forge.item,action:"collect"}});
 if(lair.paths.used<lair.paths.points){const id=(PATH_OF[settings.wolf?.nature]??PATH_OF.farmer).find(k=>lair.paths.levels[k]<5);if(id&&Object.hasOwn(SKILLS,id))add("Изучаю умение","path:"+id+":"+(lair.paths.levels[id]+1));}
 if(snapshot.wilds?.quests)for(const q of snapshot.quests)if(q.complete&&!q.claimed){list.push({note:"Забираю награду за задание с доски",order:{do:"quest",questId:q.id}});break;}
 if(snapshot.daily&&snapshot.daily.lastClaim?.day!==snapshot.daily.utcDay)list.push({note:"Беру подарок дня",order:{do:"daily"}});
 return list.slice(0,5);
}
const PATH_OF={conqueror:["fury","teacher","herbs","builder"],hunter:["back","fury","herbs","builder"],farmer:["builder","ward","back","herbs"],gatherer:["back","builder","herbs","ward"],avenger:["fury","ward","herbs","teacher"],guardian:["ward","herbs","teacher","builder"],supplier:["back","builder","teacher","ward"],chief:["builder","fury","teacher","ward"]};
// One step of a hunt, from what the hunter is shown.
export function huntMove(run){
 if(run.phase!=="fight"){
  // The words of the scene tell which way ends without a fight; a healthy hunter came for the prey.
  const list=(run.phase==="event"?EVENTS[run.scene]?.scene:QUESTS[run.quest]?.scenes[run.scene])??[],calm=run.health<run.maxHealth*.5,worthOf=(n,i)=>n-(!calm&&list[i]?.ok.includes("peace")?60:0);
  let best=0;(run.choices??[]).forEach((n,i)=>{if(worthOf(n,i)>worthOf(run.choices[best],best))best=i;});return {action:"choose",arg:String(best)};
 }
 const f=run.fight,life=run.health/run.maxHealth,move=arg=>({action:"move",arg});
 if(life<.18)return move("retreat");
 if(["rest","stagger","snared"].includes(f.intent))return move("power");
 if(["charge","pounce"].includes(f.intent))return move(f.sly&&!f.aimed?"dodge":"guard");
 if(f.intent==="crush"||f.intent==="quake")return move("dodge");
 if(f.intent==="flee"&&f.traps>0)return move("trap");
 if(["vanish","burrow","phase"].includes(f.intent))return move(f.aimed?"strike":"aim");
 if(f.traps>0&&life<.5)return move("trap");
 if(["flurry","rampage","gore"].includes(f.intent)||life<.35)return move("guard");
 return move("strike");
}
