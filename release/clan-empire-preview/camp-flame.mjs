import {BLESS,DISHES,KITCHEN,PICKS,wishes} from "./flame.mjs";
import {flameText} from "./flame-text.mjs";
import {materialName} from "./materials.mjs";
import {PAGES,memoryWords,mountMemories} from "./camp-memories.mjs";
// The pages of the camp fire: a tale, a wish and the moon flame. They are drawn
// into the card of camp-hearth.mjs; the server alone decides what is given.
const gain=(gift,language)=>{const t=flameText(language).ui;return Object.entries(gift).map(([id,n])=>(id==="gold"?t.gold:id==="xp"?t.xp:materialName(id,language))+" +"+n).join(" · ");};
const about=(id,t)=>t[id+"About"].replace("{p}",BLESS.percent);
function span(ms,t){const all=Math.max(1,Math.ceil(ms/60000)),h=Math.floor(all/60),m=all%60;return [h?h+" "+t.h:"",m?m+" "+t.m:""].filter(Boolean).join(" ");}
const left=(ms,t)=>t.left+" "+span(ms,t);
const alive=(view,now)=>view?.bless&&now<view.bless.until?view.bless:null;
export function flameLeft(view,now,language){
 const t=flameText(language).ui,bless=alive(view,now);
 return bless?"🔥 "+t.moon+": "+about(bless.id,t)+", "+left(bless.until-now,t):"";
}
export function flameGiftLine(add,language){const t=flameText(language).ui;return "🔥 "+t.moon+" "+t.brought+": "+gain(add,language);}
export function mountFlame({act,flash,redraw,readFire=null,go}){
 const past=readFire?mountMemories({read:readFire,open:go,redraw}):null,quiet=()=>!!past&&have.fire===true&&PAGES.includes(page);
 let view=null,state={},language="ru",base=0,read=0,have={},tick=0,page=null,chosen=null,sent=null,told=null;
 const now=()=>base+Date.now()-read,busy=()=>!!(state.busy||state.pending||state.refreshRequired);
 function turn(to,pick=null){page=to;chosen=pick;told=null;if(quiet())past.enter();redraw();}
 // An offer that was used elsewhere leads back to the list.
 const open=()=>quiet()||(page==="tale"?view?.tale:page==="wish"?view?.wish:page==="moon"?view?.moon:page==="food"?view?.food:null);
 const cooking=()=>{const pot=view?.food?.pot;return pot&&pot.ready>now()?pot:null;};
 // The pot is looked at again in the very second the dish is done.
 function watch(){clearTimeout(tick);const pot=cooking();if(pot){tick=setTimeout(()=>{redraw();watch();},Math.min(60000,pot.ready-now()+100));tick.unref?.();}}
 function send(arg){if(busy())return;sent={before:state.result,view};act("wild:flame:"+arg);redraw();}
 return Object.freeze({
  reset(){page=null;chosen=null;told=null;sent=null;},
  show(next,at,value,lang,own={}){
   have=own;
   view=next??null;state=value??{};language=lang;base=at;read=Date.now();
   if(sent&&state.result?.flame&&state.result!==sent.before){told=state.result;sent=null;if(told.gift||told.bless)flash();}
   // The new data come a moment before the answer: wait for the ending.
   if(page&&!told&&!open()&&!state.busy){page=null;chosen=null;}
   watch();
  },
  // What the card shows now; null = leave it as it is until the answer comes.
  key:()=>page&&!told&&(!open()||sent&&state.busy&&view!==sent.view)?null:JSON.stringify([page,chosen,busy(),!!state.reconnecting,!!told,view,page&&page!=="food"?0:[flameLeft(view,now(),language),cooking()?Math.ceil((cooking().ready-now())/60000):0,have],quiet()&&past.key()]),
  inside:()=>!!page,
  list(add){
   if(!view)return;
   const t=flameText(language).ui,bless=alive(view,now());
   for(const [id,on,news] of [["tale",view.tale,t.taleNew],["wish",view.wish,t.wishNew],["moon",view.moon,t.moonNew],...(view.food?[["food",true,view.food.pot?cooking()?t.foodCook+": "+t.dishes[view.food.pot.id]+", "+left(view.food.pot.ready-now(),t):t.foodReady:view.food.left?view.food.full?t.foodStock:t.foodNew:Object.keys(view.food.stock).length?t.foodStock:t.tomorrow]]:[])]){
    const b=add("button","","guest-pick");b.type="button";b.disabled=!on||busy();
    add("span",t[id],"",b);
    add("small",on?news:id==="moon"&&bless?about(bless.id,t)+", "+left(bless.until-now(),t):t.tomorrow,"",b);
    b.onclick=()=>turn(id);
   }
   if(past&&have.fire===true){
    const w=memoryWords(language);
    for(const id of PAGES){const b=add("button","","guest-pick");b.type="button";add("span",w[id],"",b);add("small",w[id+"Note"],"",b);b.onclick=()=>turn(id);}
   }
   if(state.reconnecting)add("p",t.reconnect,"world-facts").setAttribute("role","status");
  },
  draw(add){
   if(!told&&quiet()){past.draw(page,add,language,()=>turn(null));return;}
   const {ui:t,stories}=flameText(language);
   let end=null;const last=()=>end;
   const back=to=>{const b=add("button",t.back);b.type="button";b.disabled=busy();b.onclick=()=>turn(to);};
   const pick=(label,note,onclick)=>{const b=add("button","","guest-pick");b.type="button";b.disabled=busy();add("span",label,"",b);if(note)add("small",note,"",b);b.onclick=onclick;end=b;};
   const price=d=>[materialName("meat",language)+" "+d.meat,...(d.gold?[t.gold+" "+d.gold]:[]),span(d.ms,t),"+"+d.energy+" "+t.energy].join(" · ");
   if(told?.dish){
    add("h2",t.dishes[told.dish]);add("p",t[told.flame+"Done"]).setAttribute("role","status");
    if(told.flame==="cook"){const pot=cooking();add("p",pot?t.foodCook+": "+left(pot.ready-now(),t):t.foodReady,"guest-gift");}
    if(told.flame==="eat")add("p","+"+told.energy+" "+t.energy,"guest-gift");
    back("food");return;
   }
   if(told){
    const story=told.tale&&stories[told.tale-1];
    add("h2",story?story.title:t[told.flame]);
    add("p",story?story.picks[PICKS.indexOf(told.pick)][1]:t[told.flame+"Done"]).setAttribute("role","status");
    add("p",told.gift?t.got+": "+gain(told.gift,language):about(told.bless.id,t)+", "+left(told.bless.until-now(),t),"guest-gift");
    if(story)add("p",t.again,"world-facts");
    back(null);return;
   }
   if(page==="food"){
    const {left:rest,pot,stock,full}=view.food,dish=chosen&&DISHES[chosen],short=d=>(have.meat??0)<d.meat||(have.gold??0)<d.gold;
    const main=(label,onclick)=>{const b=add("button",label,"clan-main");b.type="button";b.disabled=busy();b.onclick=onclick;};
    if(dish&&!pot){
     add("h2",t.dishes[chosen]);add("p",price(dish),"guest-gift");add("p",t.cookSure);main(t.cookYes,()=>send("c"+chosen));
    }else{
     chosen=null;add("h2",t.food);
     if(pot&&!cooking()){add("p",t.dishes[pot.id]+". "+t.foodReady+".");main(t.take,()=>send("take"));}
     else if(pot)add("p",t.foodCook+": "+t.dishes[pot.id]+", "+left(pot.ready-now(),t),"guest-gift");
     else if(!rest)add("p",t.foodDone);
     else if(full)add("p",t.foodFull);
     else{
      add("p",t.foodAsk.replace("{n}",KITCHEN.day)+" "+rest+".");
      for(const [id,d] of Object.entries(DISHES)){pick(t.dishes[id],price(d)+(short(d)?" · "+t.lack:""),()=>turn("food",id));if(short(d))last().disabled=true;}
     }
     const ready=Object.keys(DISHES).filter(id=>stock[id]),room=have.room??0;
     if(ready.length)add("h3",t.foodStock);
     for(const id of ready){pick(t.eat+": "+t.dishes[id]+" × "+stock[id],room>0?"+"+Math.min(room,DISHES[id].energy)+" "+t.energy:t.sated,()=>send("e"+id));if(!(room>0))last().disabled=true;}
    }
   }else if(page==="tale"){
    const story=stories[view.tale-1];
    add("h2",story.title);add("p",story.start);
    story.picks.forEach(([label],i)=>pick(label,"",()=>send("t"+view.tale+PICKS[i])));
   }else{
    // The third wish is the material the server named, not the clock of the phone.
    const wish=page==="wish",list=wish?wishes(view.next-1):null,label=id=>wish?gain(list[id],language):about(id,t);
    add("h2",t[page]);
    if(chosen){
     add("p",label(chosen),"guest-gift");add("p",t[page+"Sure"]);
     const yes=add("button",t[page+"Yes"],"clan-main");yes.type="button";yes.disabled=busy();yes.onclick=()=>send((wish?"w":"m")+chosen);
    }else{
     add("p",t[page+"Ask"].replace("{h}",BLESS.ms/3600000));
     for(const id of wish?Object.keys(list):BLESS.ids)pick(label(id),"",()=>turn(page,id));
    }
   }
   if(state.reconnecting)add("p",t.reconnect,"world-facts").setAttribute("role","status");
   back(chosen?page:null);
  }
 });
}
