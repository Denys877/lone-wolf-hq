import {FORT,fortOf,fortWalk} from "./fort-world.mjs";
import {MIN_MARCH,strikeChance} from "./map-world.mjs";
import {loreOf} from "./wilds/text.mjs";
import {crestNode} from "./clan-view.mjs";
import {duration} from "./lair-view.mjs";
// The words and the card of the four strongholds; the map draws them itself.
const words={
 ru:{names:["Крепость Луны","Крепость Ветра","Крепость Камня","Крепость Огня"],clan:"клан",
  about:`Крепость держит клан, пока внутри стоит хотя бы один его отряд. В казну идёт 💰 ${FORT.gold} и 🪵 ${FORT.wood} каждый час, а волки клана берут на этой земле на ${FORT.bonus}% больше добычи.`,
  free:"Ничья. Внутри стража, защита",held:"Держит клан",mine:"Крепость твоего клана",inside:"Внутри",power:"защита",you:"ты",truce:"Перемирие: напасть можно через",
  enemy:"Идёт враг",ours:"Идёт подмога",at:"будет через",alarm:"Крепость в опасности",
  land:"Земля войны кланов",noHome:"Логово здесь ставить нельзя, только за линией центра. Это место для добычи.",more:`Клан, который её держит, берёт здесь на ${FORT.bonus}% больше добычи.`,nobody:"ничья",
  noClan:"Крепости берут кланом. Вступи в клан или создай свой.",openClan:"К кланам",den:`Нужно логово ур. ${FORT.den}.`,most:`Клан может держать не больше ${FORT.most} крепостей.`,elsewhere:"Твой отряд уже занят крепостью",few:"Нужно свободных воинов",hire:"Нанять воинов",
  join:"Встать на защиту",attack:"Напасть",way:"Дойдёт через",chance:"Шанс победить стражу",first:"Шанс победить первый отряд",beats:"Отряды бьются по очереди. Проигравший отряд уходит домой с ранеными, никто не гибнет.",stay:"Отряд останется внутри, пока ты его не позовёшь.",energy:"Энергия",tired:"Не хватает энергии",
  going:"дойдёт через",stands:"отряд внутри",back:"дома через",home:"Отряд у ворот! Впустить домой",call:"Позвать отряд домой",last:"Последние бои",took:"взял крепость",failed:"отбит",ago:"назад",now:"только что",
  why:{recall:"Отряд вернулся из крепости.",lost:"Нападение на крепость отбито. Отряд дома.",driven:"Крепость потеряна. Отряд отступил домой.",truce:"В крепости перемирие. Отряд вернулся без боя.",limit:`У клана уже ${FORT.most} крепости. Отряд вернулся без боя.`,left:"Отряд вернулся домой."},hurt:"Ранено",
  refused:"Сейчас нельзя: в крепости что-то изменилось. Посмотри ещё раз.",tiredNow:"Не хватает энергии."},
 uk:{names:["Фортеця Місяця","Фортеця Вітру","Фортеця Каменю","Фортеця Вогню"],clan:"клан",
  about:`Фортецю тримає клан, доки всередині стоїть хоча б один його загін. До скарбниці йде 💰 ${FORT.gold} і 🪵 ${FORT.wood} щогодини, а вовки клану беруть на цій землі на ${FORT.bonus}% більше здобичі.`,
  free:"Нічия. Усередині варта, захист",held:"Тримає клан",mine:"Фортеця твого клану",inside:"Усередині",power:"захист",you:"ти",truce:"Перемир’я: напасти можна через",
  enemy:"Іде ворог",ours:"Іде підмога",at:"буде через",alarm:"Фортеця в небезпеці",
  land:"Земля війни кланів",noHome:"Лігво тут ставити не можна, лише за лінією центру. Це місце для здобичі.",more:`Клан, що її тримає, бере тут на ${FORT.bonus}% більше здобичі.`,nobody:"нічия",
  noClan:"Фортеці беруть кланом. Вступи до клану або створи свій.",openClan:"До кланів",den:`Потрібне лігво рів. ${FORT.den}.`,most:`Клан може тримати не більше ${FORT.most} фортець.`,elsewhere:"Твій загін уже зайнятий фортецею",few:"Потрібно вільних воїнів",hire:"Найняти воїнів",
  join:"Стати на захист",attack:"Напасти",way:"Дійде через",chance:"Шанс перемогти варту",first:"Шанс перемогти перший загін",beats:"Загони б’ються по черзі. Загін, що програв, іде додому з пораненими, ніхто не гине.",stay:"Загін залишиться всередині, доки ти його не покличеш.",energy:"Енергія",tired:"Бракує енергії",
  going:"дійде через",stands:"загін усередині",back:"вдома через",home:"Загін біля воріт! Впустити додому",call:"Покликати загін додому",last:"Останні бої",took:"узяв фортецю",failed:"відбито",ago:"тому",now:"щойно",
  why:{recall:"Загін повернувся з фортеці.",lost:"Напад на фортецю відбито. Загін удома.",driven:"Фортецю втрачено. Загін відступив додому.",truce:"У фортеці перемир’я. Загін повернувся без бою.",limit:`У клану вже ${FORT.most} фортеці. Загін повернувся без бою.`,left:"Загін повернувся додому."},hurt:"Поранено",
  refused:"Зараз не можна: у фортеці щось змінилося. Поглянь ще раз.",tiredNow:"Бракує енергії."},
 en:{names:["Moon Stronghold","Wind Stronghold","Stone Stronghold","Fire Stronghold"],clan:"clan",
  about:`A clan holds the stronghold while at least one of its squads stands inside. The treasury gets 💰 ${FORT.gold} and 🪵 ${FORT.wood} every hour, and wolves of the clan bring ${FORT.bonus}% more loot from this land.`,
  free:"Nobody's. Guards inside, defense",held:"Held by the clan",mine:"The stronghold of your clan",inside:"Inside",power:"defense",you:"you",truce:"Truce: it can be attacked in",
  enemy:"Enemy coming",ours:"Help coming",at:"arrives in",alarm:"Stronghold in danger",
  land:"Land of the clan war",noHome:"No lairs here, only beyond the line of the centre. This is a place to gather loot.",more:`The clan that holds it brings ${FORT.bonus}% more loot from here.`,nobody:"nobody",
  noClan:"Strongholds are taken by clans. Join a clan or found your own.",openClan:"To the clans",den:`Needs a lair of lv. ${FORT.den}.`,most:`A clan can hold no more than ${FORT.most} strongholds.`,elsewhere:"Your squad is already busy with",few:"Free warriors needed",hire:"Hire warriors",
  join:"Defend it",attack:"Attack",way:"Arrives in",chance:"Chance against the guards",first:"Chance against the first squad",beats:"Squads fight one after another. The beaten squad goes home with wounds, nobody dies.",stay:"The squad stays inside until you call it.",energy:"Energy",tired:"Not enough energy",
  going:"arrives in",stands:"squad inside",back:"home in",home:"The squad is at the gate! Let it in",call:"Call the squad home",last:"Recent battles",took:"took the stronghold",failed:"beaten off",ago:"ago",now:"just now",
  why:{recall:"The squad is back from the stronghold.",lost:"The attack on the stronghold was beaten off. The squad is home.",driven:"The stronghold is lost. The squad fell back home.",truce:"There was a truce. The squad came back without a fight.",limit:`The clan already has ${FORT.most} strongholds. The squad came back without a fight.`,left:"The squad is home."},hurt:"Wounded",
  refused:"Not possible now: something changed at the stronghold. Look again.",tiredNow:"Not enough energy."}
};
export const fortWords=language=>words[language]??words.ru;
export const fortName=(id,language)=>fortWords(language).names[id-1];
export const fortReport=(r,language)=>{const w=fortWords(language);return w.why[r.why]+(r.wounded?" "+w.hurt+": "+r.wounded+".":"");};
// The first enemy on the way to a stronghold of the own clan.
export function fortAlarm(forts,now,language,t){
 const w=fortWords(language),foe=(forts?.list??[]).filter(f=>f.owner?.mine).flatMap(f=>f.coming.filter(s=>!s.clan?.mine&&s.there>now).map(s=>({f,s}))).sort((a,b)=>a.s.there-b.s.there)[0];
 return foe?"⚔️ "+w.alarm+"! "+w.names[foe.f.id-1]+": "+w.enemy.toLowerCase()+", "+(foe.s.clan?.name??foe.s.name)+", "+w.at+" "+duration(Math.max(1000,foe.s.there-now),t)+".":"";
}
// The line above the map about the own squad. me: the fresh answer of the map or null.
export function fortTrip(own,me,now,language,t){
 const w=fortWords(language),left=at=>duration(Math.max(1000,at-now),t),name="🏰 "+w.names[own.f-1]+": ";
 const phase=me?.phase??(own.there>now?"going":"in"),at=me?.at??own.there;
 if(phase==="back")return at<=now?{done:true,text:w.home}:{done:false,text:name+w.back+" "+left(at)};
 return {done:false,text:name+(phase==="going"&&at>now?w.going+" "+left(at):w.stands)};
}
// Everything below the name of a stronghold. Returns what must follow the clock.
export function fortCard({doc,add,button,sliders,language,t,now,busy,fort:f,forts,own,home,army,den,energy,clan,run,open}){
 const w=fortWords(language),left=(at,time)=>duration(Math.max(1000,at-time),t),ticks=[];
 const timed=(cls,text)=>{const p=add("p","",cls);ticks.push(time=>{p.textContent=text(time);});};
 add("h2","🏰 "+w.names[f.id-1]);
 const line=add("p","","world-clan");if(f.owner)line.append(crestNode(doc,f.owner.crest));
 add("span",f.owner?(f.owner.mine?w.mine:w.held)+" «"+f.owner.name+"»":w.free+" "+f.guards,"",line);
 const tale=loreOf(language)?.forts[f.id-1];if(tale)add("p",tale,"item-tale");
 add("p",w.about,"world-facts");
 if(f.squads.length){
  const box=add("p","","world-facts");add("b",w.inside+": "+f.squads.length,"",box);
  for(const s of f.squads)add("span",(s.me?"⭐ ":"")+s.name+(s.me?" ("+w.you+")":"")+" · "+w.power+" "+s.defense,"world-log-line",box);
 }
 for(const s of f.coming.filter(x=>x.there>now).slice(0,4)){const ours=f.owner?.mine?s.clan?.mine:!!s.clan&&s.clan.name===f.owner?.name||s.clan?.mine;timed("world-facts",time=>(ours?"🛡 "+w.ours:"⚔️ "+w.enemy)+": "+s.name+(s.clan?" · "+s.clan.name:"")+", "+w.at+" "+left(s.there,time));}
 if(f.truce>now)timed("world-facts",time=>"🕊 "+w.truce+" "+left(f.truce,time));
 const mine=f.owner?.mine===true,held=forts.list.filter(x=>x.owner?.mine).length,ready=army.units.reduce((n,u)=>n+u.ready,0);
 if(own){
  if(own.f!==f.id)add("p",w.elsewhere+": "+w.names[own.f-1]);
  else timed("",time=>fortTrip(own,forts.me,time,language,t).text);
  if(own.f===f.id&&forts.me?.phase==="in")button(w.call,()=>run("fort-back"),busy);
 }
 else if(!clan?.role){add("p",w.noClan);button(w.openClan,()=>open("clan"));}
 else if(den<FORT.den)add("p",w.den);
 else if(!mine&&held>=FORT.most)add("p",w.most);
 else if(ready<MIN_MARCH){add("p",w.few+": "+ready+" / "+MIN_MARCH);button(w.hire,()=>open("barracks"));}
 else{
  const road=fortWalk(home,fortOf(f.id).cell),facts=add("p","","world-facts"),team=sliders(add,army.units,()=>count());
  add("p",mine?w.stay:w.beats,"world-facts");
  const send=button("",()=>run(`fort-send:${f.id}:${team.order()}`),false,"world-send");
  const count=()=>{
   const n=team.show(),power=team.power(army.bonus),tired=energy<FORT.energy,shut=!mine&&f.truce>now+road,foe=f.squads[0]?.defense??f.guards;
   facts.textContent=w.way+" "+duration(road,t)+(mine?" · "+w.power+" "+power.defense:" · "+(f.owner?w.first:w.chance)+": "+strikeChance(Math.max(1,power.attack),Math.max(1,foe))+"%")+" · "+w.energy+" −"+FORT.energy;
   send.disabled=busy||n<MIN_MARCH||tired||shut;send.textContent=tired?w.tired:n<MIN_MARCH?w.few+": "+n+" / "+MIN_MARCH:mine?w.join:w.attack;
  };
  count();
 }
 if(f.log.length){
  const box=add("p","","world-facts");add("b",w.last,"",box);
  for(const e of f.log.slice(0,3))add("span",(e.won?"🏆 ":"💢 ")+e.name+" · "+e.clan+": "+(e.won?w.took:w.failed)+" · "+(now-e.at<60000?w.now:duration(now-e.at,t)+" "+w.ago),"world-log-line",box);
 }
 return time=>{for(const f of ticks)f(time);};
}
