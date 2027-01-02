import {wolfName} from "./map-world.mjs";
import {STRIKE} from "./map-world.mjs";
import {crestNode} from "./clan-view.mjs";
import {FORMS} from "./appearance.mjs";
import {portrait} from "./players-world.mjs";
import {duration} from "./lair-view.mjs";
import {rangeNames} from "./army-view.mjs";
import {showing} from "./map-squads.mjs";
import {castle,heart,palace} from "./map-ground.mjs";
import {lookOf} from "./map-homes.mjs";
import {TAIL,kindsOf,lengthOf,phaseOf} from "./map-fight.mjs";
// Which fights go on now, the panel over them, the watching and the report. Who came, when and who won is
// told by the server; numbers it keeps secret are not shown and never guessed.
const words={
 ru:{title:"Сражение",palace:"Сражение за дворец",from:"Атакующий",to:"Защитник",watch:"Наблюдать",fold:"Свернуть",exit:"Выйти",skip:"Пропустить",report:"Отчёт",again:"Посмотреть бой ещё раз",place:"Логово",keep:"Дворец",near:"Ближе",away:"Дальше",sound:"Звуки сражения",
  stages:["Построение","Обмен стрелами","Столкновение","Штурм ворот","Завершение"],guards:"Стража дворца",won:"Победа",lost:"Поражение",held:"Оборона успешна",fell:"Логово разграблено",broke:"Атака победила",stood:"Защита устояла",wait:"Ждём ответ сервера",
  reflect:"Щит отразил нападение",sides:"Участники",force:"Воинов в отряде",foes:"Напало воинов",attack:"Атака",defense:"Защита",hurt:"Ранено",dead:"Погибло",traps:"Капканы",help:"Подмога клана",gold:"Золото",wood:"Дерево",none:"Добычи нет",back:"Отряд вернётся через",later:"Потери и добыча станут известны, когда отряд вернётся.",home:"Отряд дома",lead:"вожак"},
 uk:{title:"Битва",palace:"Битва за палац",from:"Нападник",to:"Захисник",watch:"Спостерігати",fold:"Згорнути",exit:"Вийти",skip:"Пропустити",report:"Звіт",again:"Подивитися бій ще раз",place:"Лігво",keep:"Палац",near:"Ближче",away:"Далі",sound:"Звуки битви",
  stages:["Шикування","Обмін стрілами","Зіткнення","Штурм воріт","Завершення"],guards:"Варта палацу",won:"Перемога",lost:"Поразка",held:"Оборона успішна",fell:"Лігво пограбовано",broke:"Атака перемогла",stood:"Захист вистояв",wait:"Чекаємо на відповідь сервера",
  reflect:"Щит відбив напад",sides:"Учасники",force:"Воїнів у загоні",foes:"Напало воїнів",attack:"Атака",defense:"Захист",hurt:"Поранено",dead:"Загинуло",traps:"Капкани",help:"Підмога клану",gold:"Золото",wood:"Деревина",none:"Здобичі немає",back:"Загін повернеться через",later:"Втрати та здобич стануть відомі, коли загін повернеться.",home:"Загін удома",lead:"ватажок"},
 en:{title:"Battle",palace:"Battle for the palace",from:"Attacker",to:"Defender",watch:"Watch",fold:"Fold",exit:"Leave",skip:"Skip",report:"Report",again:"Watch the battle again",place:"Lair",keep:"Palace",near:"Closer",away:"Farther",sound:"Battle sounds",
  stages:["Lining up","Arrows","Clash","Storm of the gate","The end"],guards:"Palace guard",won:"Victory",lost:"Defeat",held:"Defense held",fell:"Lair plundered",broke:"The attack won",stood:"The defense held",wait:"Waiting for the server",
  reflect:"The shield repelled the attack",sides:"Sides",force:"Warriors in the squad",foes:"Attackers",attack:"Attack",defense:"Defense",hurt:"Wounded",dead:"Dead",traps:"Traps",help:"Clan help",gold:"Gold",wood:"Wood",none:"No loot",back:"The squad returns in",later:"Losses and loot are known once the squad is home.",home:"The squad is home",lead:"leader"},
 fr:{title:"Bataille",palace:"Bataille du palais",from:"Attaquant",to:"Défenseur",watch:"Observer",fold:"Replier",exit:"Quitter",skip:"Passer",report:"Rapport",again:"Revoir la bataille",place:"Repaire",keep:"Palais",near:"Plus près",away:"Plus loin",sound:"Sons de bataille",
  stages:["Mise en ligne","Volées de flèches","Le choc","Assaut de la porte","La fin"],guards:"Garde du palais",won:"Victoire",lost:"Défaite",held:"Défense réussie",fell:"Repaire pillé",broke:"L’attaque a gagné",stood:"La défense a tenu",wait:"Réponse du serveur attendue",
  reflect:"Le bouclier a repoussé l’attaque",sides:"Camps",force:"Guerriers dans la troupe",foes:"Assaillants",attack:"Attaque",defense:"Défense",hurt:"Blessés",dead:"Morts",traps:"Pièges",help:"Aide du clan",gold:"Or",wood:"Bois",none:"Pas de butin",back:"La troupe revient dans",later:"Pertes et butin seront connus au retour de la troupe.",home:"La troupe est au repaire",lead:"chef"},
 zh:{title:"战斗",palace:"宫殿之战",from:"进攻方",to:"防守方",watch:"观战",fold:"收起",exit:"离开",skip:"跳过",report:"战报",again:"再看一次战斗",place:"巢穴",keep:"宫殿",near:"拉近",away:"拉远",sound:"战斗音效",
  stages:["列阵","弓箭对射","交锋","攻打大门","结束"],guards:"宫殿守卫",won:"胜利",lost:"失败",held:"防守成功",fell:"巢穴被洗劫",broke:"进攻方获胜",stood:"防守方守住了",wait:"正在等待服务器",
  reflect:"护盾挡住了进攻",sides:"参战方",force:"小队战士",foes:"来袭战士",attack:"攻击",defense:"防御",hurt:"受伤",dead:"阵亡",traps:"陷阱",help:"氏族援助",gold:"金币",wood:"木材",none:"没有战利品",back:"小队返回还需",later:"小队回家后才知道损失和战利品。",home:"小队已回家",lead:"头狼"},
 ar:{title:"معركة",palace:"معركة القصر",from:"المهاجم",to:"المدافع",watch:"مشاهدة",fold:"طيّ",exit:"خروج",skip:"تخطٍّ",report:"التقرير",again:"مشاهدة المعركة مجددًا",place:"العرين",keep:"القصر",near:"تقريب",away:"إبعاد",sound:"أصوات المعركة",
  stages:["الاصطفاف","تبادل السهام","الاشتباك","اقتحام البوابة","النهاية"],guards:"حرس القصر",won:"نصر",lost:"هزيمة",held:"نجح الدفاع",fell:"نُهب العرين",broke:"انتصر الهجوم",stood:"صمد الدفاع",wait:"بانتظار الخادم",
  reflect:"صدّ الدرع الهجوم",sides:"الأطراف",force:"محاربو الفرقة",foes:"المهاجمون",attack:"الهجوم",defense:"الدفاع",hurt:"جرحى",dead:"قتلى",traps:"الفخاخ",help:"مساعدة العشيرة",gold:"ذهب",wood:"خشب",none:"لا غنائم",back:"تعود الفرقة بعد",later:"تُعرف الخسائر والغنائم عند عودة الفرقة.",home:"الفرقة في البيت",lead:"القائد"}
};
export const battleWords=language=>words[language]??words.ru;
// A raid counts as repelled only when the server has answered well after it and the lair does not burn:
// one reading of the map serves everybody for some seconds.
const LATE=5500,TOGETHER=20000,KEPT=300000;
const sum=u=>u.reduce((a,n)=>a+n,0);
export function raidWon(k,target,log,read){
 const own=log?.find(e=>e.at===k.there);if(own)return own.won;
 const fire=target?.fire??0,until=k.there+STRIKE.fire;
 return fire===until?true:read>k.there+LATE&&fire<until?false:null;
}
export function createBattles(){
 const all=new Map(),left=new Map();let keep=null,again=null;
 // What the player may know about the warriors of a lair: the own ones at home and what a scout has seen.
 const inside=(p,x)=>p.me?{units:x.units,n:sum(x.units)+(x.help??0)}:x.spy?.home===p.home?{units:x.spy.units,n:sum(x.spy.units)+(x.spy.help??0)}:null;
 const behind=(p,x)=>{const know=inside(p,x);if(!know)return {kinds:kindsOf(null,3)};const n=know.n?Math.min(7,showing(know.n)):0;return {kinds:n?kindsOf(sum(know.units)?know.units:null,n):[],...(p.me?{n:know.n}:{})};};
 const before=(units,n)=>{const m=n===undefined?3:showing(n);return {kinds:kindsOf(units??null,Math.max(0,m-2)),banner:m>1};};
 const add=f=>{f.end=f.dur;all.set(f.id,f);return f;};
 // The palace fights at the moment of arrival; the picture of it starts when the page hears about it.
 function siege(x){
  const h=x.forts?.list?.[0];if(!h)return;
  const e=h.log[0],was=keep;
  if(e&&(!was||was.at!==e.at||was.name!==e.name)&&x.now-e.at<45000&&e.at<=x.now){
   const id="palace."+e.at+"."+e.name,old=was?was.owner:e.won?null:h.owner,crest=name=>x.players.find(p=>p.clan?.name===name)?.clan.crest??(h.owner?.name===name?h.owner.crest:h.coming.find(s=>s.clan?.name===name)?.clan.crest);
   const names=[e.name,...(e.with??[])],mine=names.includes(x.name),many=was?.squads.length?sum(was.squads.map(s=>s.n)):0;
   if(!all.has(id))add({id,palace:true,at:e.at,x:palace.x,y:castle.y1,start:was||x.now-e.at<12000?x.now:e.at,dur:lengthOf({palace:true}),level:10,won:e.won,mine:mine||!!old?.mine||e.clan===x.clan,
    atk:{name:names.slice(0,3).map(wolfName).join(", ")+(names.length>3?" +"+(names.length-3):""),clan:e.clan,crest:crest(e.clan),crests:names.slice(0,3).map(()=>crest(e.clan)),me:mine,kinds:kindsOf(null,7),banner:true},
    def:{name:old?.name??null,crest:old?.crest,me:false,kinds:["shield","spear","sword","shield","spear","bow","bow","bow","bow"],...(many?{n:many}:{})},before:old,after:h.owner});
  }
  if(!e||x.now>=e.at)keep={at:e?.at,name:e?.name,owner:h.owner,squads:h.squads};
 }
 return {
  // x: {now, read – the clock of the last answer, players, name, clan, log, units, help, spy, forts}
  update(x){
   const live=new Set();
   for(const a of x.players){
    const k=a.strike;if(!k||k.there>x.now||x.now>=k.leave)continue;
    const p=x.players.find(p=>p.home===k.home);if(!p)continue;
    const id="raid."+k.home+"."+k.there+"."+a.home;live.add(id);let f=all.get(id);
    const won=raidWon(k,p,a.me?null:p.me?x.log.filter(e=>e.in&&e.name===a.name):null,x.read);
    if(!f){
     const party=x.players.filter(q=>q.strike?.home===k.home&&Math.abs(q.strike.there-k.there)<TOGETHER).sort((q,r)=>q.strike.there-r.strike.there||q.home-r.home),i=party.indexOf(a),n=a.me?k.n:undefined,h=heart(p.home);
     f=add({id,home:p.home,from:null,at:k.there,x:h.x,y:h.y,start:k.there,dur:lengthOf({n,armies:party.length,level:p.level}),leave:k.leave,back:k.end,level:p.level,won:null,mine:!!(a.me||p.me),side:party.length<2?0:party.length===2?i*2-1:[0,-1,1][Math.min(2,i)],
      atk:{name:a.name,crest:a.clan?.crest,me:!!a.me,...(n!==undefined?{n}:{}),...before(a.me?k.units:null,n)},def:{name:p.name,crest:p.clan?.crest,me:!!p.me,...behind(p,x)}});
     if(party.length>1){f.atk.kinds=f.atk.kinds.slice(0,2);f.def.kinds=f.def.kinds.slice(0,3);}
    }
    if(f.won===null&&won!==null)f.won=won;
    if(p.me&&!f.loot){const e=x.log.find(e=>e.in&&e.at===k.there&&e.name===a.name);if(e?.won)f.loot={gold:-(e.gold??0),wood:-(e.wood??0)};}
    // Nobody knows yet who has won: they fight on.
    if(f.won===null&&!f.skipped&&x.now-f.start>=f.end)f.end=Math.min(x.now-f.start+1,f.leave-f.start-TAIL);
   }
   siege(x);
   for(const [id,f] of all)if(phaseOf({...f,dur:f.end},x.now).done||!f.palace&&!f.again&&!live.has(id)&&x.now>=f.leave){if(!f.again)left.set(f.home??-1,{at:x.now,x:f.x,y:f.y,seed:f.at%9973,palace:!!f.palace});if(!live.has(id)||f.again)all.delete(id);else f.gone=true;}
   for(const [k,v] of left)if(x.now-v.at>KEPT)left.delete(k);
   return [...all.values()].filter(f=>!f.gone);
  },
  get:id=>{const f=all.get(id);return f??null;},
  // The end at once: only the picture jumps, the times of the squads stay.
  skip(f,now){if(phaseOf({...f,dur:f.end},now).over||f.won===null)return false;f.skipped=true;f.start=now-f.end;return true;},
  // A battle of the log once more, over the place where it was.
  replay(e,place,now,x){
   if(again)all.delete(again);const h=heart(place.home),me=e.in?e.name:x.name,foe=e.in?x.name:e.name,n=e.in?e.foes:e.n;again="again."+e.at+"."+now;
   return add({id:again,again:e,home:place.home,at:e.at,x:h.x,y:h.y,start:now,dur:lengthOf({n:n??0,level:place.level}),level:place.level,won:e.won,mine:true,side:0,...(e.won?{loot:{gold:(e.in?-1:1)*(e.gold??0),wood:(e.in?-1:1)*(e.wood??0)}}:{}),atk:{name:me,crest:e.in?x.crestOf(e.name):x.crest,me:!e.in,...(n?{n}:{}),...before(null,n)},def:{name:foe,crest:e.in?x.crest:place.clan?.crest,me:!!e.in,kinds:e.in?behind({me:true},x).kinds:kindsOf(null,3)}});
  },
  traces:now=>[...left.values()].map(v=>({...v,a:1-(now-v.at)/KEPT})),
  clear(){all.clear();left.clear();keep=again=null;}
 };
}
export const resultOf=(f,w)=>f.won===null?w.wait:f.palace||!f.mine?f.won?w.broke:w.stood:f.atk.me?f.won?w.won:w.lost:f.won?w.fell:w.held;
// One side: the crest of the clan or the face of the own wolf, the name, and how many when it is known.
export function sideRow({doc,add,to,label,s,w,snapshot}){
 const row=add("div",undefined,"fight-side",to),face=add("span",undefined,"fight-face",row);
 if(s.me&&snapshot){const body=snapshot.character,gear=snapshot.inventory?.items?.find(i=>i.equipped&&i.templateId.startsWith("armor_")),[x,y]=portrait({form:body.form,...(gear?{armor:gear.templateId.split("_")[1]}:{})}),img=add("span",undefined,"pl-wolf",add("span",undefined,"pl-face",face));img.style.backgroundPosition=x*20+"% "+y*100/(FORMS.length-1)+"%";}
 if(s.crest)face.append(crestNode(doc,s.crest));else if(!s.me)add("span","🐺","",face);
 const text=add("div",undefined,"",row);add("span",label,"fight-role",text);add("b",(wolfName(s.name)??w.guards)+(s.clan&&s.clan!==s.name?" · "+s.clan:""),"",text);if(s.n)add("span","🐺 "+s.n,"fight-role",text);
}
export function battleCard({doc,add,button,language,f,now,snapshot,watch,fold,place,report}){
 const w=battleWords(language);add("h2","⚔️ "+(f.palace?w.palace:w.title));const vs=add("div",undefined,"fight-sides");
 sideRow({doc,add,to:vs,label:w.from,s:f.atk,w,snapshot});sideRow({doc,add,to:vs,label:w.to,s:f.def,w,snapshot});
 const line=add("p","","world-facts"),two=add("div",undefined,"world-two");two.append(button("👁 "+w.watch,watch,false,"world-send"),button(w.fold,fold));
 const more=add("div",undefined,"world-two");more.append(button("🏰 "+(f.palace?w.keep:w.place),place));const see=button("📜 "+w.report,()=>report(f));more.append(see);
 return now=>{const s=phaseOf({...f,dur:f.end},now),text=s.over?resultOf(f,w):(s.stage+1)+" / 5 · "+w.stages[s.stage];if(line.textContent!==text)line.textContent=text;see.hidden=!s.over||f.won===null;};
}
// The narrow bar over the map while somebody watches: both sides, the part of the fight, and the way out.
export function createWatchBar({doc,root,zoom,skip,exit,report,sound}){
 const make=(tag,cls,to)=>{const n=doc.createElement(tag);if(cls)n.className=cls;to?.append(n);return n;},press=(text,run,to)=>{const b=make("button","",to);b.type="button";b.textContent=text;b.onclick=run;return b;};
 const box=make("section","world-fight",root);box.hidden=true;const vs=make("div","fight-line",box),mark=make("p","fight-stage",box),steps=make("div","fight-steps",box),dots=Array.from({length:5},()=>make("i","",steps));mark.setAttribute("role","status");
 const row=make("div","fight-keys",box),less=press("−",()=>zoom(1/1.25),row),more=press("+",()=>zoom(1.25),row),mute=press("",()=>{sound.set(!sound.on());last="";},row),jump=press("",()=>skip(),row),see=press("",()=>report(),row),out=press("",()=>exit(),row);
 let last="",head="";
 return {
  height:()=>box.hidden?0:box.offsetHeight||0,
  render(f,now,language){
   box.hidden=!f;if(!f){last=head="";return;}
   const w=battleWords(language),s=phaseOf({...f,dur:f.end},now),text=s.over?resultOf(f,w):w.stages[s.stage],key=[f.id,language].join("|"),state=[text,s.stage,s.over,f.won,sound.on()].join("|");
   if(key!==head){head=key;last="";vs.replaceChildren();for(const [i,o] of [f.atk,f.def].entries()){if(i)make("span","fight-mark",vs).textContent="⚔️";const q=make("div","",vs);if(o.crest)q.append(crestNode(doc,o.crest));const b=make("b","",q);b.textContent=(wolfName(o.name)??w.guards)+(o.n?" · 🐺 "+o.n:"");}box.setAttribute("aria-label",w.title);less.setAttribute("aria-label",w.away);more.setAttribute("aria-label",w.near);mute.setAttribute("aria-label",w.sound);jump.textContent=w.skip;see.textContent=w.report;out.textContent=w.exit;}
   if(state===last)return;last=state;mark.textContent=text;dots.forEach((d,i)=>d.classList.toggle("on",i<=s.stage));mute.textContent=sound.on()?"🔊":"🔇";mute.setAttribute("aria-pressed",String(sound.on()));jump.hidden=s.over||f.won===null;see.hidden=!s.over||f.won===null||!f.mine;
  },
  close(){box.remove();}
 };
}
// The report: only what the server has written down. e: an entry of the log, or a raid whose squad is still away.
export function reportCard({doc,add,button,language,t,e,snapshot,crests,again}){
 const w=battleWords(language),won=e.in?!e.won:e.won;add("h2",(won?"🏆 ":"💢 ")+(e.in?e.won?w.fell:w.held:e.won?w.won:w.lost),"fight-title "+(won?"won":"lost"));
 const vs=add("div",undefined,"fight-sides"),me={name:snapshot.character.nickname,me:true,crest:crests.mine},foe={name:e.name,crest:crests.of(e.name)},n=e.in?e.foes:e.n;
 sideRow({doc,add,to:vs,label:w.from,s:e.in?{...foe,n}:{...me,n},w,snapshot});sideRow({doc,add,to:vs,label:w.to,s:e.in?me:foe,w,snapshot});
 const list=add("dl",undefined,"fight-facts"),fact=(icon,name,value)=>{if(value===undefined||value===null)return;const row=add("div",undefined,"",list);add("dt",icon+" "+name,"",row);add("dd",String(value),"",row);},rangers=n=>{if(n)fact("🏹",rangeNames(language)[2],"+"+n);};
 if(e.in&&e.foes){fact("⚔️",w.attack,e.attack);rangers(e.edge);fact("🛡",w.defense,e.defense);rangers(e.held);}else rangers(e.edge);
 if(!e.away){fact("🩹",w.hurt,e.hurt);if(!e.in)fact("☠️",w.dead,e.dead??0);if(e.traps)fact("🪤",w.traps,e.traps);if(e.help)fact("🤝",w.help,e.help);
  const sign=e.in?"−":"+";if(e.gold)fact("💰",w.gold,sign+e.gold);if(e.wood)fact("🪵",w.wood,sign+e.wood);if(!e.gold&&!e.wood&&e.wood!==undefined)fact("🎒",w.none,"0");}
 const line=add("p","","world-facts");if(e.away)add("p",w.later,"march-note");
 if(again)button("👁 "+w.again,again,false,"world-send");
 return now=>{const text=e.in?"":e.away?e.end>now?"⏳ "+w.back+" "+duration(e.end-now,t):"🏠 "+w.home:"🏠 "+w.home;if(line.textContent!==text)line.textContent=text;line.hidden=!text;};
}
