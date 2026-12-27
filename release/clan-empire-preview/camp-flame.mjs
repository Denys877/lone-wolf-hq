import {BLESS,PICKS,wishes} from "./flame.mjs";
import {flameText} from "./flame-text.mjs";
import {materialName} from "./materials.mjs";
// The pages of the camp fire: a tale, a wish and the moon flame. They are drawn
// into the card of camp-hearth.mjs; the server alone decides what is given.
const gain=(gift,language)=>{const t=flameText(language).ui;return Object.entries(gift).map(([id,n])=>(id==="gold"?t.gold:id==="xp"?t.xp:materialName(id,language))+" +"+n).join(" · ");};
const about=(id,t)=>t[id+"About"].replace("{p}",BLESS.percent);
function left(ms,t){const all=Math.max(1,Math.ceil(ms/60000)),h=Math.floor(all/60),m=all%60;return t.left+" "+[h?h+" "+t.h:"",m?m+" "+t.m:""].filter(Boolean).join(" ");}
const alive=(view,now)=>view?.bless&&now<view.bless.until?view.bless:null;
export function flameLeft(view,now,language){
 const t=flameText(language).ui,bless=alive(view,now);
 return bless?"🔥 "+t.moon+": "+about(bless.id,t)+", "+left(bless.until-now,t):"";
}
export function flameGiftLine(add,language){const t=flameText(language).ui;return "🔥 "+t.moon+" "+t.brought+": "+gain(add,language);}
export function mountFlame({act,flash,redraw}){
 let view=null,state={},language="ru",base=0,read=0,page=null,chosen=null,sent=null,told=null;
 const now=()=>base+Date.now()-read,busy=()=>!!(state.busy||state.pending||state.refreshRequired);
 function turn(to,pick=null){page=to;chosen=pick;told=null;redraw();}
 // An offer that was used elsewhere leads back to the list.
 const open=()=>page==="tale"?view?.tale:page==="wish"?view?.wish:page==="moon"?view?.moon:null;
 function send(arg){if(busy())return;sent={before:state.result};act("wild:flame:"+arg);redraw();}
 return Object.freeze({
  reset(){page=null;chosen=null;told=null;sent=null;},
  show(next,at,value,lang){
   view=next??null;state=value??{};language=lang;base=at;read=Date.now();
   if(sent&&state.result?.flame&&state.result!==sent.before){told=state.result;sent=null;flash();}
   // The new data come a moment before the answer: wait for the ending.
   if(page&&!told&&!open()&&!state.busy){page=null;chosen=null;}
  },
  // What the card shows now; null = leave it as it is until the answer comes.
  key:()=>page&&!told&&!open()?null:JSON.stringify([page,chosen,busy(),!!state.reconnecting,!!told,view,page?0:flameLeft(view,now(),language)]),
  inside:()=>!!page,
  list(add){
   if(!view)return;
   const t=flameText(language).ui,bless=alive(view,now());
   for(const [id,on,news] of [["tale",view.tale,t.taleNew],["wish",view.wish,t.wishNew],["moon",view.moon,t.moonNew]]){
    const b=add("button","","guest-pick");b.type="button";b.disabled=!on||busy();
    add("span",t[id],"",b);
    add("small",on?news:id==="moon"&&bless?about(bless.id,t)+", "+left(bless.until-now(),t):t.tomorrow,"",b);
    b.onclick=()=>turn(id);
   }
   if(state.reconnecting)add("p",t.reconnect,"world-facts").setAttribute("role","status");
  },
  draw(add){
   const {ui:t,stories}=flameText(language);
   const back=to=>{const b=add("button",t.back);b.type="button";b.disabled=busy();b.onclick=()=>turn(to);};
   const pick=(label,note,onclick)=>{const b=add("button","","guest-pick");b.type="button";b.disabled=busy();add("span",label,"",b);if(note)add("small",note,"",b);b.onclick=onclick;};
   if(told){
    const story=told.tale&&stories[told.tale-1];
    add("h2",story?story.title:t[told.flame]);
    add("p",story?story.picks[PICKS.indexOf(told.pick)][1]:t[told.flame+"Done"]).setAttribute("role","status");
    add("p",told.gift?t.got+": "+gain(told.gift,language):about(told.bless.id,t)+", "+left(told.bless.until-now(),t),"guest-gift");
    if(story)add("p",t.again,"world-facts");
    back(null);return;
   }
   if(page==="tale"){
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
