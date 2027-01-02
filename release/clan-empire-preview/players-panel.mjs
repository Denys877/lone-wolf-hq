import {wolfName,worldWolf,worldLabel} from "./map-world.mjs";
import {foldCard,isOpen,remember} from "./fold.mjs";
import {iconNode} from "./camp-art.mjs";
import {crestNode} from "./clan-view.mjs";
import {mountYard} from "./camp-yard.mjs";
import {FORMS} from "./appearance.mjs";
import {matesOf,TABS,pickPlayers,portrait} from "./players-world.mjs";
// Other wolves of the server. In the camp: a strip of portraits at the bottom
// with a search and three lists. In the "Pack" window: everybody, line by line.
// Until the server can answer, the camp keeps its former button to the map.
const words={
 ru:{fold:"Свернуть список игроков",unfold:"Развернуть список игроков",friends:"Друзья",online:"В сети",server:"На сервере",all:"Все игроки",find:"Поиск на сервере",search:"Поиск",stop:"Закрыть поиск",prev:"Назад по списку",next:"Дальше по списку",pack:"Стая: все игроки и приглашение",level:"ур.",
  load:"Загружаем волков…",offline:"Список не загрузился. Пробую снова…",none:"Никого не найдено",noFriends:"Друзей пока нет. Нажми на волка во вкладке «На сервере» и выбери «В друзья».",
  here:"в сети",away:"не в сети",add:"В друзья",drop:"Убрать из друзей",map:"Показать на карте",me:"Это ты",hero:"Открыть героя",yard:"Посмотреть двор",back:"В свой лагерь",hall:"Ратуша",sawmill:"Лесопилка",store:"Склад",barracks:"Казармы",empty:"Логово ещё не построено",look:"Осматриваем двор…",lost:"Двор не показался.",again:"Ещё раз",close:"Закрыть",leader:"Собиратель стаи",total:"Волков на сервере",first:"показаны первые",
  errors:{friends_full:"В друзьях уже 100 волков. Сначала убери кого-нибудь.",player_unavailable:"Этого волка больше нет.",other:"Не получилось. Попробуй ещё раз."}},
 uk:{fold:"Згорнути список гравців",unfold:"Розгорнути список гравців",friends:"Друзі",online:"У мережі",server:"На сервері",all:"Усі гравці",find:"Пошук на сервері",search:"Пошук",stop:"Закрити пошук",prev:"Назад по списку",next:"Далі по списку",pack:"Зграя: усі гравці й запрошення",level:"рів.",
  load:"Завантажуємо вовків…",offline:"Список не завантажився. Пробую знову…",none:"Нікого не знайдено",noFriends:"Друзів поки немає. Натисни на вовка у вкладці «На сервері» й обери «У друзі».",
  here:"у мережі",away:"не в мережі",add:"У друзі",drop:"Прибрати з друзів",map:"Показати на мапі",me:"Це ти",hero:"Відкрити героя",yard:"Подивитися двір",back:"До свого табору",hall:"Ратуша",sawmill:"Лісопилка",store:"Склад",barracks:"Казарми",empty:"Лігво ще не збудоване",look:"Оглядаємо двір…",lost:"Двір не показався.",again:"Ще раз",close:"Закрити",leader:"Збирач зграї",total:"Вовків на сервері",first:"показано перших",
  errors:{friends_full:"У друзях уже 100 вовків. Спершу прибери когось.",player_unavailable:"Цього вовка більше немає.",other:"Не вийшло. Спробуй ще раз."}},
 en:{fold:"Hide the list of players",unfold:"Show the list of players",friends:"Friends",online:"Online",server:"Server",all:"All players",find:"Search the server",search:"Search",stop:"Close the search",prev:"Back along the list",next:"Further along the list",pack:"Pack: all players and the invitation",level:"lv.",
  load:"Loading wolves…",offline:"The list did not load. Trying again…",none:"Nobody found",noFriends:"No friends yet. Tap a wolf in “Server” and choose “Add friend”.",
  here:"online",away:"offline",add:"Add friend",drop:"Remove friend",map:"Show on the map",me:"This is you",hero:"Open the hero",yard:"Visit the camp",back:"To your camp",hall:"Hall",sawmill:"Sawmill",store:"Storehouse",barracks:"Barracks",empty:"The lair is not built yet",look:"Looking around…",lost:"The camp did not show.",again:"Try again",close:"Close",leader:"Pack gatherer",total:"Wolves on the server",first:"showing the first",
  errors:{friends_full:"You already have 100 friends. Remove somebody first.",player_unavailable:"This wolf is gone.",other:"That did not work. Try again."}},
 ar:{fold:"إخفاء قائمة اللاعبين",unfold:"إظهار قائمة اللاعبين",friends:"الأصدقاء",online:"المتصلون",server:"الخادم",all:"كل اللاعبين",find:"البحث في الخادم",search:"بحث",stop:"إغلاق البحث",prev:"السابق في القائمة",next:"التالي في القائمة",pack:"القطيع: كل اللاعبين والدعوة",level:"المستوى",
  load:"جارٍ تحميل الذئاب...",offline:"لم تُحمّل القائمة. أحاول مجددًا...",none:"لم يُعثر على أحد",noFriends:"لا أصدقاء بعد. المس ذئبًا في «الخادم» واختر «إضافة صديق».",
  here:"متصل",away:"غير متصل",add:"إضافة صديق",drop:"إزالة من الأصدقاء",map:"إظهار على الخريطة",me:"هذا أنت",hero:"فتح البطل",yard:"زيارة المخيم",back:"إلى مخيمك",hall:"القاعة",sawmill:"المنشرة",store:"المستودع",barracks:"الثكنة",empty:"لم يُؤسس العرين بعد",look:"أنظر حولي...",lost:"لم يظهر المخيم.",again:"حاول مجددًا",close:"إغلاق",leader:"جامع القطيع",total:"الذئاب على الخادم",first:"المعروض أول",
  errors:{friends_full:"لديك 100 صديق. أزل صديقًا أولًا.",player_unavailable:"لم يعد هذا الذئب موجودًا.",other:"لم ينجح الأمر. حاول مجددًا."}},
 zh:{fold:"收起玩家列表",unfold:"展开玩家列表",friends:"朋友",online:"在线",server:"服务器",all:"所有玩家",find:"在服务器中查找",search:"查找",stop:"关闭查找",prev:"列表往回",next:"列表往后",pack:"狼群：所有玩家和邀请",level:"等级",
  load:"正在加载狼……",offline:"列表加载失败，正在重试……",none:"没有找到",noFriends:"还没有朋友。在“服务器”里点一只狼，选“加为朋友”。",
  here:"在线",away:"离线",add:"加为朋友",drop:"移除朋友",map:"在地图上显示",me:"这是你",hero:"打开英雄",yard:"参观营地",back:"回自己的营地",hall:"大厅",sawmill:"锯木厂",store:"仓库",barracks:"兵营",empty:"巢穴还没有建造",look:"四处看看……",lost:"营地没有显示出来。",again:"再试一次",close:"关闭",leader:"狼群召集者",total:"服务器上的狼",first:"显示前",
  errors:{friends_full:"你已有100位朋友。请先移除一位。",player_unavailable:"这只狼已经不在了。",other:"没有成功，请再试一次。"}},
 fr:{fold:"Replier la liste des joueurs",unfold:"Déplier la liste des joueurs",friends:"Amis",online:"En ligne",server:"Serveur",all:"Tous les joueurs",find:"Chercher sur le serveur",search:"Chercher",stop:"Fermer la recherche",prev:"Reculer dans la liste",next:"Avancer dans la liste",pack:"Meute : tous les joueurs et l’invitation",level:"niv.",
  load:"Chargement des loups…",offline:"La liste ne se charge pas. Nouvel essai…",none:"Personne trouvé",noFriends:"Pas encore d’amis. Touche un loup dans « Serveur » et choisis « Ajouter en ami ».",
  here:"en ligne",away:"hors ligne",add:"Ajouter en ami",drop:"Retirer des amis",map:"Montrer sur la carte",me:"C’est toi",hero:"Ouvrir le héros",yard:"Visiter le camp",back:"Vers ton camp",hall:"Salle",sawmill:"Scierie",store:"Entrepôt",barracks:"Caserne",empty:"Le repaire n’est pas encore bâti",look:"On regarde…",lost:"Le camp ne s’affiche pas.",again:"Réessayer",close:"Fermer",leader:"Rassembleur de meute",total:"Loups sur le serveur",first:"affichés, les premiers",
  errors:{friends_full:"Tu as déjà 100 amis. Retire d’abord quelqu’un.",player_unavailable:"Ce loup n’est plus là.",other:"Ça n’a pas marché. Réessaie."}}
};
export const RELOAD=60000,FRESH=15000;
const STRIP=60;
export function mountPlayers({doc,read,friend,yard=null,open,look,onReady=()=>{},onError=()=>{}}){
 const root=doc.getElementById("home-players"),list=doc.getElementById("players-panel"),camp=doc.getElementById("camp");
 if(!root||!list||!camp||typeof read!=="function")return null;
 const win=doc.defaultView,make=(tag,cls,to)=>{const n=doc.createElement(tag);if(cls)n.className=cls;to?.append(n);return n;};
 const press=(cls,to,run)=>{const b=make("button",cls,to);b.type="button";b.onclick=run;return b;};
 let page=null,ready=false,failed=false,loading=false,asked=-Infinity,closed=true,language="ru",t=words.ru,tab=null,word="",searching=false,picked="",why="",busy=false,timer=0,world=false,drawnStrip="",drawnRows="",rowWord="";
 root.replaceChildren();list.replaceChildren();
 // Built once: a redraw never takes a button or the text field from under a finger.
 const top=make("div","pl-row",root),prev=press("pl-arrow",top,()=>slide(-1)),strip=make("div","pl-strip",top),next=press("pl-arrow pl-next",top,()=>slide(1));
 const low=make("div","pl-low",root),lens=press("pl-lens",low,()=>{searching=!searching;if(!searching){word="";input.value="";}drawStrip();if(searching)input.focus();});
 const tabs=make("div","pl-tabs",low),input=make("input","pl-find",low),buttons=new Map();
 input.type="search";input.maxLength=32;input.autocomplete="off";input.enterKeyHint="search";input.oninput=()=>{word=input.value;strip.scrollLeft=0;drawStrip();};
 input.onkeydown=e=>{if(e.key==="Enter")input.blur();};
 for(const id of [...TABS,"all"]){
  const b=press("",tabs,()=>{if(id==="all"){open("pack");return;}tab=id;strip.scrollLeft=0;drawStrip();});
  if(id==="online")make("i","pl-dot",b);if(id==="all")b.append(iconNode(doc,"list"));
  buttons.set(id,{b,label:make("span","",b)});
 }
 // The bar goes down behind its own arrow; the choice is kept on this device.
 let folded=!isOpen(doc,"camp-players",true);
 const flap=press("pl-fold",root,()=>{folded=!folded;remember(doc,"camp-players",!folded);drawFold();});
 function drawFold(){
  root.classList.toggle("pl-folded",folded);if(folded)doc.body.dataset.playersFolded="";else delete doc.body.dataset.playersFolded;
  flap.setAttribute("aria-expanded",String(!folded));flap.setAttribute("aria-label",folded?t.unfold:t.fold);if(!folded)edges();
 }
 // A tapped wolf is visited: its camp lies over the own one, and the strip stays
 // below, so the next yard is one tap away. The own wolf only gets its card.
 const place=make("div","pl-yard",camp),sight=mountYard({doc,root:place}),home=press("pl-home",camp,()=>pick(""));place.hidden=home.hidden=true;
 const card=make("section","world-card camp-card pl-card",camp);card.hidden=true;
 const FRESH_YARD=30000,seenYards=new Map();let wanted="",failedYard="";
 const visits=p=>!!p&&!p.me&&page?.yards===true&&typeof yard==="function";
 async function visit(key){
  const old=seenYards.get(key);if(wanted===key||failedYard===key||old&&Date.now()-old.at<FRESH_YARD)return;
  wanted=key;
  try{const y=await yard(key);if(closed)return;seenYards.set(key,{y,at:Date.now()});}
  catch(e){if(closed)return;if(e?.message==="authentication_required")onError(e);failedYard=key;}
  finally{if(wanted===key)wanted="";if(!closed&&picked===key)drawCard();}
 }
 const title=foldCard(list,make("h3","pl-title",list),"pack-wolves",true),head=make("div","pl-head",list),seek=make("input","pl-find",head),rows=make("div","pl-list",list);
 seek.type="search";seek.maxLength=32;seek.autocomplete="off";seek.oninput=()=>{rowWord=seek.value;drawRows();};
 const view=()=>doc.body?.dataset?.view,shown=()=>!closed&&(view()==="home"||view()==="pack");
 const wolf=key=>page?.players.find(p=>p.key===key)??null;
 const isMate=p=>matesOf(page?.players??[])(p);
 function face(p,to){
  to.classList.toggle("pl-mate",isMate(p));
  const n=make("span","pl-face",to),[x,y]=portrait(p),img=make("span","pl-wolf",n);img.style.backgroundPosition=x*20+"% "+y*100/(FORMS.length-1)+"%";
  if(p.online)make("i","pl-dot",n);
  return n;
 }
 function slide(way){strip.scrollBy({left:way*Math.max(72,strip.clientWidth-72),behavior:"smooth"});}
 // An arrow goes dark at its end of the strip.
 function edges(){const x=strip.scrollLeft,max=strip.scrollWidth-strip.clientWidth;prev.disabled=x<4;next.disabled=x>max-4;}
 strip.addEventListener("scroll",edges,{passive:true});
 const status=p=>worldWolf(p.name)?worldLabel(language):(p.online?"🟢 "+t.here:t.away);
 function acts(p,to){
  if(why){const n=make("p","pl-why",to);n.textContent=t.errors[why]??t.errors.other;n.setAttribute("role","status");}
  const row=make("div","pl-acts",to);
  if(p.me){press("",row,()=>{pick("");open("hero");}).textContent=t.hero;return;}
  const b=press(p.friend?"":"pl-main",row,()=>void change(p));b.textContent=p.friend?t.drop:t.add;b.disabled=busy;
  if(to===rows&&visits(p))press("",row,()=>{open("home");pick(p.key);}).textContent=t.yard;
  if(world&&Number.isInteger(p.home))press("",row,()=>{pick("");look({cell:p.home,name:p.name,level:p.den});}).textContent=t.map;
 }
 function about(p,to){
  const line=make("p","pl-about",to);if(p.clan){line.append(crestNode(doc,p.clan.crest));make("span","",line).textContent=p.clan.name;}
  if(p.leader)make("span","title-face",line).textContent="🐾 "+t.leader;
  make("span","",line).textContent=p.me?t.me:status(p);
 }
 function pick(key){picked=key;why=failedYard="";drawStrip();drawRows();}
 async function change(p){
  if(busy)return;busy=true;why="";drawCard();drawRows();
  try{const r=await friend(p.key,!p.friend);if(page)page={...page,players:page.players.map(x=>{if(x.key!==r.key)return x;const {friend:_,...rest}=x;return r.friend?{...rest,friend:true}:rest;})};}
  catch(e){if(e?.message==="authentication_required")onError(e);else why=e?.message??"other";}
  finally{busy=false;if(!closed){drawStrip();drawRows();}}
 }
 function drawCard(){
  const p=view()==="home"&&ready?wolf(picked):null,had=!card.hidden;
  const guest=visits(p);
  card.hidden=!p;card.replaceChildren();card.classList.toggle("pl-visit",guest);
  home.hidden=!guest;const own=camp.querySelector(".camp-track");if(own)own.inert=guest;
  if(guest)doc.body.dataset.visit="";else delete doc.body.dataset.visit;
  if(!guest)sight.hide();
  if(!p)return;
  if(guest){drawYard(p);return;}
  const shut=press("world-close",card,()=>pick(""));shut.textContent="✕";shut.setAttribute("aria-label",t.close);
  make("h2","",card).textContent=(p.leader?"🐾 ":"")+wolfName(p.name)+" · "+t.level+" "+p.level;about(p,card);acts(p,card);
  if(!had)card.scrollTop=0;
 }
 function drawYard(p){
  const y=seenYards.get(p.key)?.y,had=place.dataset.key===p.key;void visit(p.key);
  home.textContent="‹ "+t.back;
  const h=make("h2","",card);h.textContent=(p.friend?"⭐ ":"")+(p.leader?"🐾 ":"")+wolfName(p.name)+" · "+t.level+" "+p.level;about(p,card);
  const levels=y?.levels,line=make("p","pl-build",card);line.setAttribute("role","status");
  if(levels)for(const [id,word] of [["den",t.hall],["sawmill",t.sawmill],["store",t.store],["barracks",t.barracks]]){if(levels[id])make("span","",line).textContent=word+" "+levels[id];}
  else line.textContent=y?t.empty:failedYard===p.key?t.lost:t.look;
  if(!y&&failedYard===p.key)press("pl-again",line,()=>{failedYard="";drawCard();}).textContent=t.again;
  acts(p,card);
  place.dataset.key=p.key;sight.show({form:y?.form??p.form,den:y?levels?.den??0:p.den??0,yard:y});
  // The painting ends where the card begins.
  place.style.bottom=Math.max(0,card.offsetHeight-16)+"px";sight.layout();
  if(!had)card.scrollTop=0;
 }
 function drawStrip(){
  root.hidden=closed||!ready;if(root.hidden){drawCard();return;}
  const players=page?.players??[];tab??=players.some(p=>p.friend)?"friends":page?"online":null;
  root.classList.toggle("pl-search",searching);input.hidden=!searching;tabs.hidden=searching;
  input.placeholder=t.find;input.setAttribute("aria-label",t.find);lens.setAttribute("aria-label",searching?t.stop:t.search);lens.setAttribute("aria-expanded",String(searching));
  lens.replaceChildren(iconNode(doc,searching?"close":"lens"));prev.setAttribute("aria-label",t.prev);next.setAttribute("aria-label",t.next);
  for(const [id,{b,label}] of buttons){label.textContent=t[id];if(id!=="all")b.setAttribute("aria-pressed",String(id===tab));}
  const all=pickPlayers(players,tab??"online",searching?word:""),found=all.slice(0,STRIP),empty=!page?(failed?t.offline:t.load):all.length?"":searching&&word.trim()?t.none:tab==="friends"?t.noFriends:t.none;
  const key=JSON.stringify([language,found,found.map(isMate),empty,picked]);
  if(key!==drawnStrip){
   drawnStrip=key;const at=strip.scrollLeft,kept=strip.contains(doc.activeElement)?doc.activeElement.dataset.key:"";strip.replaceChildren();
   for(const p of found){
    const b=press("pl-cell",strip,()=>pick(picked===p.key?"":p.key));b.dataset.key=p.key;face(p,b);
    b.setAttribute("aria-label",wolfName(p.name)+", "+t.level+" "+p.level+", "+(p.me?t.me:status(p))+(p.clan?", "+p.clan.name:""));b.setAttribute("aria-pressed",String(picked===p.key));
    if(picked?picked===p.key:p.me)b.classList.add("pl-on");
    if(p.key===kept)b.focus({preventScroll:true});
   }
   if(empty)make("p","pl-empty",strip).textContent=empty;
   const pack=press("pl-cell pl-pack",strip,()=>open("pack"));make("span","pl-face",pack).append(iconNode(doc,"group"));pack.setAttribute("aria-label",t.pack);
   strip.scrollLeft=at;
  }
  edges();drawFold();drawCard();
 }
 function drawRows(){
  list.hidden=closed||!ready;if(list.hidden||view()!=="pack")return;
  const players=page?.players??[],found=pickPlayers(players,"server",rowWord);
  title.textContent=t.total+": "+(page?.total??"…")+(page&&page.total>players.length?" · "+t.first+" "+players.length:"");seek.placeholder=t.find;seek.setAttribute("aria-label",t.find);
  const key=JSON.stringify([language,found,found.map(isMate),picked,why,busy,world,failed,!!page]);if(key===drawnRows)return;drawnRows=key;
  rows.replaceChildren();
  for(const p of found){
   const b=press("pl-line",rows,()=>pick(picked===p.key?"":p.key));face(p,b);const text=make("span","pl-text",b);
   make("b","",text).textContent=(p.friend?"⭐ ":"")+(p.leader?"🐾 ":"")+wolfName(p.name)+" · "+t.level+" "+p.level;make("small","",text).textContent=[p.me?t.me:status(p),p.leader?t.leader:"",p.clan?.name].filter(Boolean).join(" · ");
   b.setAttribute("aria-expanded",String(picked===p.key));if(p.me)b.classList.add("pl-on");
   if(picked===p.key)acts(p,rows);
  }
  if(!found.length)make("p","pl-empty",rows).textContent=!page?(failed?t.offline:t.load):t.none;
 }
 async function load(){
  if(closed||loading||busy||doc.hidden)return;
  loading=true;asked=Date.now();
  try{const next=await read();if(closed)return;page=next;failed=false;if(!ready){ready=true;onReady(true);}}
  catch(e){
   if(closed)return;
   if(e?.message==="authentication_required")onError(e);
   else if(e?.message==="players_unavailable"){if(ready||!page){ready=false;page=null;onReady(false);}}
   else{failed=true;asked=Date.now()-RELOAD+10000;}
  }finally{loading=false;if(!closed){drawStrip();drawRows();}}
 }
 let last="";
 const enter=()=>{
  if(closed)return;const now=view();
  if(now!==last){last=now;picked=why="";}
  if(shown()&&Date.now()-asked>=FRESH)void load();
  drawStrip();drawRows();
 };
 const wake=()=>{if(!doc.hidden&&shown()&&Date.now()-asked>=FRESH)void load();};
 // Any other object of the camp takes the place of the card.
 const away=e=>{if(picked&&!visits(wolf(picked))&&!card.contains(e.target))pick("");};
 return Object.freeze({
  render(next){
   ({language}=next);t=words[language]??words.ru;world=!!next.snapshot?.lair?.map;
   if(!next.snapshot){this.close();return;}
   if(closed){
    closed=false;last=view()??"";
    doc.addEventListener("clan-view",enter);doc.addEventListener("visibilitychange",wake);camp.addEventListener("click",away);
    timer=win.setInterval(()=>{if(shown()&&Date.now()-asked>=RELOAD)void load();},1000);void load();
   }
   drawStrip();drawRows();
  },
  close(){
   if(closed)return;closed=true;ready=false;page=null;asked=-Infinity;picked=drawnStrip=drawnRows=failedYard="";seenYards.clear();sight.hide();home.hidden=true;delete doc.body.dataset.visit;
   win.clearInterval(timer);doc.removeEventListener("clan-view",enter);doc.removeEventListener("visibilitychange",wake);camp.removeEventListener("click",away);
   root.hidden=list.hidden=card.hidden=true;onReady(false);
  }
 });
}
