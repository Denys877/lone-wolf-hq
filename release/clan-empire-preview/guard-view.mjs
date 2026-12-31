import {wolfName} from "./map-world.mjs";
import {GUARD,MIN_MARCH,STRIKE,strikeWalk} from "./map-world.mjs";
import {duration} from "./lair-view.mjs";
// A squad in the lair of a clanmate: the card of that lair, the line above the
// map, the list in the own lair and what the squad says when it is home.
const words={
 ru:{title:"Подкрепление",about:"Твои волки будут защищать это логово от набегов, пока ты их не отзовёшь. Подкрепление может усилить оборону самое большее вдвое.",way:"Дорога",power:"Оборона отряда",send:"Отправить подкрепление",young:"Логова ниже 3 уровня не грабят, защита пока не нужна.",few:"Готовых волков",hire:"Нанять волков",full:"Здесь уже "+GUARD.most+" отряда. Больше не поместится.",refused:"Не получилось отправить отряд. Обнови карту и попробуй ещё раз.",
  busy:"Твой отряд сейчас у соклановца",going:"идёт",stands:"на страже",back:"домой",call:"Отозвать отряд",home:"Отряд вернулся со стражи! Забрать",came:"Отряд снова дома",hurt:"Ранены",own:"Тебя защищают",arrives:"придёт через",helped:"помогали соклановцы"},
 uk:{title:"Підкріплення",about:"Твої вовки захищатимуть це лігво від набігів, доки ти їх не відкличеш. Підкріплення може посилити оборону щонайбільше вдвічі.",way:"Дорога",power:"Оборона загону",send:"Надіслати підкріплення",young:"Лігва нижче 3 рівня не грабують, захист поки не потрібен.",few:"Готових вовків",hire:"Найняти вовків",full:"Тут уже "+GUARD.most+" загони. Більше не поміститься.",refused:"Не вдалося надіслати загін. Онови карту та спробуй ще раз.",
  busy:"Твій загін зараз у соклановця",going:"іде",stands:"на варті",back:"додому",call:"Відкликати загін",home:"Загін повернувся з варти! Забрати",came:"Загін знову вдома",hurt:"Поранені",own:"Тебе захищають",arrives:"прийде через",helped:"допомагали соклановці"},
 en:{title:"Reinforcement",about:"Your wolves will protect this lair from raids until you call them back. Reinforcements can double its defense at most.",way:"Road",power:"Squad defense",send:"Send reinforcement",young:"Lairs below level 3 are not raided, so no protection is needed yet.",few:"Wolves ready",hire:"Hire wolves",full:"There are "+GUARD.most+" squads here already. No more will fit.",refused:"The squad could not be sent. Refresh the map and try again.",
  busy:"Your squad is with a clanmate",going:"on its way",stands:"on guard",back:"going home",call:"Call the squad back",home:"The squad is back from guard! Collect",came:"The squad is home again",hurt:"Wounded",own:"You are protected by",arrives:"arrives in",helped:"clanmates helped"},
 ar:{title:"المدد",about:"تحمي ذئابك هذا العرين من الغارات حتى تستدعيها. يضاعف المدد دفاعه مرتين كحد أعلى.",way:"الطريق",power:"دفاع الفرقة",send:"إرسال مدد",young:"لا غارات على العرين قبل المستوى 3. لا يحتاج إلى حماية بعد.",few:"الذئاب الجاهزة",hire:"تجنيد الذئاب",full:"الفرق الموجودة هنا:"+GUARD.most+"ولا مكان للمزيد.",refused:"لم تخرج الفرقة. حدّث الخريطة وحاول مجددًا.",
  busy:"فرقتك عند ابن عشيرتك",going:"في الطريق",stands:"تحرس",back:"عائدة",call:"استدعاء الفرقة",home:"عادت الفرقة من الحراسة! أدخلها",came:"الفرقة في البيت مجددًا",hurt:"الجرحى",own:"يحميك",arrives:"الوصول بعد",helped:"ساعدك ابن عشيرتك"},
 zh:{title:"增援",about:"你的狼会保护这座巢穴不受突袭，直到你召回。增援最多让它的防御翻倍。",way:"路程",power:"小队防御",send:"派出增援",young:"3级以下的巢穴不会被突袭，暂时不需要保护。",few:"可出战的狼",hire:"招募狼",full:"这里已经有"+GUARD.most+"支小队，再也容不下了。",refused:"小队没能派出。请刷新地图再试。",
  busy:"你的小队在同族那里",going:"前往中",stands:"守卫中",back:"回家中",call:"召回小队",home:"小队守卫归来！让它进来",came:"小队又到家了",hurt:"伤员",own:"保护你的有",arrives:"到达还需",helped:"同族已帮助"},
 fr:{title:"Renfort",about:"Tes loups protégeront ce repaire des raids jusqu’à ce que tu les rappelles. Les renforts peuvent au plus doubler sa défense.",way:"Route",power:"Défense de la troupe",send:"Envoyer le renfort",young:"Les repaires en dessous du niveau 3 ne sont pas pillés : aucune protection n’est encore utile.",few:"Loups prêts",hire:"Recruter des loups",full:"Il y a déjà "+GUARD.most+" troupes ici. Aucune autre ne peut entrer.",refused:"La troupe n’est pas partie. Actualise la carte et réessaie.",
  busy:"Ta troupe est chez un membre du clan",going:"en route",stands:"monte la garde",back:"rentre",call:"Rappeler la troupe",home:"La troupe est revenue de la garde ! La faire entrer",came:"La troupe est rentrée",hurt:"Blessés",own:"Tu as la protection de",arrives:"arrive dans",helped:"aides du clan"}
};
const say=language=>words[language]??words.ru;
export const guardRefusal=(why,language)=>why==="guard:clan_full"?say(language).full:say(language).refused;
export const guardReport=(r,language)=>{const w=say(language);return "🤝 "+w.came+": "+wolfName(r.name)+(r.wounded?". "+w.hurt+": "+r.wounded:"")+".";};
export const helpNote=(n,language)=>n?" · 🤝 "+say(language).helped+": "+n:"";
export function guardTrip(g,now,language,t){
 const w=say(language),left=at=>duration(Math.max(1000,at-now),t),name="🤝 "+wolfName(g.name)+": ";
 if(g.end!==undefined)return g.end<=now?{done:true,text:w.home}:{done:false,text:name+w.back+" "+left(g.end)};
 return {done:false,text:name+(g.there>now?w.going+" "+left(g.there):w.stands)};
}
export function guardList({add,guards,now,language,t}){
 if(!guards?.length)return;
 const w=say(language),box=add("p","","world-facts");add("b","🤝 "+w.own+":","",box);
 for(const g of guards)add("span",wolfName(g.name)+" · 🐺 "+g.n+(g.there>now?" · "+w.arrives+" "+duration(g.there-now,t):""),"world-log-line",box);
}
// Below the name of a clanmate. Returns what must follow the clock.
export function guardCard({add,button,sliders,language,t,now,busy,cell,level,own,home,army,run,open,recall}){
 const w=say(language);
 add("h3","🤝 "+w.title);
 if(own){
  const line=add("p",guardTrip(own,now,language,t).text);
  if(own.home!==cell)add("p",w.busy+".","world-facts");
  if(own.end===undefined){const b=button(w.call,()=>{b.disabled=false;recall(()=>run("guard-back"));},busy);}
  return time=>{line.textContent=guardTrip(own,time,language,t).text;};
 }
 if(level<STRIKE.den){add("p",w.young,"world-facts");return ()=>{};}
 add("p",w.about,"world-facts");
 const ready=army.units.reduce((n,u)=>n+u.ready,0);
 if(ready<MIN_MARCH){add("p",w.few+": "+ready+" / "+MIN_MARCH);button(w.hire,()=>open("barracks"));return ()=>{};}
 const facts=add("p","","world-facts"),team=sliders(add,army.units,()=>count()),send=button("",()=>run("guard:"+cell+":"+team.order()),false,"world-send");
 const count=()=>{
  const n=team.show();
  facts.textContent=w.way+" "+duration(strikeWalk(home,cell),t)+" · "+w.power+" "+team.power(army.bonus).defense;
  send.disabled=busy||n<MIN_MARCH;send.textContent=n<MIN_MARCH?w.few+": "+n+" / "+MIN_MARCH:w.send;
 };
 count();
 return ()=>{};
}
