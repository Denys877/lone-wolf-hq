import {lootText} from "./army-view.mjs";
import {GIFTS,LIMIT,REWARDS,dueOf,giftsOf,hasReward,left} from "./invite-world.mjs";
// Under the "invite" button of the Pack window: who came by the personal link,
// how far each wolf has grown and what may be taken for it.
const words={
 ru:{title:"Награда за друзей",how:"Отправь другу свою ссылку кнопкой выше. Засчитывается только новый игрок, который создал волка по ней. Просто нажать кнопку мало.",at:"Друг дорос до ур.",
  came:"Пришло волков",sign:"Знак «Вожак стаи»",have:"получен",today:"Сегодня ещё наград",all:"Всего взято",none:"По твоей ссылке пока никто не пришёл.",level:"ур.",wait:"награда на ур.",done:"все награды получены",
  take:"Забрать",hut:"Сначала построй логово: награду кладут туда.",gift:"Подарок новичку",from:"Тебя пригласил волк",first:"За твоего волка",fifth:"За 5 уровень",later:"дорасти до ур. 5",taken:"получено",
  load:"Загружаем приглашения…",offline:"Список не загрузился. Пробую снова…",limit:"На сегодня хватит: не больше 3 наград в день и 30 всего. Остальные можно забрать завтра.",full:"Взяты все 30 наград за друзей.",errors:{reward_limit:"Лимит наград исчерпан.",lair_unavailable:"Эту награду сейчас взять нельзя."}},
 uk:{title:"Нагорода за друзів",how:"Надішли другові своє посилання кнопкою вище. Зараховується лише новий гравець, який створив за ним вовка. Просто натиснути кнопку замало.",at:"Друг доріс до рів.",
  came:"Прийшло вовків",sign:"Знак «Ватажок зграї»",have:"отримано",today:"Сьогодні ще нагород",all:"Усього взято",none:"За твоїм посиланням поки ніхто не прийшов.",level:"рів.",wait:"нагорода на рів.",done:"усі нагороди отримано",
  take:"Забрати",hut:"Спершу збудуй лігво: нагороду кладуть туди.",gift:"Подарунок новачкові",from:"Тебе запросив вовк",first:"За твого вовка",fifth:"За 5 рівень",later:"дорости до рів. 5",taken:"отримано",
  load:"Завантажуємо запрошення…",offline:"Список не завантажився. Пробую знову…",limit:"На сьогодні досить: не більше 3 нагород на день і 30 усього. Решту можна забрати завтра.",full:"Узято всі 30 нагород за друзів.",errors:{reward_limit:"Ліміт нагород вичерпано.",lair_unavailable:"Цю нагороду зараз узяти не можна."}},
 en:{title:"Rewards for friends",how:"Send a friend your link with the button above. Only a new player who creates a wolf through it counts. Just tapping the button is not enough.",at:"Friend reached lv.",
  came:"Wolves that came",sign:"“Pack leader” mark",have:"yours",today:"Rewards left today",all:"Taken in total",none:"Nobody has come by your link yet.",level:"lv.",wait:"reward at lv.",done:"all rewards taken",
  take:"Take",hut:"Build a lair first: the reward is stored there.",gift:"Newcomer's gift",from:"You were invited by",first:"For your new wolf",fifth:"For level 5",later:"reach lv. 5",taken:"taken",
  load:"Loading invitations…",offline:"The list did not load. Trying again…",limit:"Enough for today: 3 rewards a day and 30 in total. Take the others tomorrow.",full:"All 30 rewards for friends are taken.",errors:{reward_limit:"The reward limit is reached.",lair_unavailable:"This reward cannot be taken now."}}
};
const RELOAD=60000,FRESH=10000;
export function mountInvites({doc,read,act,onError=()=>{},onNews=()=>{}}){
 const root=doc.getElementById("invite-panel"),share=doc.getElementById("invite");
 if(!root||typeof read!=="function")return null;
 const win=doc.defaultView;
 let page=null,ready=true,failed=false,loading=false,again=false,asked=-Infinity,closed=true,language="ru",snapshot=null,state={},why="",drawn="",timer=0;
 const shown=()=>doc.body?.dataset?.view==="pack";
 // Until the personal link is known a shared link would not count for anybody.
 function link(){if(!share)return;share.disabled=!closed&&ready&&!page;if(page?.link&&!closed)share.dataset.personal=page.link;else delete share.dataset.personal;}
 async function load(){
  if(closed||doc.hidden)return;
  if(loading){again=true;return;}
  loading=true;asked=Date.now();
  try{const next=await read();if(closed)return;page=next;ready=true;failed=false;onNews(!!snapshot?.lair?.founded&&hasReward(page));}
  catch(e){
   if(closed)return;
   if(e?.message==="authentication_required")onError(e);
   else if(e?.message==="invites_unavailable"){ready=false;page=null;onNews(false);}
   else{failed=true;asked=Date.now()-RELOAD+10000;}
  }finally{loading=false;if(!closed){link();draw();if(again){again=false;void load();}}}
 }
 async function take(command){
  why="";try{why=await act(command)??"";}catch(e){onError(e);}
  if(!closed){await load();draw();}
 }
 function draw(){
  root.hidden=closed||!ready||!snapshot?.lair;if(root.hidden||!shown())return;
  const t=words[language]??words.ru,founded=!!snapshot.lair.founded,off=!!(state.busy||state.pending||state.refreshRequired);
  const key=JSON.stringify([page,failed,language,founded,off,why]);if(key===drawn)return;drawn=key;
  root.replaceChildren();
  const add=(tag,text,cls,to=root)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;to.append(n);return n;};
  const claim=(command,label,pay,to)=>{const b=add("button",t.take+" · "+label+" · "+lootText(pay,language,true),"clan-main",to);b.type="button";b.disabled=off||!founded;b.onclick=()=>{if(!b.disabled){b.disabled=true;void take(command);}};};
  if(why||failed){const p=add("p",why?t.errors[why]??t.errors.lair_unavailable:t.offline,"clan-note");p.setAttribute("role","status");}
  if(!page){if(!failed)add("p",t.load);return;}
  if(!founded&&hasReward(page))add("p",t.hut,"clan-note");
  const g=page.gift;
  if(g&&g.paid.length<2){
   const box=add("section",undefined,"clan-card clan-hot");add("h3",t.gift,"",box);add("p",t.from+": "+g.name,"",box);
   const open=giftsOf(g);
   for(const [n,label] of [[1,t.first],[5,t.fifth]]){
    if(open.includes(n))claim("pack-gift:"+n,label,GIFTS[n],box);
    else add("p",(g.paid.includes(n)?"✓ ":"")+label+": "+lootText(GIFTS[n],language,true)+" · "+(g.paid.includes(n)?t.taken:t.later),"clan-label",box);
   }
  }
  const box=add("section",undefined,"clan-card");add("h3",t.title,"",box);add("p",t.how,"",box);
  for(const n of [5,15])add("p",t.at+" "+n+": "+lootText(REWARDS[n],language,true),"",box);
  add("p",t.came+": "+page.count+" · "+(page.grown>=LIMIT.leader?"🐾 "+t.sign+": "+t.have:t.sign+": "+page.grown+" / "+LIMIT.leader+" ("+t.level+" 5)"),"clan-label",box);
  add("p",t.today+": "+left(page)+" · "+t.all+": "+page.total+" / "+LIMIT.total,"clan-label",box);
  if(!page.friends.length)add("p",t.none,"",box);
  if(!left(page)&&page.friends.some(f=>dueOf(f).length))add("p",page.total>=LIMIT.total?t.full:t.limit,"clan-note",box);
  for(const f of page.friends){
   const row=add("div",undefined,"clan-sign",box),text=add("p",undefined,"",row),due=dueOf(f),next=[5,15].find(n=>f.level<n);
   add("b",f.name+" · "+t.level+" "+f.level,"",text);add("span",next?t.wait+" "+next:due.length?"🎁":"✓ "+t.done,"",text);
   if(left(page))for(const n of due)claim("pack-reward:"+f.key+":"+n,t.level+" "+n,REWARDS[n],box);
  }
 }
 const enter=()=>{if(shown()){if(Date.now()-asked>=FRESH)void load();draw();}else why="";};
 const wake=()=>{if(!doc.hidden&&Date.now()-asked>=FRESH)void load();};
 return Object.freeze({
  render(next){
   ({snapshot,state={},language}=next);
   if(!snapshot){this.close();return;}
   if(closed){
    closed=false;ready=true;link();doc.addEventListener("clan-view",enter);doc.addEventListener("visibilitychange",wake);
    timer=win.setInterval(()=>{if((shown()||!page&&ready)&&Date.now()-asked>=RELOAD)void load();},1000);void load();
   }
   if(page)onNews(!!snapshot.lair?.founded&&hasReward(page));
   draw();
  },
  close(){
   if(closed)return;closed=true;page=null;failed=false;asked=-Infinity;why=drawn="";
   win.clearInterval(timer);doc.removeEventListener("clan-view",enter);doc.removeEventListener("visibilitychange",wake);
   root.hidden=true;root.replaceChildren();link();onNews(false);
  }
 });
}
