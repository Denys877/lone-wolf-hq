import {HELP,TASK_IDS,CLAN_TASKS,helpMs,taskState} from "./clan-world.mjs";
import {all,duration,words as lair} from "./lair-view.mjs";
import {dustText,HASTE_SIGN,hasteKind,hasteMs} from "./dust-world.mjs";
import {localReset} from "./local-time.mjs";
// What the pack does together: help with constructions and the tasks of the week.
const SHOWN=5;
const words={
 ru:{help:"Помощь в стройке",go:"Помочь всем",calm:"Сейчас помогать некому: ты уже помог всем или никто не строит.",own:"Твоя стройка",helped:"помогли",more:"и ещё",rule:"Каждая помощь ускоряет стройку на 1%: от минуты до часа. Одной стройке помогают до 10 волков.",sent:"Помощь отправлена! Построек",
  week:"Задания недели",tasks:{places:"Походы за добычей",beasts:"Победы в логовах зверей",helps:"Помощь в стройке"},each:"каждому",yours:"твой вклад",take:"Забрать",paid:"Награда получена",none:"Чтобы получить награду, внеси хотя бы 1 сам.",last:"Прошлая неделя",note:"Цель общая для всей стаи. Новая неделя: {w}. Награду можно забрать ещё неделю."},
 uk:{help:"Допомога в будівництві",go:"Допомогти всім",calm:"Зараз допомагати нікому: ти вже допоміг усім або ніхто не будує.",own:"Твоя будова",helped:"допомогли",more:"і ще",rule:"Кожна допомога прискорює будівництво на 1%: від хвилини до години. Одній будові допомагають до 10 вовків.",sent:"Допомогу надіслано! Будов",
  week:"Завдання тижня",tasks:{places:"Походи по здобич",beasts:"Перемоги в лігвах звірів",helps:"Допомога в будівництві"},each:"кожному",yours:"твій внесок",take:"Забрати",paid:"Нагороду отримано",none:"Щоб отримати нагороду, внеси хоча б 1 сам.",last:"Минулий тиждень",note:"Мета спільна для всієї зграї. Новий тиждень: {w}. Нагороду можна забрати ще тиждень."},
 en:{help:"Help with building",go:"Help everybody",calm:"Nobody needs help now: you have helped everybody, or nobody is building.",own:"Your construction",helped:"helped",more:"and more:",rule:"Every help makes a construction 1% faster: from a minute to an hour. Up to 10 wolves help one construction.",sent:"Help is on its way! Constructions",
  week:"Tasks of the week",tasks:{places:"Trips for loot",beasts:"Victories in beast dens",helps:"Help with building"},each:"for everyone",yours:"your part",take:"Take",paid:"Reward taken",none:"To get the reward, add at least 1 yourself.",last:"Last week",note:"The whole pack shares the goal. New week: {w}. The reward waits one more week."},
 ar:{help:"المساعدة في البناء",go:"مساعدة الجميع",calm:"لا أحد يحتاج إلى المساعدة الآن: ساعدت الجميع أو لا أحد يبني.",own:"بناؤك",helped:"المساعدات",more:"وغيرها",rule:"كل مساعدة تقصّر البناء بنسبة 1%: من دقيقة إلى ساعة. يساعد في البناء الواحد حتى 10 ذئاب.",sent:"وصلت المساعدة! الأبنية",
  week:"أهداف الأسبوع",tasks:{places:"رحلات لجمع الغنائم",beasts:"انتصارات في أوكار الوحوش",helps:"المساعدة في البناء"},each:"لكل ذئب",yours:"مساهمتك",take:"أخذ",paid:"أُخذت المكافأة",none:"تحتاج المكافأة إلى نقطة واحدة منك على الأقل.",last:"الأسبوع الماضي",note:"يعمل القطيع كله على الأهداف. أسبوع جديد: {w}. تنتظر المكافأة أسبوعًا آخر."},
 zh:{help:"协助建造",go:"帮助所有人",calm:"现在没人需要帮助：你已经帮过所有人，或者没有人在建造。",own:"你的建造",helped:"已获帮助",more:"另外还有",rule:"每次帮助让建造加快1%：从一分钟到一小时。一项建造最多由10只狼帮忙。",sent:"帮助已送出！建造数",
  week:"本周目标",tasks:{places:"外出寻找战利品",beasts:"兽穴胜利",helps:"协助建造"},each:"每人可得",yours:"你的贡献",take:"领取",paid:"奖励已领取",none:"想领奖励，自己至少要贡献1点。",last:"上周",note:"目标由整个狼群共同完成。新的一周：{w}。奖励还会保留一周。"},
 fr:{help:"Aide aux constructions",go:"Aider tout le monde",calm:"Personne n’a besoin d’aide : tu as déjà aidé tout le monde, ou personne ne construit.",own:"Ta construction",helped:"aides :",more:"et encore",rule:"Chaque aide accélère une construction de 1% : d’une minute à une heure. Jusqu’à 10 loups aident une même construction.",sent:"L’aide est envoyée ! Constructions",
  week:"Tâches de la semaine",tasks:{places:"Marches pour le butin",beasts:"Victoires aux repaires de bêtes",helps:"Aide aux constructions"},each:"pour chacun",yours:"ta part",take:"Prendre",paid:"Récompense reçue",none:"Pour avoir la récompense, apporte au moins 1 toi-même.",last:"Semaine passée",note:"Toute la meute partage l’objectif. Nouvelle semaine : {w}. La récompense attend encore une semaine."}
};
const mates=m=>new Map(m.members.map(w=>[w.key,w]));
export function helpable(m){
 const who=mates(m);
 return (m.team?.works??[]).filter(w=>!who.get(w.key)?.me&&!w.done&&w.n<HELP.most&&w.end-m.team.now>HELP.least);
}
export const teamNews=m=>!!m?.team&&(helpable(m).length>0||m.team.weeks.some(w=>TASK_IDS.some(id=>taskState(w,id).ready)));
export function teamText(result,language){
 const t=words[language]??words.ru;
 if(result?.command?.startsWith("clan-give:")&&result.dust){
  const time=lair[language]??lair.ru;
  return "🎁 "+[dustText(result.dust,time),...(result.items??[]).map(id=>HASTE_SIGN[hasteKind(id)]+" "+hasteMs(id)/60000+" "+time.m)].filter(Boolean).join(" · ");
 }
 return result?.command==="clan-help"?"🤝 "+t.sent+": "+result.helped:"";
}
export function renderTeam({m,card,add,button,run,language}){
 if(!m.team)return;
 const t=words[language]??words.ru,l=lair[language]??lair.ru,who=mates(m),open=helpable(m),{now,works,weeks}=m.team;
 const name=w=>l.names[all.indexOf(w.id)]+" → "+w.to,left=w=>"⏳ "+duration(w.end-now,l);
 const box=card(t.help+(open.length?": "+open.length:""),open.length?"clan-hot":"","help");
 for(const w of open.slice(0,SHOWN))add("p",(who.get(w.key)?.name??"🐺")+" · "+name(w)+" · "+left(w)+" (−"+duration(helpMs(w),l)+") · 🤝 "+w.n+" / "+HELP.most,"",box);
 if(open.length>SHOWN)add("p",t.more+" "+(open.length-SHOWN),"clan-label",box);
 if(open.length)button("🤝 "+t.go,()=>run("clan-help"),box,{cls:"clan-main"});
 else add("p",t.calm,"clan-label",box);
 for(const w of works.filter(w=>who.get(w.key)?.me))add("p",t.own+": "+name(w)+" · "+left(w)+" · 🤝 "+t.helped+" "+w.n+" / "+HELP.most,"clan-sum",box);
 add("p",t.rule,"clan-label",box);
 const [week,last]=weeks,tasks=card(t.week,"","week"),pay=id=>{const p=CLAN_TASKS[id];return [p.gold&&"💰 "+p.gold,p.wood&&"🪵 "+p.wood,dustText(p.dust,l),"📯 ×1"].filter(Boolean).join(" · ");};
 for(const id of TASK_IDS)if(taskState(last,id).ready)button("🎁 "+t.last+": "+t.tasks[id]+" · "+pay(id),()=>run("clan-prize:"+last.week+"."+id),tasks,{cls:"clan-main"});
 for(const id of TASK_IDS){
  const s=taskState(week,id);
  const line=add("p",t.tasks[id]+": "+Math.min(s.all,s.goal)+" / "+s.goal+" · "+t.yours+": "+s.own,"",tasks),bar=add("progress",undefined,"",line);bar.max=s.goal;bar.value=Math.min(s.all,s.goal);
  if(s.ready)button("🎁 "+t.take+" · "+pay(id),()=>run("clan-prize:"+week.week+"."+id),tasks,{cls:"clan-main"});
  else add("p",s.paid?"✓ "+t.paid:"🎁 "+t.each+": "+pay(id)+(s.all>=s.goal?" · "+t.none:""),"clan-label",tasks);
 }
 add("p",t.note.replace("{w}",localReset(language,true)),"clan-label",tasks);
}
