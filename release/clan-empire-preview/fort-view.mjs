import {wolfName} from "./map-world.mjs";
import {FORT,FORT_PRIZE,fortOf,fortWalk} from "./fort-world.mjs";
import {MIN_MARCH,fallen,strikeChance} from "./map-world.mjs";
import {crestNode} from "./clan-view.mjs";
import {duration} from "./lair-view.mjs";
import {openLeave} from "./army-view.mjs";
// The words and the card of the palace; the map draws it itself.
const words={
 ru:{prize:"Награда за взятие дворца",more1:"Отправить ещё отряд",full:"Твоих отрядов здесь уже",report:"Отчёт",once:"один раз каждому волку клана",names:["Дворец"],clan:"клан",
  about:`Дворец держит клан, пока внутри стоит хотя бы один его отряд. В казну идёт 💰 ${FORT.gold} и 🪵 ${FORT.wood} каждый час, а волки клана берут на этой земле на ${FORT.bonus}% больше добычи.`,
  free:"Ничей. Внутри стража, защита",held:"Держит клан",mine:"Дворец твоего клана",inside:"Внутри",power:"защита",you:"ты",truce:"Перемирие: напасть можно через",
  enemy:"Идёт враг",ours:"Идёт подмога",at:"будет через",alarm:"Дворец в опасности",
  land:"Земля войны кланов",noHome:"В жёлтую зону можно перенести логово, пока твой клан удерживает дворец. В красную зону переезжать нельзя.",more:`Клан, который его держит, берёт здесь на ${FORT.bonus}% больше добычи.`,nobody:"ничей",
  noClan:"Дворец берут кланом. Вступи в клан или создай свой.",openClan:"К кланам",den:`Нужно логово ур. ${FORT.den}.`,elsewhere:"Твой отряд уже занят",few:"Нужно свободных воинов",hire:"Нанять воинов",
  join:"Встать на защиту",attack:"Напасть",way:"Дойдёт через",chance:"Шанс победить стражу",first:"Шанс победить первый отряд",beats:"Отряды бьются по очереди. Проигравший отряд уходит домой с ранеными, и половина раненых погибает.",stay:"Отряд останется внутри, пока ты его не позовёшь.",energy:"Энергия",tired:"Не хватает энергии",
  going:"дойдёт через",stands:"отряд внутри",back:"дома через",home:"Отряд у ворот! Впустить домой",call:"Позвать отряд домой",part:"Вернуть часть",keep:"Остальные держат дворец. Защита станет",least:"Во дворце должно остаться воинов, не меньше",walk:"Часть отряда идёт домой",last:"Последние бои",took:"взял дворец",failed:"отбит",ago:"назад",now:"только что",
  why:{recall:"Отряд вернулся из дворца.",lost:"Нападение на дворец отбито. Отряд дома.",driven:"Дворец потерян. Отряд отступил домой.",truce:"Во дворце перемирие. Отряд вернулся без боя.",left:"Отряд вернулся домой."},hurt:"Ранено",dead:"Погибло",risk:"При поражении погибнет воинов",
  refused:"Сейчас нельзя: во дворце что-то изменилось. Посмотри ещё раз.",tiredNow:"Не хватает энергии."},
 uk:{prize:"Нагорода за взяття палацу",more1:"Відправити ще загін",full:"Твоїх загонів тут уже",report:"Звіт",once:"один раз кожному вовку клану",names:["Палац"],clan:"клан",
  about:`Палац тримає клан, доки всередині стоїть хоча б один його загін. До скарбниці йде 💰 ${FORT.gold} і 🪵 ${FORT.wood} щогодини, а вовки клану беруть на цій землі на ${FORT.bonus}% більше здобичі.`,
  free:"Нічий. Усередині варта, захист",held:"Тримає клан",mine:"Палац твого клану",inside:"Усередині",power:"захист",you:"ти",truce:"Перемир’я: напасти можна через",
  enemy:"Іде ворог",ours:"Іде підмога",at:"буде через",alarm:"Палац у небезпеці",
  land:"Земля війни кланів",noHome:"У жовту зону можна перенести лігво, поки твій клан утримує палац. У червону зону переїжджати не можна.",more:`Клан, що його тримає, бере тут на ${FORT.bonus}% більше здобичі.`,nobody:"нічий",
  noClan:"Палац беруть кланом. Вступи до клану або створи свій.",openClan:"До кланів",den:`Потрібне лігво рів. ${FORT.den}.`,elsewhere:"Твій загін уже зайнятий",few:"Потрібно вільних воїнів",hire:"Найняти воїнів",
  join:"Стати на захист",attack:"Напасти",way:"Дійде через",chance:"Шанс перемогти варту",first:"Шанс перемогти перший загін",beats:"Загони б’ються по черзі. Загін, що програв, іде додому з пораненими, і половина поранених гине.",stay:"Загін залишиться всередині, доки ти його не покличеш.",energy:"Енергія",tired:"Бракує енергії",
  going:"дійде через",stands:"загін усередині",back:"вдома через",home:"Загін біля воріт! Впустити додому",call:"Покликати загін додому",part:"Повернути частину",keep:"Решта тримає палац. Захист стане",least:"У палаці має лишитися воїнів, не менше",walk:"Частина загону йде додому",last:"Останні бої",took:"узяв палац",failed:"відбито",ago:"тому",now:"щойно",
  why:{recall:"Загін повернувся з палацу.",lost:"Напад на палац відбито. Загін удома.",driven:"Палац втрачено. Загін відступив додому.",truce:"У палаці перемир’я. Загін повернувся без бою.",left:"Загін повернувся додому."},hurt:"Поранено",dead:"Загинуло",risk:"За поразки загине воїнів",
  refused:"Зараз не можна: у палаці щось змінилося. Поглянь ще раз.",tiredNow:"Бракує енергії."},
 en:{prize:"Prize for taking the palace",more1:"Send another squad",full:"Your squads here already",report:"Report",once:"once for every wolf of the clan",names:["Palace"],clan:"clan",
  about:`A clan holds the palace while at least one of its squads stands inside. The treasury gets 💰 ${FORT.gold} and 🪵 ${FORT.wood} every hour, and wolves of the clan bring ${FORT.bonus}% more loot from this land.`,
  free:"Nobody's. Guards inside, defense",held:"Held by the clan",mine:"The palace of your clan",inside:"Inside",power:"defense",you:"you",truce:"Truce: it can be attacked in",
  enemy:"Enemy coming",ours:"Help coming",at:"arrives in",alarm:"The palace is in danger",
  land:"Land of the clan war",noHome:"You can move into the yellow zone while your clan holds the palace. The red zone is closed to all lairs.",more:`The clan that holds it brings ${FORT.bonus}% more loot from here.`,nobody:"nobody",
  noClan:"The palace is taken by a clan. Join a clan or found your own.",openClan:"To the clans",den:`Needs a lair of lv. ${FORT.den}.`,elsewhere:"Your squad is already busy with",few:"Free warriors needed",hire:"Hire warriors",
  join:"Defend it",attack:"Attack",way:"Arrives in",chance:"Chance against the guards",first:"Chance against the first squad",beats:"Squads fight one after another. The beaten squad goes home with wounds, and half of the wounded die.",stay:"The squad stays inside until you call it.",energy:"Energy",tired:"Not enough energy",
  going:"arrives in",stands:"squad inside",back:"home in",home:"The squad is at the gate! Let it in",call:"Call the squad home",part:"Send some home",keep:"The others hold the palace. Defense becomes",least:"Warriors who must stay in the palace, at least",walk:"Part of the squad is walking home",last:"Recent battles",took:"took the palace",failed:"beaten off",ago:"ago",now:"just now",
  why:{recall:"The squad is back from the palace.",lost:"The attack on the palace was beaten off. The squad is home.",driven:"The palace is lost. The squad fell back home.",truce:"There was a truce. The squad came back without a fight.",left:"The squad is home."},hurt:"Wounded",dead:"Dead",risk:"Warriors who will die after a defeat",
  refused:"Not possible now: something changed at the palace. Look again.",tiredNow:"Not enough energy."},
 ar:{prize:"مكافأة الاستيلاء على القصر",more1:"إرسال فرقة أخرى",full:"عدد فرقك هنا الآن",report:"التقرير",once:"مرة واحدة لكل ذئب في العشيرة",names:["القصر"],clan:"العشيرة",
  about:`تملك العشيرة القصر ما دامت لها فرقة واحدة على الأقل في داخله. تنال الخزينة 💰 ${FORT.gold} و🪵 ${FORT.wood} كل ساعة، وتجلب ذئاب العشيرة من هذه الأرض غنائم أكثر بنسبة ${FORT.bonus}%.`,
  free:"بلا مالك. في الداخل حراس، دفاعهم",held:"العشيرة المالكة",mine:"قصر عشيرتك",inside:"في الداخل",power:"الدفاع",you:"أنت",truce:"هدنة: الهجوم ممكن بعد",
  enemy:"العدو يقترب",ours:"المدد في الطريق",at:"الوصول بعد",alarm:"القصر في خطر",
  land:"أرض حروب العشائر",noHome:"يمكنك نقل عرينك إلى المنطقة الصفراء ما دامت عشيرتك تسيطر على القصر. لا يمكن الانتقال إلى المنطقة الحمراء.",more:`تجلب العشيرة المالكة من هنا غنائم أكثر بنسبة ${FORT.bonus}%.`,nobody:"لا أحد",
  noClan:"العشائر تستولي على القصر. انضم إلى عشيرة أو أسس واحدة.",openClan:"إلى العشيرة",den:`يلزم عرين من المستوى ${FORT.den}.`,elsewhere:"فرقتك مشغولة:",few:"المحاربون المتفرغون المطلوبون",hire:"تجنيد المحاربين",
  join:"الذهاب للدفاع",attack:"هجوم",way:"الوصول بعد",chance:"الفرصة أمام الحراس",first:"الفرصة أمام أول فرقة",beats:"تقاتل الفرق واحدة تلو الأخرى. الفرقة المهزومة تعود بالجرحى، ويموت نصفهم.",stay:"تبقى الفرقة في الداخل حتى تستدعيها.",energy:"الطاقة",tired:"الطاقة لا تكفي",
  going:"الوصول بعد",stands:"الفرقة في الداخل",back:"العودة بعد",home:"الفرقة عند الباب! أدخلها",call:"استدعاء الفرقة",part:"إرسال بعضهم إلى البيت",keep:"يواصل الباقون الدفاع عن القصر. يصبح الدفاع",least:"أقل عدد من المحاربين يجب أن يبقى في القصر",walk:"جزء من الفرقة في طريق العودة",last:"آخر المعارك",took:"استولى على القصر",failed:"صُدّ",ago:"مضت",now:"الآن",
  why:{recall:"عادت الفرقة من القصر.",lost:"صُدّ الهجوم على القصر. الفرقة في البيت.",driven:"ضاع القصر. تراجعت الفرقة إلى البيت.",truce:"كانت هناك هدنة. عادت الفرقة بلا قتال.",left:"الفرقة في البيت."},hurt:"الجرحى",dead:"القتلى",risk:"المحاربون الذين يموتون عند الهزيمة",
  refused:"هذا غير ممكن الآن: تغير شيء في القصر. انظر مجددًا.",tiredNow:"الطاقة لا تكفي."},
 zh:{prize:"夺取宫殿的奖励",more1:"再派一支小队",full:"你在这里的小队已有",report:"战报",once:"氏族每只狼一次",names:["宫殿"],clan:"氏族",
  about:`只要氏族至少有一支小队在里面，就占有宫殿。宝库每小时获得💰 ${FORT.gold}和🪵 ${FORT.wood}，氏族的狼从这片土地多带回${FORT.bonus}%战利品。`,
  free:"无主。里面有卫兵，防御",held:"占领氏族",mine:"你氏族的宫殿",inside:"里面",power:"防御",you:"你",truce:"休战：可进攻还需",
  enemy:"敌人正在逼近",ours:"援军正在赶来",at:"到达还需",alarm:"宫殿有危险",
  land:"氏族战争之地",noHome:"氏族占领宫殿期间，你可以把巢穴搬到黄色区域。红色区域禁止迁入。",more:`占有它的氏族从这里多带回${FORT.bonus}%战利品。`,nobody:"无人",
  noClan:"宫殿由氏族夺取。加入一个氏族，或创建自己的。",openClan:"前往氏族",den:`需要${FORT.den}级巢穴。`,elsewhere:"你的小队正忙于",few:"需要空闲战士",hire:"招募战士",
  join:"前去防守",attack:"进攻",way:"到达还需",chance:"对卫兵的胜率",first:"对第一支小队的胜率",beats:"小队依次交战。战败的小队带伤回家，其中一半伤员会死亡。",stay:"小队会留在里面，直到你召回。",energy:"体力",tired:"体力不足",
  going:"到达还需",stands:"小队在里面",back:"到家还需",home:"小队到门口了！让它进来",call:"召回小队",part:"召回一部分",keep:"其余的继续守宫殿。防御将变为",least:"必须留在宫殿的战士，至少",walk:"一部分小队正在回家",last:"最近的战斗",took:"夺取了宫殿",failed:"被击退",ago:"前",now:"刚刚",
  why:{recall:"小队从宫殿回来了。",lost:"对宫殿的进攻被击退。小队已回家。",driven:"宫殿失守。小队撤回家中。",truce:"当时正在休战。小队没有交战就回来了。",left:"小队已到家。"},hurt:"伤员",dead:"阵亡",risk:"战败后会死亡的战士",
  refused:"现在不行：宫殿的情况变了。请再看看。",tiredNow:"体力不足。"},
 fr:{prize:"Prix pour la prise du palais",more1:"Envoyer une autre troupe",full:"Tes troupes ici, déjà",report:"Rapport",once:"une fois pour chaque loup du clan",names:["Palais"],clan:"clan",
  about:`Un clan tient le palais tant qu’au moins une de ses troupes est à l’intérieur. Le trésor reçoit 💰 ${FORT.gold} et 🪵 ${FORT.wood} par heure, et les loups du clan rapportent ${FORT.bonus}% de butin en plus de ces terres.`,
  free:"À personne. Gardes à l’intérieur, défense",held:"Tenu par le clan",mine:"Le palais de ton clan",inside:"À l’intérieur",power:"défense",you:"toi",truce:"Trêve : attaque possible dans",
  enemy:"Ennemi en approche",ours:"Renfort en approche",at:"arrive dans",alarm:"Le palais est en danger",
  land:"Terre de la guerre des clans",noHome:"Tu peux déplacer ton repaire dans la zone jaune tant que ton clan détient le palais. La zone rouge reste interdite.",more:`Le clan qui la tient en rapporte ${FORT.bonus}% de butin en plus.`,nobody:"personne",
  noClan:"C’est un clan qui prend le palais. Rejoins un clan ou fonde le tien.",openClan:"Voir les clans",den:`Il faut un repaire de niv. ${FORT.den}.`,elsewhere:"Ta troupe est déjà occupée :",few:"Guerriers libres nécessaires",hire:"Recruter des guerriers",
  join:"Défendre",attack:"Attaquer",way:"Arrivée dans",chance:"Chance contre les gardes",first:"Chance contre la première troupe",beats:"Les troupes se battent l’une après l’autre. La troupe battue rentre avec des blessés, et la moitié des blessés meurent.",stay:"La troupe reste à l’intérieur jusqu’à ce que tu la rappelles.",energy:"Énergie",tired:"Pas assez d’énergie",
  going:"arrive dans",stands:"troupe à l’intérieur",back:"au repaire dans",home:"La troupe est à la porte ! La faire entrer",call:"Rappeler la troupe",part:"En rappeler une partie",keep:"Les autres tiennent le palais. La défense devient",least:"Guerriers qui doivent rester au palais, au moins",walk:"Une partie de la troupe rentre",last:"Derniers combats",took:"a pris le palais",failed:"repoussé",ago:"plus tôt",now:"à l’instant",
  why:{recall:"La troupe est revenue du palais.",lost:"L’attaque du palais a été repoussée. La troupe est rentrée.",driven:"Le palais est perdu. La troupe s’est repliée au repaire.",truce:"C’était la trêve. La troupe est revenue sans combat.",left:"La troupe est rentrée."},hurt:"Blessés",dead:"Morts",risk:"Guerriers qui mourront après une défaite",
  refused:"Impossible maintenant : quelque chose a changé au palais. Regarde encore.",tiredNow:"Pas assez d’énergie."}
};
export const fortWords=language=>words[language]??words.ru;
export const fortName=(id,language)=>fortWords(language).names[id-1];
export const prizeText=language=>fortWords(language).prize+": 💎\u00a0"+FORT_PRIZE.crystals+" · 💰\u00a0"+FORT_PRIZE.gold+" · 🪵\u00a0"+FORT_PRIZE.wood;
export const fortReport=(r,language)=>{const w=fortWords(language);return w.why[r.why]+(r.wounded?" "+w.hurt+": "+r.wounded+".":"")+(r.dead?" ☠️ "+w.dead+": "+r.dead+".":"");};
// The first enemy on the way to a stronghold of the own clan.
export function fortAlarm(forts,now,language,t){
 const w=fortWords(language),foe=(forts?.list??[]).filter(f=>f.owner?.mine).flatMap(f=>f.coming.filter(s=>!s.clan?.mine&&s.there>now).map(s=>({f,s}))).sort((a,b)=>a.s.there-b.s.there)[0];
 return foe?"⚔️ "+w.alarm+"! "+w.names[foe.f.id-1]+": "+w.enemy.toLowerCase()+", "+(foe.s.clan?.name??wolfName(foe.s.name))+", "+w.at+" "+duration(Math.max(1000,foe.s.there-now),t)+".":"";
}
// The line above the map about the own squad. me: the fresh answer of the map or null.
export function fortTrip(own,me,now,language,t){
 const w=fortWords(language),left=at=>duration(Math.max(1000,at-now),t),name="🏰 "+w.names[own.f-1]+": ";
 const phase=me?.phase??(own.there>now?"going":"in"),at=me?.at??own.there;
 if(phase==="back")return at<=now?{done:true,text:w.home}:{done:false,text:name+w.back+" "+left(at)};
 return {done:false,text:name+(phase==="going"&&at>now?w.going+" "+left(at):w.stands)};
}
// Where every own squad is: [{own, me}], the order as they were sent.
export const postsAt=(posts,forts)=>posts.map(own=>({own,me:forts?.mine?.find(m=>m.w===(own.w??0))??(!forts?.mine&&!own.w?forts?.me??null:null)}));
// The squad the line above the map speaks of: at the gate, then on the road, then inside.
export function firstPost(list,now){
 const rank=({own,me})=>{const phase=me?.phase??(own.there>now?"going":"in"),at=me?.at??own.there;return phase==="back"?at<=now?0:2:phase==="going"&&at>now?1:3;};
 return [...list].sort((a,b)=>rank(a)-rank(b)||(a.me?.at??a.own.there)-(b.me?.at??b.own.there))[0]??null;
}
// Everything below the name of a stronghold. Returns what must follow the clock.
export function fortCard({doc,add,button,sliders,language,t,now,busy,fort:f,forts,paid,posts,home,army,den,energy,clan,run,open,recall,report}){
 const w=fortWords(language),left=(at,time)=>duration(Math.max(1000,at-time),t),ticks=[];
 const timed=(cls,text)=>{const p=add("p","",cls);ticks.push(time=>{p.textContent=text(time);});};
 add("h2","🏰 "+w.names[f.id-1]);
 const line=add("p","","world-clan");if(f.owner)line.append(crestNode(doc,f.owner.crest));
 add("span",f.owner?(f.owner.mine?w.mine:w.held)+" «"+f.owner.name+"»":w.free+" "+f.guards,"",line);
 add("p",w.about,"world-facts");
 add("p",prizeText(language)+" ("+w.once+")"+(paid?" ✓":""),"world-facts");
 if(f.squads.length){
  const box=add("p","","world-facts");add("b",w.inside+": "+f.squads.length,"",box);
  for(const s of f.squads)add("span",(s.me?"⭐ ":"")+wolfName(s.name)+(s.me?" ("+w.you+")":"")+" · "+w.power+" "+s.defense,"world-log-line",box);
 }
 for(const s of f.coming.filter(x=>x.there>now).slice(0,4)){const ours=f.owner?.mine?s.clan?.mine:!!s.clan&&s.clan.name===f.owner?.name||s.clan?.mine;timed("world-facts",time=>(ours?"🛡 "+w.ours:"⚔️ "+w.enemy)+": "+wolfName(s.name)+(s.clan?" · "+s.clan.name:"")+", "+w.at+" "+left(s.there,time));}
 if(f.truce>now)timed("world-facts",time=>"🕊 "+w.truce+" "+left(f.truce,time));
 const mine=f.owner?.mine===true,ready=army.units.reduce((n,u)=>n+u.ready,0);
 for(const k of army.parts??[])if(k.end>now)timed("world-facts",time=>"🏰 "+w.walk+": "+k.n+", "+w.back+" "+left(k.end,time));
 const all=postsAt(posts,forts),inside=all.filter(p=>p.me?.phase==="in"&&p.me.at<=now);
 for(const {own,me} of all)timed("",time=>"🐺 "+own.n+" · "+fortTrip(own,me,time,language,t).text);
 if(all.some(({me})=>me?.phase==="back"&&me.at<=now))button(w.home,()=>run("fort-home"),busy);
 if(inside.length){
   const own=inside.map(p=>p.own).find(k=>k.n>MIN_MARCH),all=own?.n??0,power=f.squads.find(s=>s.me&&(s.w??0)===(own?.w??0))?.defense??0;
   if(own?.units&&(army.parts??[]).length<5)button(w.part+"…",()=>{
    const units=army.units.map((u,i)=>({...u,ready:own.units[i]})),sum=n=>units.reduce((s,u)=>s+n(u)*u.defense,0);
    openLeave(doc,units,{language,title:w.part,least:MIN_MARCH,leave:order=>run("fort-part:"+order),
     note:count=>all-units.reduce((n,u)=>n+count(u.id),0)<MIN_MARCH?w.least+": "+MIN_MARCH+".":w.keep+" "+Math.floor(power*sum(u=>u.ready-count(u.id))/sum(u=>u.ready))+". "+w.back[0].toUpperCase()+w.back.slice(1)+" "+duration(own.there-own.start,t)+"."});
   },busy);
   const b=button(w.call,()=>{b.disabled=false;recall(()=>run("fort-back"));},busy);
 }
 if(posts.length>=FORT.waves)add("p",w.full+": "+posts.length+" / "+FORT.waves,"world-facts");
 else if(!clan?.role){add("p",w.noClan);button(w.openClan,()=>open("clan"));}
 else if(den<FORT.den)add("p",w.den);
 else if(ready<MIN_MARCH){add("p",w.few+": "+ready+" / "+MIN_MARCH);button(w.hire,()=>open("barracks"));}
 else{
  const road=fortWalk(home,fortOf(f.id).cell),facts=add("p","","world-facts"),team=sliders(add,army.units,()=>count());
  const risk=mine?null:add("p","","world-facts");
  add("p",mine?w.stay:w.beats,"world-facts");
  const send=button("",()=>run(`fort-send:${f.id}:${team.order()}`),false,"world-send");
  const count=()=>{
   const n=team.show(),power=team.power(army.bonus),tired=energy<FORT.energy,shut=!mine&&f.truce>now+road,foe=f.squads[0]?.defense??f.guards;
   if(risk)risk.textContent="☠️ "+w.risk+": "+(f.owner?"≥\u00a0":"")+fallen(Math.floor(n*FORT.hurt.lost/100),false)+".";
   facts.textContent=w.way+" "+duration(road,t)+(mine?" · "+w.power+" "+power.defense:" · "+(f.owner?w.first:w.chance)+": "+strikeChance(Math.max(1,power.attack),Math.max(1,foe))+"%")+" · "+w.energy+" −"+FORT.energy;
   send.disabled=busy||n<MIN_MARCH||tired||shut;send.textContent=tired?w.tired:n<MIN_MARCH?w.few+": "+n+" / "+MIN_MARCH:mine?all.length?w.more1:w.join:w.attack;
  };
  count();
 }
 if(f.log.length){
  const box=add("p","","world-facts");add("b",w.last,"",box);
  for(const e of f.log.slice(0,5)){add("span",(e.won?"🏆 ":"💢 ")+wolfName(e.name)+" · "+e.clan+": "+(e.won?w.took:w.failed)+" · "+(now-e.at<60000?w.now:duration(now-e.at,t)+" "+w.ago),"world-log-line",box);if(e.report&&report){const b=add("button","📜 "+w.report,"world-log-see",box);b.type="button";b.onclick=()=>report(e);}}
 }
 return time=>{for(const f of ticks)f(time);};
}
