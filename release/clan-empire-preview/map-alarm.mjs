import {wolfName} from "./map-world.mjs";
// The panel of an attack on the own lair: who comes, a clock to the second, the way to the squad and to the defense.
// It tells only what the server already tells the defender: a name and a time.
const words={
 ru:{title:"Нападение",at:"Прибытие через",show:"Показать",guard:"Защита",fold:"Свернуть",open:"Нападения",card:"Защита логова",ready:"Воины дома",wall:"Частокол",level:"уровень",traps:"Капканы",none:"не построен",help:"Подмога клана",barracks:"Казармы",clan:"Клан",over:"Сейчас на тебя никто не идёт.",den:"Уровень логова",hero:"Уровень персонажа",total:"Всего защиты",mine:"Своя защита",limit:"предел",sent:"пришло",extra:"Лишняя подмога не засчитана. Оставь дома больше воинов, и предел вырастет.",nobody:"сейчас никого нет"},
 uk:{title:"Напад",at:"Прибуття через",show:"Показати",guard:"Захист",fold:"Згорнути",open:"Напади",card:"Захист лігва",ready:"Воїни вдома",wall:"Частокіл",level:"рівень",traps:"Капкани",none:"не збудовано",help:"Підмога клану",barracks:"Казарми",clan:"Клан",over:"Зараз на тебе ніхто не йде.",den:"Рівень лігва",hero:"Рівень персонажа",total:"Усього захисту",mine:"Власний захист",limit:"межа",sent:"прийшло",extra:"Зайву підмогу не зараховано. Залиш удома більше воїнів, і межа зросте.",nobody:"зараз нікого немає"},
 en:{title:"Attack",at:"Arrives in",show:"Show",guard:"Defend",fold:"Fold",open:"Attacks",card:"Lair defense",ready:"Warriors at home",wall:"Palisade",level:"level",traps:"Traps",none:"not built",help:"Clan help",barracks:"Barracks",clan:"Clan",over:"Nobody is marching on you now.",den:"Lair level",hero:"Character level",total:"Total defense",mine:"Own defense",limit:"limit",sent:"arrived",extra:"The extra help is not counted. Keep more warriors at home and the limit will grow.",nobody:"nobody here now"},
 fr:{title:"Attaque",at:"Arrive dans",show:"Voir",guard:"Défense",fold:"Replier",open:"Attaques",card:"Défense du repaire",ready:"Guerriers au repaire",wall:"Palissade",level:"niveau",traps:"Pièges",none:"pas construite",help:"Aide du clan",barracks:"Caserne",clan:"Clan",over:"Personne ne marche sur toi.",den:"Niveau du repaire",hero:"Niveau du personnage",total:"Défense totale",mine:"Défense propre",limit:"limite",sent:"arrivé",extra:"L’aide en trop ne compte pas. Garde plus de guerriers au repaire et la limite montera.",nobody:"personne pour l’instant"},
 zh:{title:"进攻",at:"到达还需",show:"查看",guard:"防守",fold:"收起",open:"进攻",card:"巢穴防守",ready:"在家的战士",wall:"木栅栏",level:"等级",traps:"陷阱",none:"未建造",help:"氏族援助",barracks:"兵营",clan:"氏族",over:"现在没有人向你进军。",den:"巢穴等级",hero:"角色等级",total:"总防御",mine:"自身防御",limit:"上限",sent:"已到",extra:"多出的援助不计入。多留战士在家，上限就会提高。",nobody:"现在没有人"},
 ar:{title:"هجوم",at:"الوصول بعد",show:"إظهار",guard:"الدفاع",fold:"طيّ",open:"الهجمات",card:"الدفاع عن العرين",ready:"المحاربون في البيت",wall:"السور",level:"المستوى",traps:"الفخاخ",none:"غير مبني",help:"مساعدة العشيرة",barracks:"الثكنة",clan:"العشيرة",over:"لا أحد يزحف إليك الآن.",den:"مستوى العرين",hero:"مستوى الشخصية",total:"إجمالي الدفاع",mine:"دفاعك",limit:"الحد",sent:"وصل",extra:"المدد الزائد لا يُحتسب. أبقِ محاربين أكثر في البيت فيرتفع الحد.",nobody:"لا أحد الآن"}
};
export const alarmWords=language=>words[language]??words.ru;
// 24:58, 1:04:09. Rounded up, so the last second is still shown.
export function countdown(ms){
 const s=Math.max(0,Math.ceil(ms/1000)),two=n=>String(n).padStart(2,"0"),h=Math.floor(s/3600),m=Math.floor(s/60)%60;
 return (h?h+":"+two(m):two(m))+":"+two(s%60);
}
const SOON=60000,MOST=3;
export function createAlarm({doc,after,show,defend}){
 const make=(tag,cls,to)=>{const n=doc.createElement(tag);if(cls)n.className=cls;to?.append(n);return n;};
 const press=(cls,to,run)=>{const b=make("button",cls,to);b.type="button";b.onclick=run;return b;};
 const box=make("section","world-raid");box.hidden=true;after.after(box);
 const pill=press("raid-pill",box,()=>fold(false)),light=make("i","raid-light",pill),brief=make("bdi","",pill),body=make("div","raid-body",box),list=make("div","raid-list",body),foot=make("div","raid-foot",body);
 const close=press("raid-fold",body,()=>fold(true)),first=press("",foot,()=>rows[0]&&show(rows[0].id)),guard=press("",foot,()=>defend());
 let folded=false,known=new Set(),rows=[],drawn="",w=words.ru;
 function fold(on){folded=on;box.classList.toggle("raid-small",on);}
 // threats: [{name, there}], the nearest first.
 return function render(threats,now,language){
  box.hidden=!threats.length;if(!threats.length){known.clear();rows=[];drawn="";return;}
  // A new attack opens the folded panel again.
  const ids=threats.map(x=>x.name+"@"+x.there);if(folded&&ids.some(id=>!known.has(id)))fold(false);known=new Set(ids);
  const key=language+ids.join("|");
  if(key!==drawn){
   drawn=key;w=alarmWords(language);list.replaceChildren();box.setAttribute("aria-label",w.open);close.textContent="–";close.setAttribute("aria-label",w.fold);first.textContent=w.show;guard.textContent="🛡 "+w.guard;first.hidden=threats.length>1;
   rows=threats.slice(0,MOST).map(x=>{
    const row=make("div","raid-row",list),dot=make("i","raid-light",row),text=make("div","",row),name=make("b","",text),line=make("span","",text);name.setAttribute("role","status");name.textContent="⚔️ "+w.title+" — "+wolfName(x.name);
    line.append("⏳ "+w.at+" ");const time=make("bdi","",line);if(threats.length>1)press("raid-show",row,()=>show(x.name)).textContent=w.show;
    return {id:x.name,there:x.there,time,row};
   });
   if(threats.length>MOST)make("span","raid-more",list).textContent="+"+(threats.length-MOST);
  }
  for(const r of rows){r.time.textContent=countdown(r.there-now);r.row.classList.toggle("soon",r.there-now<=SOON);}
  box.classList.toggle("soon",threats[0].there-now<=SOON);brief.textContent="⚔️ "+countdown(threats[0].there-now)+(threats.length>1?" ×"+threats.length:"");
 };
}
// How the lair is defended now, in the numbers of the battle: the help counts up to the own defense.
export function defenseSum({own,help},language){
 const w=alarmWords(language),counted=Math.min(own,help);
 return {total:"🛡 "+w.total+": "+(own+counted),parts:["🐺 "+w.mine+": "+own,"🤝 "+w.help+": "+(help?"+"+counted:w.nobody)+" · "+w.limit+" "+own+(help>own?" · "+w.sent+" "+help:"")],extra:help>own?w.extra:""};
}
// What the player can do about it now: the ways of defense the game already has, each with its door.
export function defenseCard({add,button,language,units,names,wall,defense,guards,clan,threats,open,back}){
 const w=alarmWords(language);add("h2","🛡 "+w.card);
 const line=add("p","","world-facts");
 if(defense){const d=defenseSum(defense,language);add("p",d.total,"defense-total");for(const text of d.parts)add("p",text,"world-facts");if(d.extra)add("p",d.extra,"march-note");}
 add("p","🏠 "+w.ready+": "+units.reduce((n,u)=>n+u.ready,0)+units.filter(u=>u.ready).map(u=>" · "+names[u.id]+" "+u.ready).join(""),"world-facts");
 if(wall)add("p","🪵 "+w.wall+": "+(wall.level?w.level+" "+wall.level+" · 🪤 "+w.traps+" "+wall.traps+" / "+wall.room:w.none),"world-facts");
 guards();
 const two=add("div",undefined,"world-two");two.append(button("⚔️ "+w.barracks,()=>open("barracks")));if(wall)two.append(button("🪤 "+w.wall,()=>open("wall")));
 if(clan)two.append(button("🤝 "+w.clan,()=>open("clan")));if(back)two.append(back());
 return now=>{const x=threats(now)[0];line.textContent=x?"⚔️ "+wolfName(x.name)+" · ⏳ "+countdown(x.there-now):w.over;};
}
