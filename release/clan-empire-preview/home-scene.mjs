import {iconNode} from "./camp-art.mjs";
import {questReady} from "./quest-view.mjs";
import {mountCamp} from "./camp-scene.mjs";
import {ROOMY,isOpen,remember,roomy} from "./fold.mjs";
import {countdownText,healthNow} from "./remedies.mjs";
import {all as buildings,words as lairWords} from "./lair-view.mjs";
// The home screen: the camp picture with buttons around it. Every section the
// game already had opens as a window of its own; nothing here talks to the server.
const titles={
 ru:{fold:"Свернуть верхнюю панель",unfold:"Развернуть верхнюю панель",home:"Лагерь",map:"Карта мира",lair:"Ратуша",bag:"Рюкзак",hero:"Зал Вожака",hunt:"Охота",craft:"Крафт",shop:"Магазин",daily:"Награда",guide:"Помощь",pack:"Стая",clan:"Клан",quests:"Задания",settings:"Настройки",back:"Назад",gift:"есть подарок",news:"есть новое",level:"Ур.",health:"Здоровье",energy:"Энергия",gold:"Золото",menu:"Разделы игры",retry:"Повторить",refresh:"Обновить"},
 uk:{fold:"Згорнути верхню панель",unfold:"Розгорнути верхню панель",home:"Табір",map:"Мапа світу",lair:"Ратуша",bag:"Рюкзак",hero:"Зала Ватажка",hunt:"Полювання",craft:"Крафт",shop:"Магазин",daily:"Нагорода",guide:"Допомога",pack:"Зграя",clan:"Клан",quests:"Завдання",settings:"Опції",back:"Назад",gift:"є подарунок",news:"є нове",level:"Рів.",health:"Здоров’я",energy:"Енергія",gold:"Золото",menu:"Розділи гри",retry:"Повторити",refresh:"Оновити"},
 en:{fold:"Fold the top panel",unfold:"Unfold the top panel",home:"Camp",map:"World map",lair:"Hall",bag:"Backpack",hero:"Leader’s Hall",hunt:"Hunt",craft:"Craft",shop:"Shop",daily:"Reward",guide:"Help",pack:"Pack",clan:"Clan",quests:"Quests",settings:"Settings",back:"Back",gift:"a gift is waiting",news:"something new",level:"Lv.",health:"Health",energy:"Energy",gold:"Gold",menu:"Game sections",retry:"Retry",refresh:"Refresh"},
 ar:{fold:"طي اللوحة العلوية",unfold:"فتح اللوحة العلوية",home:"المخيم",map:"خريطة العالم",lair:"القاعة",bag:"الحقيبة",hero:"قاعة القائد",hunt:"الصيد",craft:"الصناعة",shop:"المتجر",daily:"المكافآت",guide:"مساعدة",pack:"القطيع",clan:"العشيرة",quests:"المهام",settings:"الإعدادات",back:"رجوع",gift:"هدية تنتظرك",news:"هناك جديد",level:"Lv.",health:"الصحة",energy:"الطاقة",gold:"ذهب",menu:"أقسام اللعبة",retry:"إعادة",refresh:"تحديث"},
 zh:{fold:"收起顶部面板",unfold:"展开顶部面板",home:"营地",map:"世界地图",lair:"大厅",bag:"背包",hero:"首领大厅",hunt:"狩猎",craft:"制作",shop:"商店",daily:"奖励",guide:"帮助",pack:"狼群",clan:"氏族",quests:"任务",settings:"设置",back:"返回",gift:"有礼物等着你",news:"有新内容",level:"Lv.",health:"生命",energy:"体力",gold:"金币",menu:"游戏分区",retry:"重试",refresh:"刷新"},
 fr:{fold:"Replier le panneau du haut",unfold:"Déplier le panneau du haut",home:"Camp",map:"Carte",lair:"Salle",bag:"Sac à dos",hero:"Salle du Chef",hunt:"Chasse",craft:"Artisanat",shop:"Boutique",daily:"Cadeau",guide:"Aide",pack:"Meute",clan:"Clan",quests:"Quêtes",settings:"Réglages",back:"Retour",gift:"un cadeau t’attend",news:"du nouveau",level:"Niv.",health:"Santé",energy:"Énergie",gold:"Or",menu:"Parties du jeu",retry:"Réessayer",refresh:"Actualiser"}
};
const views=["home","map","lair","bag","hero","hunt","craft","shop","daily","guide","pack","clan","quests","settings"];
// Every section has its sign in the camp, so the bottom only leads back there;
// in the camp itself its place is taken by the players (players-panel.mjs). Until
// those can be shown, the same button leads out to the world map.
const dock=["home"],rail=["daily","pack","settings"];
// A wide window has room for every section on its two sides.
const sides={"desk-left":["home","map","lair","barracks","market","hero","bag","craft","clan"],"desk-right":["hunt","quests","daily","shop","pack","guide"]};
const wealth={ru:["Кристаллы","Дерево","Опыт"],uk:["Кристали","Дерево","Досвід"],en:["Crystals","Wood","Experience"],ar:["بلورات","خشب","الخبرة"],zh:["水晶","木材","经验"],fr:["Cristaux","Bois","Expérience"]};
// Two windows have no arrow of their own: their only section is always unfolded.
const unfold={craft:"craft",guide:"guide"};
export function showView(doc,view){
 if(!doc.body?.dataset?.view||!views.includes(view))return;
 const changed=doc.body.dataset.view!==view;
 doc.body.dataset.view=view;
 const section=unfold[view]&&doc.querySelector('.game-tools [data-section="'+unfold[view]+'"],.guide-panel [data-section="'+unfold[view]+'"]');
 if(section)section.open=true;
 doc.dispatchEvent(new doc.defaultView.Event("clan-view"));
 if(changed)doc.defaultView.scrollTo(0,0);
}
export function homeBadges({snapshot,state,claimed,steps,now=0,raided=false,clan=false}){
 const lair=snapshot?.lair,back=lair?.army?.raid?.end<=now;
 return {hero:lair?.paths&&lair.paths.used<lair.paths.points?"!":"",clan:clan?"!":"",lair:lair&&(!lair.founded||back||lair.dust?.day===true)?"!":"",daily:snapshot?.daily&&(!claimed||lair?.gifts&&(lair.gifts.next<=now||!lair.gifts.week))?"🎁":"",quests:questReady(snapshot)?"🎁":"",guide:steps.includes(false)?"!":"",map:raided||lair?.army?.march?.end<=now||lair?.army?.strike?.end<=now||lair?.army?.boss?.end<=now||lair?.army?.guard?.end<=now||lair?.map?.boss?.reward?"!":"",fire:snapshot?.wilds?.flame?.tale||snapshot?.wilds?.flame?.wish||snapshot?.wilds?.flame?.food?.pot?.ready<=now?"!":"",hunt:snapshot?.wilds?.run||state?.result?.ongoing?"!":""};
}
export function mountHome({doc,act,readFire}){
 const hud=doc.getElementById("home-hud"),info=doc.getElementById("home-info"),nav=doc.getElementById("home-dock"),corner=doc.getElementById("home-rail"),bar=doc.getElementById("view-bar"),alert=doc.getElementById("home-alert");
 if(!hud||!info||!nav||!corner||!bar||!alert)return null;
 const camp=mountCamp({doc,open:id=>showView(doc,id),act,readFire}),buttons=new Map();let t=titles.ru,lang="ru",missing=[],badges={},world=false,players=false;
 const leads=id=>id==="home"&&world&&(doc.body.dataset.view??"home")==="home"?"map":id;
 const make=(tag,cls,to)=>{const n=doc.createElement(tag);if(cls)n.className=cls;to.append(n);return n;};
 // The sides of a wide window: the same buttons, made with the first wide look.
 const sideRoots=()=>Object.keys(sides).map(id=>doc.getElementById(id)).filter(Boolean);
 const desk=[],place=id=>buildings.includes(id)?"lair":id;
 const go=id=>{showView(doc,place(id));if(place(id)!==id)doc.querySelector(".lair-spot-"+id+'[aria-expanded="false"]')?.click();};
 const room=doc.defaultView?.matchMedia?.(ROOMY);
 function fill(){
  if(desk.length||!room?.matches)return;
  for(const [root,ids] of Object.entries(sides)){
   const to=doc.getElementById(root);if(!to)continue;
   for(const id of ids){
    const b=make("button","",to),icon=make("span","home-icon",b),label=make("span","home-label",b),badge=make("span","home-badge",b);
    b.type="button";b.dataset.open=id;b.onclick=()=>go(id);icon.append(iconNode(doc,id));badge.hidden=true;badge.setAttribute("aria-hidden","true");desk.push({id,b,label,badge});
   }
  }
 }
 // On a phone the top panel folds to one thin line; the choice is kept on this device.
 let folded=!isOpen(doc,"camp-hud",true);
 const flap=make("button","hud-fold",hud);flap.type="button";flap.onclick=()=>{folded=!folded;remember(doc,"camp-hud",!folded);drawFold();};
 function drawFold(){
  const wide=roomy(doc);flap.hidden=wide;hud.classList.toggle("hud-folded",folded&&!wide);
  flap.setAttribute("aria-expanded",String(!folded));flap.setAttribute("aria-label",folded?t.unfold:t.fold);
 }
 const onRoom=()=>{fill();mark();};
 // Built once, so a redraw never replaces a button under a finger.
 for(const [root,ids] of [[nav,dock],[corner,rail]]){
  root.replaceChildren();
  for(const id of ids){
   const b=make("button","",root);b.type="button";b.dataset.open=id;b.onclick=()=>showView(doc,leads(id));
   const icon=make("span","home-icon",b);icon.append(iconNode(doc,id));
   const label=make("span","home-label",b),badge=make("span","home-badge",b);badge.hidden=true;badge.setAttribute("aria-hidden","true");
   buttons.set(id,{b,icon,label,badge,to:id});
  }
 }
 bar.replaceChildren();
 const back=make("button","",bar),title=make("h2","",bar);back.type="button";back.onclick=()=>showView(doc,"home");
 function mark(){
  const view=doc.body.dataset.view??"home";
  drawFold();title.replaceChildren(iconNode(doc,views.includes(view)?view:"home")," "+(t[view]??""));back.textContent="‹ "+t.back;
  for(const [own,v] of buttons){
   const {b,icon,label,badge}=v,id=leads(own);
   if(v.to!==id){v.to=id;icon.replaceChildren(iconNode(doc,id));}
   const value=badges[id]??"";
   label.textContent=t[id];if(value==="🎁")badge.replaceChildren(iconNode(doc,"gift"));else badge.textContent=value;badge.hidden=!value;
   badge.className="home-badge"+(value==="🎁"?" home-gift":"");
   b.setAttribute("aria-label",t[id]+(value==="🎁"?", "+t.gift:value==="!"?", "+t.news:value?": "+value:""));
   // The picture has its own log; the corner only announces a gift.
   if(id==="daily")b.hidden=!value;
   if(id===view)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");
  }
 for(const {id,b,label,badge} of desk){
   const value=badges[id]??"",name=t[id]??(lairWords[lang]??lairWords.ru).names[buildings.indexOf(id)];
   label.textContent=name;b.title=name;if(value==="🎁")badge.replaceChildren(iconNode(doc,"gift"));else badge.textContent=value;badge.hidden=!value;badge.className="home-badge"+(value==="🎁"?" home-gift":"");
   b.setAttribute("aria-label",name+(value==="🎁"?", "+t.gift:value==="!"?", "+t.news:value?": "+value:""));b.hidden=missing.includes(id);
   if(id===view)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");
  }
  if(players)doc.body.dataset.players="";else delete doc.body.dataset.players;
  camp?.mark(badges);
 }
 const onView=()=>{mark();};
 doc.addEventListener("clan-view",onView);
 room?.addEventListener?.("change",onRoom);
 let countdown=null,fullAt=0,mending=null;
 // The health runs on by the clock of the server; a fresh answer corrects it.
 function healthTime(now){
  if(!mending)return;
  const {snapshot,number,bar,clock,name}=mending,{health,left}=healthNow(snapshot,now);
  number.textContent=" "+health+" / "+snapshot.character.maxHealth;bar.value=health;
  clock.hidden=!left;clock.textContent="⏳ "+countdownText(left);clock.title=name+" "+countdownText(left);clock.setAttribute("aria-label",clock.title);
 }
 function energyTime(now){
  healthTime(now);
  if(!countdown)return;
  const seconds=Math.max(0,Math.ceil((fullAt-now)/1000)),time=countdownText(fullAt-now);
  const label=({ru:"До полной энергии",uk:"До повної енергії",en:"Full energy in",ar:"تمتلئ الطاقة بعد",zh:"体力回满还需",fr:"Énergie pleine dans"})[countdown.lang]??"До полной энергии";
  countdown.hidden=!seconds;
  countdown.textContent="⏳ "+time;
  countdown.title=label+" "+time;
  countdown.setAttribute("aria-label",countdown.title);
 }
 let online="",clan=false,pack=false;
 return Object.freeze({
  setOnline(count){online=Number.isSafeInteger(count)&&count>0?String(count):"";badges={...badges,pack:pack?"!":online};mark();},
  setPlayers(on){players=on;mark();},
  setPack(news){pack=news;badges={...badges,pack:news?"!":online};mark();},
  setClan(news){clan=news;badges={...badges,clan:news?"!":""};mark();},
  energyTime,
  render({snapshot,state,language,claimed,steps,now,raided=false,threat=null,message="",onRetry,onRefresh}){
   t=titles[language]??titles.ru;lang=language;
   const c=snapshot?.character,on=!!c;
   for(const root of [hud,nav,bar,...sideRoots()])root.hidden=!on;
   if(on)doc.body.dataset.view??="home";else delete doc.body.dataset.view;
   world=!!snapshot?.lair?.map;
   if(on&&(!world&&doc.body.dataset.view==="map"||!snapshot?.lair?.clans&&doc.body.dataset.view==="clan"))doc.body.dataset.view="home";
   const l=snapshot?.lair;missing=[...(l?.map?[]:["map"]),...(l?.clans?[]:["clan"]),...(l?.founded&&l.army?[]:["barracks"]),...(l?.founded&&l.market?[]:["market"])];fill();
   camp?.show(on,language,snapshot,now,state);
   countdown=null;mending=null;info.replaceChildren();alert.replaceChildren();
   badges={...homeBadges({snapshot,state,claimed,steps,now,raided,clan}),pack:pack?"!":online};
   mark();
   if(on){
    const who=make("button","home-who",info);who.type="button";who.append(iconNode(doc,"hero"));make("span","",who).textContent=c.nickname+" · "+t.level+" "+c.level;who.onclick=()=>showView(doc,"hero");
    for(const [key,value,max] of [["health",c.health,c.maxHealth],["energy",c.energy,c.maxEnergy]]){
     const box=make("div","home-meter home-"+key,info),text=make("span","",box),p=make("progress","",box);
     const number=make("b","",text);text.prepend(iconNode(doc,key));number.textContent=" "+value+" / "+max;p.max=Math.max(1,max);p.value=value;p.setAttribute("aria-label",t[key]);
     if(key==="health"&&healthNow(snapshot,now).left){
      mending={snapshot,number,bar:p,clock:make("small","energy-countdown",box),name:({ru:"До полного здоровья",uk:"До повного здоров’я",en:"Full health in",ar:"تكتمل الصحة بعد",zh:"生命回满还需",fr:"Santé pleine dans"})[language]??"До полного здоровья"};
      healthTime(now??c.serverTime);
     }
     if(key==="energy"&&c.fullEnergyInMs>0){
      countdown=make("small","energy-countdown",box);
      countdown.lang=language;fullAt=c.serverTime+c.fullEnergyInMs;
      energyTime(now??c.serverTime);
     }
    }
    const wide=roomy(doc),sum=n=>wide?n>=1e6?new Intl.NumberFormat(language,{notation:"compact",maximumFractionDigits:2}).format(n):n.toLocaleString(language):n,exact=(cls,id,n,name,more="")=>{const box=make("span",cls,info);box.append(iconNode(doc,id)," "+sum(n)+more);if(wide){box.title=name+": "+n.toLocaleString(language)+more;box.setAttribute("aria-label",box.title);}return box;};
    exact("home-gold","gold",snapshot.wallet.gold,t.gold);
    if(wide){
     const [gem,wood,xp]=wealth[language]??wealth.ru,l=snapshot.lair;
     exact("home-more","crystal",snapshot.wallet.crystals,gem);
     if(l?.founded&&Number.isSafeInteger(l.wood))exact("home-more","wood",l.wood,wood," / "+l.cap.toLocaleString(language));
     if(c.xpToNext){const p=make("progress","home-xp",info.querySelector(".home-who"));p.max=c.xpIntoLevel+c.xpToNext;p.value=c.xpIntoLevel;p.title=xp+": "+c.xpIntoLevel.toLocaleString(language)+" / "+p.max.toLocaleString(language);p.setAttribute("aria-label",p.title);}
    }
   }
   // The hunt window shows this itself; elsewhere a stuck action must be visible too.
   const stuck=on&&(state.reconnecting||!state.busy&&(state.pending||state.refreshRequired||state.error));
   const warn=on&&threat&&!(stuck&&message);
   alert.classList.toggle("home-threat",!!warn);alert.hidden=!warn&&(!stuck||!message);
   if(alert.hidden)return;
   if(warn){
    const text=make("p","",alert);text.textContent=threat;text.setAttribute("role","status");
    if(world&&doc.body.dataset.view!=="map"){const b=make("button","",alert);b.type="button";b.textContent=t.map;b.onclick=()=>showView(doc,"map");}
    return;
   }
   const text=make("p","",alert);text.textContent=message;text.setAttribute("role","status");
   if(state.reconnecting||state.error==="authentication_required")return;
   const retry=state.pending&&!state.refreshRequired,b=make("button","",alert);
   b.type="button";b.textContent=retry?t.retry:t.refresh;b.disabled=!!state.wait;
   b.onclick=()=>{if(b.disabled)return;b.disabled=true;(retry?onRetry:onRefresh)();};
  },
  close(){doc.removeEventListener("clan-view",onView);delete doc.body.dataset.view;delete doc.body.dataset.players;camp?.close();room?.removeEventListener?.("change",onRoom);for(const root of [hud,nav,bar,alert,...sideRoots()]){root.hidden=true;}info.replaceChildren();}
 });
}
