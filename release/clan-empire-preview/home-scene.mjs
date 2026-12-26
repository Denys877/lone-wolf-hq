// The home screen: the lair scene with buttons around it. Every section the
// game already had opens as a window of its own; nothing here talks to the server.
const titles={
 ru:{home:"Логово",hero:"Волк",hunt:"Охота",craft:"Крафт",shop:"Магазин",daily:"Награда",guide:"Помощь",pack:"Стая",settings:"Настройки",back:"Назад",gift:"есть подарок",news:"есть новое",level:"Ур.",health:"Здоровье",energy:"Энергия",gold:"Золото",menu:"Разделы игры",retry:"Повторить",refresh:"Обновить"},
 uk:{home:"Лігво",hero:"Вовк",hunt:"Полювання",craft:"Крафт",shop:"Магазин",daily:"Нагорода",guide:"Допомога",pack:"Зграя",settings:"Опції",back:"Назад",gift:"є подарунок",news:"є нове",level:"Рів.",health:"Здоров’я",energy:"Енергія",gold:"Золото",menu:"Розділи гри",retry:"Повторити",refresh:"Оновити"},
 en:{home:"Lair",hero:"Wolf",hunt:"Hunt",craft:"Craft",shop:"Shop",daily:"Reward",guide:"Help",pack:"Pack",settings:"Settings",back:"Back",gift:"a gift is waiting",news:"something new",level:"Lv.",health:"Health",energy:"Energy",gold:"Gold",menu:"Game sections",retry:"Retry",refresh:"Refresh"}
};
const icons={home:"🏕️",hero:"🐺",hunt:"⚔️",craft:"🔨",shop:"🛒",daily:"📅",guide:"❓",pack:"👥",settings:"⚙️"};
const dock=["home","hero","hunt","craft","shop"],rail=["daily","guide","pack","settings"];
// A window with one main section shows it unfolded right away.
const unfold={hero:"backpack",craft:"craft",shop:"shop",guide:"guide"};
export function showView(doc,view){
 if(!doc.body?.dataset?.view||!Object.hasOwn(icons,view))return;
 const changed=doc.body.dataset.view!==view;
 doc.body.dataset.view=view;
 const section=unfold[view]&&doc.querySelector('.game-tools [data-section="'+unfold[view]+'"],.guide-panel [data-section="'+unfold[view]+'"]');
 if(section)section.open=true;
 doc.dispatchEvent(new doc.defaultView.Event("clan-view"));
 if(changed)doc.defaultView.scrollTo(0,0);
}
export function homeBadges({snapshot,state,claimed,steps}){
 return {daily:snapshot?.daily&&!claimed?"🎁":"",guide:steps.includes(false)?"!":"",hunt:snapshot?.wilds?.run||state?.result?.ongoing?"!":""};
}
export function mountHome({doc}){
 const hud=doc.getElementById("home-hud"),nav=doc.getElementById("home-dock"),corner=doc.getElementById("home-rail"),bar=doc.getElementById("view-bar"),alert=doc.getElementById("home-alert");
 if(!hud||!nav||!corner||!bar||!alert)return null;
 const buttons=new Map();let t=titles.ru,badges={};
 const make=(tag,cls,to)=>{const n=doc.createElement(tag);if(cls)n.className=cls;to.append(n);return n;};
 // Built once, so a redraw never replaces a button under a finger.
 for(const [root,ids] of [[nav,dock],[corner,rail]]){
  root.replaceChildren();
  for(const id of ids){
   const b=make("button","",root);b.type="button";b.dataset.open=id;b.onclick=()=>showView(doc,id);
   const icon=make("span","home-icon",b);icon.textContent=icons[id];icon.setAttribute("aria-hidden","true");
   const label=make("span","home-label",b),badge=make("span","home-badge",b);badge.hidden=true;badge.setAttribute("aria-hidden","true");
   buttons.set(id,{b,label,badge});
  }
 }
 bar.replaceChildren();
 const back=make("button","",bar),title=make("h2","",bar);back.type="button";back.onclick=()=>showView(doc,"home");
 function mark(){
  const view=doc.body.dataset.view??"home";
  title.textContent=(icons[view]??"")+" "+(t[view]??"");back.textContent="‹ "+t.back;
  for(const [id,{b,label,badge}] of buttons){
   const value=badges[id]??"";
   label.textContent=t[id];badge.textContent=value;badge.hidden=!value;
   badge.className="home-badge"+(value==="🎁"?" home-gift":"");
   b.setAttribute("aria-label",t[id]+(value==="🎁"?", "+t.gift:value==="!"?", "+t.news:value?": "+value:""));
   if(id===view)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");
  }
 }
 doc.addEventListener("clan-view",mark);
 let online="";
 return Object.freeze({
  setOnline(count){online=Number.isSafeInteger(count)&&count>0?String(count):"";badges={...badges,pack:online};mark();},
  render({snapshot,state,language,claimed,steps,message="",onRetry,onRefresh}){
   t=titles[language]??titles.ru;
   const c=snapshot?.character,on=!!c;
   for(const root of [hud,nav,corner,bar])root.hidden=!on;
   if(on)doc.body.dataset.view??="home";else delete doc.body.dataset.view;
   hud.replaceChildren();alert.replaceChildren();
   badges={...homeBadges({snapshot,state,claimed,steps}),pack:online};
   mark();
   if(on){
    const who=make("button","home-who",hud);who.type="button";who.textContent="🐺 "+c.nickname+" · "+t.level+" "+c.level;who.onclick=()=>showView(doc,"hero");
    make("span","home-gold",hud).textContent="💰 "+snapshot.wallet.gold;
    for(const [key,icon,value,max] of [["health","❤️",c.health,c.maxHealth],["energy","⚡",c.energy,c.maxEnergy]]){
     const box=make("div","home-meter home-"+key,hud),text=make("span","",box),p=make("progress","",box);
     text.textContent=icon+" "+value+" / "+max;p.max=Math.max(1,max);p.value=value;p.setAttribute("aria-label",t[key]);
    }
   }
   // The hunt window shows this itself; elsewhere a stuck action must be visible too.
   const stuck=on&&!state.busy&&(state.pending||state.refreshRequired||state.error);
   alert.hidden=!stuck||!message;
   if(alert.hidden)return;
   const text=make("p","",alert);text.textContent=message;text.setAttribute("role","status");
   if(state.error==="authentication_required")return;
   const retry=state.pending&&!state.refreshRequired,b=make("button","",alert);
   b.type="button";b.textContent=retry?t.retry:t.refresh;b.disabled=!!state.wait;
   b.onclick=()=>{if(b.disabled)return;b.disabled=true;(retry?onRetry:onRefresh)();};
  },
  close(){doc.removeEventListener("clan-view",mark);delete doc.body.dataset.view;for(const root of [hud,nav,corner,bar,alert]){root.hidden=true;}hud.replaceChildren();}
 });
}
