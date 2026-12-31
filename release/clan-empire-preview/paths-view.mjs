import {PATHS,PATH_EVERY,PATH_MAX} from "./path-world.mjs";
import {duration,words as lairWords} from "./lair-view.mjs";
import {foldCard} from "./fold.mjs";
// The trails of the wolf on the hero screen: what is learned and what is next.
const words={
 ru:{title:"Волчьи тропы",free:"Свободных следов",about:`За каждые ${PATH_EVERY} уровня волк получает один след. Выбери, по какой тропе идти: на все следов не хватит.`,next:"Следующий след на уровне",
  gather:"Тропа добытчика",lead:"Тропа вожака",guard:"Тропа хранителя",learn:"Взять",top:"Макс.",now:"сейчас",
  back:["🎒 Крепкая спина","Отряд уносит больше добычи"],builder:["🔨 Быстрые лапы","Стройка идёт быстрее"],fury:["🔥 Ярость стаи","Атака отряда выше"],teacher:["🎯 Наставник","Воины учатся быстрее"],ward:["🧱 Родной порог","Защита логова от набегов выше"],herbs:["🌿 Травник","Раненые встают быстрее"],
  reset:"Начать тропы заново",sure:"Точно? Все следы освободятся",wait:"Начать заново можно через",refused:"Не получилось. Проверь следы и попробуй ещё раз."},
 uk:{title:"Вовчі стежки",free:"Вільних слідів",about:`За кожні ${PATH_EVERY} рівні вовк отримує один слід. Обери, якою стежкою йти: на всі слідів не вистачить.`,next:"Наступний слід на рівні",
  gather:"Стежка здобувача",lead:"Стежка ватажка",guard:"Стежка хранителя",learn:"Взяти",top:"Макс.",now:"зараз",
  back:["🎒 Міцна спина","Загін забирає більше здобичі"],builder:["🔨 Швидкі лапи","Будівництво йде швидше"],fury:["🔥 Лють зграї","Атака загону вища"],teacher:["🎯 Наставник","Воїни вчаться швидше"],ward:["🧱 Рідний поріг","Захист лігва від набігів вищий"],herbs:["🌿 Травник","Поранені встають швидше"],
  reset:"Почати стежки заново",sure:"Точно? Усі сліди звільняться",wait:"Почати заново можна через",refused:"Не вийшло. Перевір сліди та спробуй ще раз."},
 en:{title:"Wolf trails",free:"Free tracks",about:`Every ${PATH_EVERY} levels the wolf gets one track. Choose a trail: there are never enough tracks for all of them.`,next:"Next track at level",
  gather:"Trail of the gatherer",lead:"Trail of the leader",guard:"Trail of the keeper",learn:"Take",top:"Max",now:"now",
  back:["🎒 Strong back","The squad carries more loot"],builder:["🔨 Quick paws","Building goes faster"],fury:["🔥 Fury of the pack","The squad attacks harder"],teacher:["🎯 Mentor","Warriors train faster"],ward:["🧱 Home ground","The lair is better defended against raids"],herbs:["🌿 Herbalist","The wounded recover faster"],
  reset:"Start the trails again",sure:"Sure? All tracks become free",wait:"You can start again in",refused:"That did not work. Check your tracks and try again."},
 ar:{title:"دروب الذئب",free:"الآثار المتاحة",about:`كل ${PATH_EVERY} مستويات ينال الذئب أثرًا واحدًا. اختر دربًا: لن تكفي الآثار كل الدروب.`,next:"الأثر التالي عند المستوى",
  gather:"درب الجامع",lead:"درب القائد",guard:"درب الحامي",learn:"اختيار",top:"مكتمل",now:"الآن",
  back:["🎒 ظهر متين","تحمل الفرقة غنائم أكثر"],builder:["🔨 كف ماهرة","البناء أسرع"],fury:["🔥 غضب القطيع","هجوم الفرقة أقوى"],teacher:["🎯 المعلم","تدريب المحاربين أسرع"],ward:["🧱 أرض الوطن","يصمد العرين أكثر أمام الغارات"],herbs:["🌿 العشّاب","شفاء الجرحى أسرع"],
  reset:"اختيار الدروب من جديد",sure:"متأكد؟ ستعود كل الآثار",wait:"الاختيار من جديد متاح بعد",refused:"لم ينجح الأمر. راجع الآثار وحاول مجددًا."},
 zh:{title:"狼径",free:"可用足迹",about:`每${PATH_EVERY}级，狼得到一个足迹。选择一条狼径：足迹永远不够走完所有的路。`,next:"下一个足迹在等级",
  gather:"采集者之径",lead:"领队者之径",guard:"守护者之径",learn:"选择",top:"已满",now:"现在",
  back:["🎒 结实的背","小队能带更多战利品"],builder:["🔨 灵巧的爪","建造更快"],fury:["🔥 狼群之怒","小队攻击更强"],teacher:["🎯 导师","战士训练更快"],ward:["🧱 故土","巢穴更能抵挡突袭"],herbs:["🌿 草药师","伤员恢复更快"],
  reset:"重新选择狼径",sure:"确定吗？所有足迹都会收回",wait:"可以重新选择还需",refused:"没有成功。请检查足迹再试。"},
 fr:{title:"Sentiers du loup",free:"Traces libres",about:`Tous les ${PATH_EVERY} niveaux, le loup reçoit une trace. Choisis un sentier : il n’y a jamais assez de traces pour tous.`,next:"Prochaine trace au niveau",
  gather:"Sentier du cueilleur",lead:"Sentier du meneur",guard:"Sentier du gardien",learn:"Prendre",top:"Max",now:"maintenant",
  back:["🎒 Dos solide","La troupe porte plus de butin"],builder:["🔨 Pattes agiles","Les constructions vont plus vite"],fury:["🔥 Fureur de la meute","La troupe attaque plus fort"],teacher:["🎯 Mentor","Les guerriers se forment plus vite"],ward:["🧱 Terre natale","Le repaire est mieux défendu contre les raids"],herbs:["🌿 Herboriste","Les blessés se remettent plus vite"],
  reset:"Recommencer les sentiers",sure:"C’est sûr ? Toutes les traces redeviennent libres",wait:"Tu pourras recommencer dans",refused:"Ça n’a pas marché. Vérifie tes traces et réessaie."}
};
export const pathWords=language=>words[language]??words.ru;
const faster=["builder","teacher","herbs"],asked=new WeakMap(),refused=new WeakSet();
export function renderPaths(root,{snapshot,state,language,now,act,onError=()=>{}}){
 if(!root)return;
 const p=snapshot?.lair?.paths;root.replaceChildren();root.hidden=!p;if(!p)return;
 const w=pathWords(language),t=lairWords[language]??lairWords.ru,doc=root.ownerDocument,off=!!(state.busy||state.pending||state.refreshRequired),free=Math.max(0,p.points-p.used);
 const add=(tag,text,cls,to=root)=>{const n=doc.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;to.append(n);return n;};
 const send=async command=>{asked.delete(root);refused.delete(root);try{if(await act(command)){refused.add(root);renderPaths(root,{snapshot,state,language,now,act,onError});}}catch(e){onError(e);}};
 const button=(label,disabled,go,to)=>{const b=add("button",label,"",to);b.type="button";b.disabled=off||disabled;b.onclick=()=>{if(b.disabled)return;b.disabled=true;go();};return b;};
 const top=add("section","","clan-card");foldCard(top,add("h3",w.title+(free?" · "+free:""),"",top),"paths",true);
 if(refused.has(root))add("p",w.refused,"",top).setAttribute("role","status");
 add("p","🐾 "+w.free+": "+free+" / "+p.points,"",top);add("p",w.about,"clan-label",top);
 if(!free)add("p",w.next+" "+(p.points+1)*PATH_EVERY,"clan-label",top);
 for(const [trail,skills] of Object.entries(PATHS)){
  const box=add("section","","clan-card");foldCard(box,add("h3",w[trail],"",box),"path-"+trail,true);
  for(const [id,step] of Object.entries(skills)){
   const level=p.levels[id],row=add("div","","path-row",box),text=add("div","","",row),sign=faster.includes(id)?"−":"+",full=level>=PATH_MAX;
   add("b",w[id][0],"",text);add("small",w[id][1]+": "+(level?sign+level*step+"%":"0%")+(full?"":"\u00a0→\u00a0"+sign+(level+1)*step+"%"),"",text);
   const steps=add("div","","path-steps",text);steps.setAttribute("aria-label",level+" / "+PATH_MAX);for(let i=0;i<PATH_MAX;i++)add("i","",i<level?"on":"",steps);
   const b=button(full?w.top:w.learn,full||!free,()=>void send("path:"+id+":"+(level+1)),row);b.dataset.path=id;
  }
 }
 if(p.used){
  if(p.resetAt>now)add("p",w.wait+" "+duration(p.resetAt-now,t),"clan-label");
  else button(asked.has(root)?w.sure:w.reset,false,()=>{if(asked.has(root))void send("path-reset");else{asked.set(root,true);renderPaths(root,{snapshot,state,language,now,act,onError});}}).dataset.path="reset";
 }
}
