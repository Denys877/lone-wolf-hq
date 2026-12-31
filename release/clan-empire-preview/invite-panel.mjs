import {wolfName} from "./map-world.mjs";
import {foldCard} from "./fold.mjs";
import {lootText} from "./army-view.mjs";
import {CIRCLE,GIFTS,LIMIT,REWARDS,circleDue,circlePay,dueOf,giftsOf,hasReward,left} from "./invite-world.mjs";
// Under the "invite" button of the Pack window: who came by the personal link,
// how far each wolf has grown and what may be taken for it.
const words={
 ru:{circle:"Друг твоего друга, или уже его друг, дорос до ур.",circles:"Друзья друзей",circleLimit:"На сегодня хватит: не больше 10 таких наград в день и 100 всего.",bonus:"Друг автоматически получит GOLD золота при основании логова и ещё MORE на 5-м уровне.",title:"Награда за друзей",how:"Отправь другу свою ссылку кнопкой выше. Засчитывается только новый игрок, который создал волка по ней. Просто нажать кнопку мало.",at:"Друг дорос до ур.",
  came:"Пришло волков",sign:"Знак «Собиратель стаи»",have:"получен",today:"Сегодня ещё наград",all:"Всего взято",none:"По твоей ссылке пока никто не пришёл.",level:"ур.",wait:"награда на ур.",done:"все награды получены",
  take:"Забрать",hut:"Сначала построй логово: награду кладут туда.",gift:"Подарок новичку",ask:"Кто тебя пригласил?",askHow:"Если тебя позвал друг, выбери его волка: он получит награду. Ответить можно один раз.",until:"Ответить можно до",choose:"Выбери волка",pick:"Это мой друг",nobody:"Никто не приглашал",sure:"Тебя пригласил волк",sureNobody:"Тебя никто не приглашал?",final:"Потом изменить нельзя.",yes:"Да, верно",no:"Назад",from:"Тебя пригласил волк",first:"За твоего волка",fifth:"За 5 уровень",later:"дорасти до ур. 5",taken:"получено",
  load:"Загружаем приглашения…",offline:"Список не загрузился. Пробую снова…",limit:"На сегодня хватит: не больше 3 наград в день и 30 всего. Остальные можно забрать завтра.",full:"Взяты все 30 наград за друзей.",errors:{reward_limit:"Все награды уже получены.",lair_unavailable:"Эту награду сейчас взять нельзя.",answer_unavailable:"Ответ уже записан или выбор недоступен.",other:"Не получилось. Попробуй ещё раз."}},
 uk:{circle:"Друг твого друга, або вже його друг, доріс до рів.",circles:"Друзі друзів",circleLimit:"На сьогодні досить: не більше 10 таких нагород на день і 100 усього.",bonus:"Друг автоматично отримає GOLD золота після заснування лігва і ще MORE на 5-му рівні.",title:"Нагорода за друзів",how:"Надішли другові своє посилання кнопкою вище. Зараховується лише новий гравець, який створив за ним вовка. Просто натиснути кнопку замало.",at:"Друг доріс до рів.",
  came:"Прийшло вовків",sign:"Знак «Збирач зграї»",have:"отримано",today:"Сьогодні ще нагород",all:"Усього взято",none:"За твоїм посиланням поки ніхто не прийшов.",level:"рів.",wait:"нагорода на рів.",done:"усі нагороди отримано",
  take:"Забрати",hut:"Спершу збудуй лігво: нагороду кладуть туди.",gift:"Подарунок новачкові",ask:"Хто тебе запросив?",askHow:"Якщо тебе покликав друг, обери його вовка: він отримає нагороду. Відповісти можна один раз.",until:"Відповісти можна до",choose:"Обери вовка",pick:"Це мій друг",nobody:"Ніхто не запрошував",sure:"Тебе запросив вовк",sureNobody:"Тебе ніхто не запрошував?",final:"Потім змінити не можна.",yes:"Так, вірно",no:"Назад",from:"Тебе запросив вовк",first:"За твого вовка",fifth:"За 5 рівень",later:"дорости до рів. 5",taken:"отримано",
  load:"Завантажуємо запрошення…",offline:"Список не завантажився. Пробую знову…",limit:"На сьогодні досить: не більше 3 нагород на день і 30 усього. Решту можна забрати завтра.",full:"Узято всі 30 нагород за друзів.",errors:{reward_limit:"Усі нагороди вже отримано.",lair_unavailable:"Цю нагороду зараз узяти не можна.",answer_unavailable:"Відповідь уже записано або вибір недоступний.",other:"Не вийшло. Спробуй ще раз."}},
 en:{circle:"A friend of your friend, or a friend of theirs, reached lv.",circles:"Friends of friends",circleLimit:"Enough for today: 10 such rewards a day and 100 in total.",bonus:"Your friend automatically gets GOLD gold when founding a lair and another MORE at level 5.",title:"Rewards for friends",how:"Send a friend your link with the button above. Only a new player who creates a wolf through it counts. Just tapping the button is not enough.",at:"Friend reached lv.",
  came:"Wolves that came",sign:"“Pack gatherer” mark",have:"yours",today:"Rewards left today",all:"Taken in total",none:"Nobody has come by your link yet.",level:"lv.",wait:"reward at lv.",done:"all rewards taken",
  take:"Take",hut:"Build a lair first: the reward is stored there.",gift:"Newcomer's gift",ask:"Who invited you?",askHow:"If a friend called you here, choose their wolf: they will get a reward. You can answer once.",until:"You can answer until",choose:"Choose a wolf",pick:"This is my friend",nobody:"Nobody invited me",sure:"You were invited by",sureNobody:"Nobody invited you?",final:"This cannot be changed later.",yes:"Yes, that is right",no:"Back",from:"You were invited by",first:"For your new wolf",fifth:"For level 5",later:"reach lv. 5",taken:"taken",
  load:"Loading invitations…",offline:"The list did not load. Trying again…",limit:"Enough for today: 3 rewards a day and 30 in total. Take the others tomorrow.",full:"All 30 rewards for friends are taken.",errors:{reward_limit:"All rewards are already claimed.",lair_unavailable:"This reward cannot be taken now.",answer_unavailable:"The answer is already saved or not available.",other:"That did not work. Try again."}},
 ar:{circle:"صديق صديقك، أو صديقه، بلغ المستوى",circles:"صديق صديق",circleLimit:"هذا يكفي لليوم: 10 مكافآت كهذه في اليوم و100 في المجموع.",bonus:"ينال الصديق GOLD من الذهب تلقائيًا عند تأسيس عرينه، وMORE أخرى عند المستوى 5.",title:"مكافآت دعوة الأصدقاء",how:"أرسل الرابط إلى صديق بالزر الذي في الأعلى. يُحسب اللاعب الجديد الذي صنع ذئبه عبر الرابط فقط. لمس الزر وحده لا يُحسب.",at:"بلغ الصديق المستوى",
  came:"الذئاب القادمة",sign:"شارة «جامع القطيع»",have:"لديك",today:"مكافآت باقية اليوم",all:"المأخوذ في المجموع",none:"لم يأتِ أحد عبر رابطك بعد.",level:"المستوى",wait:"المكافأة جاهزة، المستوى",done:"أُخذت كل المكافآت",
  take:"أخذ",hut:"أسس عرينًا أولًا: تُحفظ المكافأة فيه.",gift:"هدية القادم الجديد",ask:"من دعاك؟",askHow:"إن دعاك صديق فاختر ذئبه: سينال مكافأة. الإجابة مرة واحدة فقط.",until:"الإجابة متاحة حتى",choose:"اختر ذئبًا",pick:"هذا صديقي",nobody:"لم يدعُني أحد",sure:"دعاك",sureNobody:"لم يدعُك أحد؟",final:"لا يمكن تغيير هذا لاحقًا.",yes:"نعم، صحيح",no:"رجوع",from:"دعاك",first:"لذئبك الجديد",fifth:"مكافأة المستوى 5",later:"الوصول إلى المستوى 5",taken:"أُخذت",
  load:"جارٍ تحميل الدعوات...",offline:"لم تُحمّل القائمة. أحاول مجددًا...",limit:"هذا يكفي لليوم: 3 مكافآت في اليوم و30 في المجموع. خذ الباقي غدًا.",full:"أُخذت مكافآت الأصدقاء الثلاثون كلها.",errors:{reward_limit:"أُخذت كل المكافآت.",lair_unavailable:"هذه المكافأة غير متاحة الآن.",answer_unavailable:"الإجابة محفوظة أو انتهى وقتها.",other:"لم ينجح الأمر. حاول مجددًا."}},
 zh:{circle:"你朋友的朋友，或他们的朋友，升到了等级",circles:"朋友的朋友",circleLimit:"今天够了：这类奖励每天10份，总共100份。",bonus:"朋友建立巢穴时自动获得GOLD金币，升到5级再得MORE。",title:"邀请朋友的奖励",how:"用上面的按钮把链接发给朋友。只有通过它创建狼的新玩家才算。只点按钮不算。",at:"朋友升到了等级",
  came:"来了的狼",sign:"“狼群召集者”标记",have:"你有",today:"今天还可领奖励",all:"总共已领",none:"还没有人通过你的链接来。",level:"等级",wait:"可领奖励，等级",done:"奖励全部领完",
  take:"领取",hut:"先建造巢穴：奖励会存放在那里。",gift:"新人礼物",ask:"谁邀请了你？",askHow:"如果是朋友叫你来的，请选他们的狼：他们会得到奖励。只能回答一次。",until:"可以回答到",choose:"选择一只狼",pick:"这是我的朋友",nobody:"没有人邀请我",sure:"邀请你的是",sureNobody:"没有人邀请你吗？",final:"以后不能更改。",yes:"对，没错",no:"返回",from:"邀请你的是",first:"给你的新狼",fifth:"5级奖励",later:"升到5级",taken:"已领取",
  load:"正在加载邀请……",offline:"列表加载失败，正在重试……",limit:"今天够了：每天3份奖励，总共30份。其余的明天再领。",full:"30份朋友奖励已全部领完。",errors:{reward_limit:"所有奖励都已领取。",lair_unavailable:"这份奖励现在不能领取。",answer_unavailable:"答案已经保存，或已不能回答。",other:"没有成功，请再试一次。"}},
 fr:{circle:"Un ami de ton ami, ou un ami de celui-ci, a atteint le niv.",circles:"Les amis des amis",circleLimit:"C’est assez pour aujourd’hui : 10 récompenses de ce type par jour et 100 en tout.",bonus:"Ton ami reçoit automatiquement GOLD d’or en fondant son repaire et encore MORE au niveau 5.",title:"Récompenses pour les amis",how:"Envoie ton lien à un ami avec le bouton ci-dessus. Seul compte un nouveau joueur qui crée un loup grâce à lui. Toucher le bouton ne suffit pas.",at:"Ton ami a atteint le niv.",
  came:"Loups venus",sign:"Marque « Rassembleur de meute »",have:"tu as",today:"Récompenses restantes aujourd’hui",all:"Prises en tout",none:"Personne n’est encore venu par ton lien.",level:"niv.",wait:"récompense au niv.",done:"toutes les récompenses sont prises",
  take:"Prendre",hut:"Bâtis d’abord un repaire : la récompense y sera rangée.",gift:"Cadeau de bienvenue",ask:"Qui t’a fait venir ?",askHow:"Si tu viens grâce à un ami, choisis son loup : il recevra une récompense. On ne répond qu’une fois.",until:"Tu peux répondre jusqu’au",choose:"Choisis un loup",pick:"C’est mon ami",nobody:"Personne ne m’a fait venir",sure:"Invitation de",sureNobody:"Personne ne t’a fait venir ?",final:"On ne pourra plus changer.",yes:"Oui, c’est ça",no:"Retour",from:"Invitation de",first:"Pour ton nouveau loup",fifth:"Pour le niveau 5",later:"atteins le niv. 5",taken:"pris",
  load:"Chargement des invitations…",offline:"La liste ne se charge pas. Nouvel essai…",limit:"C’est assez pour aujourd’hui : 3 récompenses par jour et 30 en tout. Prends les autres demain.",full:"Les 30 récompenses pour les amis sont prises.",errors:{reward_limit:"Toutes les récompenses sont déjà prises.",lair_unavailable:"Cette récompense ne peut pas être prise maintenant.",answer_unavailable:"La réponse est déjà enregistrée ou n’est plus possible.",other:"Ça n’a pas marché. Réessaie."}}
};
const RELOAD=60000,FRESH=10000;
export function mountInvites({doc,read,answer,act,onError=()=>{},onNews=()=>{}}){
 const root=doc.getElementById("invite-panel"),share=doc.getElementById("invite");
 if(!root||typeof read!=="function")return null;
 const win=doc.defaultView;
 let page=null,ready=true,failed=false,loading=false,again=false,asked=-Infinity,closed=true,language="ru",snapshot=null,state={},why="",picked="",sure="",sending=false,drawn="",timer=0;
 const shown=()=>doc.body?.dataset?.view==="pack";
 // Until the personal link is known a shared link would not count for anybody.
 function link(){if(!share)return;share.disabled=!closed&&ready&&!page;if(page?.link&&!closed)share.dataset.personal=page.link;else delete share.dataset.personal;}
 async function load(){
  if(closed||doc.hidden)return;
  if(loading){again=true;return;}
  loading=true;asked=Date.now();
  try{const next=await read();if(closed)return;page=next;ready=true;failed=false;onNews(news());}
  catch(e){
   if(closed)return;
   if(e?.message==="authentication_required")onError(e);
   else if(e?.message==="invites_unavailable"){ready=false;page=null;onNews(false);}
   else{failed=true;asked=Date.now()-RELOAD+10000;}
  }finally{loading=false;if(!closed){link();draw();if(again){again=false;void load();}}}
 }
 const news=()=>!!page.ask||!!snapshot?.lair?.founded&&hasReward(page);
 async function reply(key){
  sending=true;why="";draw();
  try{await answer(key);const {ask:_,...rest}=page??{};if(page)page=rest;}
  catch(e){if(e?.message==="authentication_required")onError(e);else why=e?.message==="answer_unavailable"?e.message:"other";}
  finally{sending=false;picked=sure="";}
  if(!closed){await load();draw();}
 }
 async function take(command){
  why="";try{why=await act(command)??"";}catch(e){onError(e);}
  if(!closed){await load();draw();}
 }
 function draw(){
  root.hidden=closed||!ready||!snapshot?.lair;if(root.hidden||!shown())return;
  const t=words[language]??words.ru,founded=!!snapshot.lair.founded,off=!!(state.busy||state.pending||state.refreshRequired);
  const key=JSON.stringify([page,failed,language,founded,off,why,picked,sure,sending]);if(key===drawn)return;drawn=key;
  root.replaceChildren();
  const add=(tag,text,cls,to=root)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;to.append(n);return n;};
  const claim=(command,label,pay,to)=>{const b=add("button",t.take+" · "+label+" · "+lootText(pay,language,true),"clan-main",to);b.type="button";b.disabled=off||!founded;b.onclick=()=>{if(!b.disabled){b.disabled=true;void take(command);}};};
  if(why||failed){const p=add("p",why?t.errors[why]??t.errors.other:t.offline,"clan-note");p.setAttribute("role","status");}
  if(!page){if(!failed)add("p",t.load);return;}
  if(!founded&&hasReward(page))add("p",t.hut,"clan-note");
  if(page.ask&&typeof answer==="function"){
   const box=add("section",undefined,"clan-card clan-hot"),press=(text,run,cls="")=>{const b=add("button",text,cls,box);b.type="button";b.disabled=sending;b.onclick=()=>{if(!b.disabled)run();};return b;};
   foldCard(box,add("h3",t.ask,"",box),"pack-ask",true);
   if(sure){
    const w=page.ask.wolves.find(x=>x.key===sure);
    add("p",(w?t.sure+": "+wolfName(w.name)+" · "+t.level+" "+w.level+".":t.sureNobody)+" "+t.final,"",box);
    press(t.yes,()=>void reply(w?w.key:"none"),"clan-main");press(t.no,()=>{sure="";draw();});
   }else{
    add("p",t.askHow,"",box);
    const field=add("label",t.choose,"clan-field",box),select=add("select",undefined,"",field);add("option","—","",select).value="";
    for(const w of page.ask.wolves)add("option",wolfName(w.name)+" · "+t.level+" "+w.level,"",select).value=w.key;
    select.value=page.ask.wolves.some(w=>w.key===picked)?picked:"";
    const go=press(t.pick,()=>{sure=select.value;draw();},"clan-main");go.disabled=!select.value;
    select.onchange=()=>{picked=select.value;go.disabled=!picked;};
    press(t.nobody,()=>{sure="none";draw();});
    add("p",t.until+" "+new Date(page.ask.until).toLocaleDateString(language,{day:"numeric",month:"long"}),"clan-label",box);
   }
  }
  const g=page.gift;
  if(g&&g.paid.length<2){
   const box=add("section",undefined,"clan-card clan-hot");foldCard(box,add("h3",t.gift,"",box),"pack-gift",true);add("p",t.from+": "+wolfName(g.name),"",box);
   const open=giftsOf(g);
   for(const [n,label] of [[1,t.first],[5,t.fifth]]){
    if(open.includes(n))claim("pack-gift:"+n,label,GIFTS[n],box);
    else add("p",(g.paid.includes(n)?"✓ ":"")+label+": "+lootText(GIFTS[n],language,true)+" · "+(g.paid.includes(n)?t.taken:t.later),"clan-label",box);
   }
  }
  const box=add("section",undefined,"clan-card");foldCard(box,add("h3",t.title,"",box),"pack-reward",true);add("p",t.how,"",box);
  add("p","🎁 "+t.bonus.replace("GOLD",GIFTS[1].gold).replace("MORE",GIFTS[5].gold),"",box);
  for(const n of [5,15])add("p",t.at+" "+n+": "+lootText(REWARDS[n],language,true),"",box);
  const c=page.circles,due=circleDue(page);
  if(c)add("p",t.circle+" "+CIRCLE.level+": "+lootText(circlePay(1),language,true),"",box);
  add("p",t.came+": "+page.count+" · "+(page.grown>=LIMIT.leader?"🐾 "+t.sign+": "+t.have:t.sign+": "+page.grown+" / "+LIMIT.leader+" ("+t.level+" 5)"),"clan-label",box);
  add("p",t.today+": "+left(page)+" · "+t.all+": "+page.total+" / "+LIMIT.total,"clan-label",box);
  if(c?.count){
   add("p",t.circles+": "+c.count+" · "+t.all+": "+c.total+" / "+CIRCLE.total,"clan-label",box);
   if(due)claim("pack-circles",t.circles+" ×"+due,circlePay(due),box);
   else if(c.ready)add("p",t.circleLimit,"clan-note",box);
  }
  if(!page.friends.length)add("p",t.none,"",box);
  if(!left(page)&&page.friends.some(f=>dueOf(f).length))add("p",page.total>=LIMIT.total?t.full:t.limit,"clan-note",box);
  for(const f of page.friends){
   const row=add("div",undefined,"clan-sign",box),text=add("p",undefined,"",row),due=dueOf(f),next=[5,15].find(n=>f.level<n);
   add("b",wolfName(f.name)+" · "+t.level+" "+f.level,"",text);add("span",next?t.wait+" "+next:due.length?"🎁":"✓ "+t.done,"",text);
   if(left(page))for(const n of due)claim("pack-reward:"+f.key+":"+n,t.level+" "+n,REWARDS[n],box);
  }
 }
 const enter=()=>{if(shown()){if(Date.now()-asked>=FRESH)void load();draw();}else why=sure="";};
 const wake=()=>{if(!doc.hidden&&Date.now()-asked>=FRESH)void load();};
 return Object.freeze({
  render(next){
   const founded=snapshot?.lair?.founded,level=snapshot?.character?.level;
   ({snapshot,state={},language}=next);
   if(!closed&&snapshot?.lair?.founded&&(founded===false||level<5&&snapshot.character.level>=5))void load();
   if(!snapshot){this.close();return;}
   if(closed){
    closed=false;ready=true;link();doc.addEventListener("clan-view",enter);doc.addEventListener("visibilitychange",wake);
    timer=win.setInterval(()=>{if((shown()||!page&&ready)&&Date.now()-asked>=RELOAD)void load();},1000);void load();
   }
   if(page)onNews(news());
   draw();
  },
  close(){
   if(closed)return;closed=true;page=null;failed=false;asked=-Infinity;why=drawn="";
   win.clearInterval(timer);doc.removeEventListener("clan-view",enter);doc.removeEventListener("visibilitychange",wake);
   root.hidden=true;root.replaceChildren();link();onNews(false);
  }
 });
}
