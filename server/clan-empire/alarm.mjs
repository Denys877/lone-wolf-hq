import {applyStrikes,strikeRows} from "./lair/strikes.mjs";
import {cleanLair} from "./lair/rules.mjs";
import {STRIKE} from "../../release/clan-empire-preview/map-world.mjs";
// Messages of the bot about raids, only for players who asked for them (see "bell:" in lair/service.mjs).
// A message never delays or undoes an order, and nothing about a player is written to the journal.
const MINUTE=60000,LATE=30*MINUTE;
const words={
 ru:{h:"ч",m:"мин",open:"🐺 Открыть игру",come:(n,t)=>`⚔️ ${n} идёт в набег на твоё логово! Отряд придёт через ${t}.`,lost:n=>`🔥 ${n} ограбил твоё логово. Что унесли, видно в игре на карте.`,held:n=>`🛡 Твоё логово отбило набег! ${n} ушёл без добычи.`},
 uk:{h:"год",m:"хв",open:"🐺 Відкрити гру",come:(n,t)=>`⚔️ ${n} іде в набіг на твоє лігво! Загін прийде через ${t}.`,lost:n=>`🔥 ${n} пограбував твоє лігво. Що забрали, видно в грі на мапі.`,held:n=>`🛡 Твоє лігво відбило набіг! ${n} пішов без здобичі.`},
 en:{h:"h",m:"min",open:"🐺 Open the game",come:(n,t)=>`⚔️ ${n} is raiding your lair! The squad arrives in ${t}.`,lost:n=>`🔥 ${n} has robbed your lair. See what was taken on the map in the game.`,held:n=>`🛡 Your lair has beaten off the raid! ${n} left with nothing.`},
 fr:{h:"h",m:"min",open:"🐺 Ouvrir le jeu",come:(n,t)=>`⚔️ ${n} attaque ton repaire ! La troupe arrive dans ${t}.`,lost:n=>`🔥 ${n} a pillé ton repaire. Le butin emporté se voit sur la carte du jeu.`,held:n=>`🛡 Ton repaire a repoussé le raid ! ${n} repart sans rien.`},
 zh:{h:"小时",m:"分钟",open:"🐺 打开游戏",come:(n,t)=>`⚔️ ${n} 正在突袭你的巢穴！小队将在${t}后到达。`,lost:n=>`🔥 ${n} 洗劫了你的巢穴。被抢走的东西可在游戏地图里查看。`,held:n=>`🛡 你的巢穴击退了突袭！${n} 空手而归。`},
 ar:{h:"س",m:"د",open:"🐺 افتح اللعبة",come:(n,t)=>`⚔️ ${n} يغير على عرينك! تصل الفرقة بعد ${t}.`,lost:n=>`🔥 ${n} نهب عرينك. ترى ما أُخذ على الخريطة في اللعبة.`,held:n=>`🛡 صدّ عرينك الغارة! عاد ${n} بلا غنيمة.`}
};
const lasts=(ms,t)=>{const all=Math.max(1,Math.ceil(ms/MINUTE)),h=Math.floor(all/60),m=all%60;return [h?h+" "+t.h:"",m?m+" "+t.m:""].filter(Boolean).join(" ");};
export const comingText=(language,name,ms)=>{const t=words[language]??words.ru;return t.come(name,lasts(ms,t));};
export const resultText=(language,name,won)=>(words[language]??words.ru)[won?"lost":"held"](name);
// One message to the private chat of the player. A refusal (the bot is stopped) is final;
// silence, 429 and 5xx are asked again.
export function createPost({botToken,url,fetchImpl=fetch,wait=ms=>new Promise(r=>setTimeout(r,ms)),pauses=[1000,4000]}){
 return async function post(to,language,text){
  const body=JSON.stringify({chat_id:Number(to),text,link_preview_options:{is_disabled:true},reply_markup:{inline_keyboard:[[{text:(words[language]??words.ru).open,web_app:{url}}]]}});
  for(let n=0;;n++){
   let status=0;
   try{const r=await fetchImpl("https://api.telegram.org/bot"+botToken+"/sendMessage",{method:"POST",headers:{"content-type":"application/json"},body,redirect:"error",signal:AbortSignal.timeout(10000)});status=r.status;await r.body?.cancel?.();}catch{}
   if(status===200)return true;
   if(status&&status!==429&&status<500||n>=pauses.length){console.error("BELL_NOT_SENT "+status);return false;}
   await wait(pauses[n]);
  }
 };
}
// post(subject,language,text); look(proof,subject) reads the map anew.
export function createAlarm({post,look,clock=Date.now,after=(f,ms)=>setTimeout(f,ms).unref?.()}){
 const told=new Map();
 const once=id=>{const now=clock();if(told.has(id))return false;for(const [k,at] of told)if(at<now-2*LATE)told.delete(k);told.set(id,now);return true;};
 const send=(...a)=>void Promise.resolve(post(...a)).catch(()=>console.error("BELL_FAILED"));
 return {
  // Right after the order of the attacker has been saved.
  coming({key,to,language,there,now},name,proof,subject){
   send(to,language,comingText(language,name,there-now));
   // The battle is over a minute after the arrival; a reading of the map then brings the result.
   const ms=there+STRIKE.fight+3000-now;
   if(ms<2**31)after(()=>void Promise.resolve().then(()=>look(proof,subject)).catch(()=>console.error("BELL_LATE")),ms);
  },
  // Every fresh reading of the map also tells about battles nobody has told of: the free
  // server sleeps while nobody plays, and the first one to come wakes it up.
  seen(world){
   for(const p of Array.isArray(world?.players)?world.players:[]){
    if(!p?.raid)continue;
    try{
     const s=cleanLair(p.raid.state),bell=s?.bell;if(!bell)continue;
     const rows=strikeRows(p.raid.strikes),done=rows.filter(r=>r.strike.there+STRIKE.fight<=world.now&&r.strike.there+STRIKE.fight>world.now-LATE&&r.strike.there>(s.map?.struck??0));
     if(!done.length)continue;
     const log=applyStrikes(s,rows,world.now)?.map?.log??[];
     for(const {name,strike:k} of done){const e=log.find(e=>e.in&&e.at===k.there);if(e&&once(p.key+":"+k.there))send(bell.to,bell.l,resultText(bell.l,name,e.won));}
    }catch{console.error("BELL_RAID_INVALID");}
   }
  }
 };
}
