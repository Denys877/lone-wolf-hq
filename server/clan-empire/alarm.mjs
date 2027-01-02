import {applyStrikes,strikeRows} from "./lair/strikes.mjs";
import {cleanLair} from "./lair/rules.mjs";
import {fortWorld,heraldsOf,newsOf,settleForts} from "./lair/forts.mjs";
import {STRIKE,wolfName} from "../../release/clan-empire-preview/map-world.mjs";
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
const palace={
 ru:{come:(c,n,t)=>`⚔️ ${c} идёт на дворец твоего клана! Ведёт ${n}, отряд придёт через ${t}. Отправь подкрепление!`,took:n=>`🏆 Победа! ${n} взял дворец. Теперь он принадлежит твоему клану!`,gone:(n,c)=>`🔥 Дворец потерян. ${n}, клан ${c}, выбил защитников.`,held:(n,c,i)=>`🛡 Дворец устоял! ${n}, клан ${c}, отбит. Отрядов внутри: ${i}.`,failed:n=>`💢 Штурм дворца отбит. ${n} отступил.`,see:"Отчёт о бое: карта → дворец → «Последние бои»."},
 uk:{come:(c,n,t)=>`⚔️ ${c} іде на палац твого клану! Веде ${n}, загін прийде через ${t}. Відправ підкріплення!`,took:n=>`🏆 Перемога! ${n} узяв палац. Тепер він належить твоєму клану!`,gone:(n,c)=>`🔥 Палац втрачено. ${n}, клан ${c}, вибив захисників.`,held:(n,c,i)=>`🛡 Палац вистояв! ${n}, клан ${c}, відбито. Загонів усередині: ${i}.`,failed:n=>`💢 Штурм палацу відбито. ${n} відступив.`,see:"Звіт про бій: мапа → палац → «Останні бої»."},
 en:{come:(c,n,t)=>`⚔️ ${c} is marching on the palace of your clan! ${n} leads, the squad arrives in ${t}. Send reinforcements!`,took:n=>`🏆 Victory! ${n} has taken the palace. It belongs to your clan now!`,gone:(n,c)=>`🔥 The palace is lost. ${n} of ${c} drove the defenders out.`,held:(n,c,i)=>`🛡 The palace stands! ${n} of ${c} was beaten off. Squads inside: ${i}.`,failed:n=>`💢 The assault on the palace was beaten off. ${n} fell back.`,see:"Battle report: map → palace → “Recent battles”."},
 fr:{come:(c,n,t)=>`⚔️ ${c} marche sur le palais de ton clan ! ${n} mène la troupe, arrivée dans ${t}. Envoie du renfort !`,took:n=>`🏆 Victoire ! ${n} a pris le palais. Il appartient maintenant à ton clan !`,gone:(n,c)=>`🔥 Le palais est perdu. ${n}, clan ${c}, a chassé les défenseurs.`,held:(n,c,i)=>`🛡 Le palais tient bon ! ${n}, clan ${c}, est repoussé. Troupes à l’intérieur : ${i}.`,failed:n=>`💢 L’assaut du palais est repoussé. ${n} se replie.`,see:"Rapport : carte → palais → « Derniers combats »."},
 zh:{come:(c,n,t)=>`⚔️ ${c}正在向你氏族的宫殿进军！${n}带队，小队将在${t}后到达。快派援军！`,took:n=>`🏆 胜利！${n}夺取了宫殿，它现在属于你的氏族！`,gone:(n,c)=>`🔥 宫殿失守。${c}氏族的${n}赶走了守军。`,held:(n,c,i)=>`🛡 宫殿守住了！${c}氏族的${n}被击退。里面的小队：${i}。`,failed:n=>`💢 对宫殿的进攻被击退。${n}撤退了。`,see:"战报：地图 → 宫殿 → “最近的战斗”。"},
 ar:{come:(c,n,t)=>`⚔️ ${c} تزحف نحو قصر عشيرتك! يقودها ${n}، وتصل الفرقة بعد ${t}. أرسل المدد!`,took:n=>`🏆 نصر! استولى ${n} على القصر، وهو الآن لعشيرتك!`,gone:(n,c)=>`🔥 ضاع القصر. طرد ${n} من عشيرة ${c} المدافعين.`,held:(n,c,i)=>`🛡 صمد القصر! صُدّ ${n} من عشيرة ${c}. الفرق في الداخل: ${i}.`,failed:n=>`💢 صُدّ الهجوم على القصر. تراجع ${n}.`,see:"تقرير المعركة: الخريطة ← القصر ← «آخر المعارك»."}
};
const lasts=(ms,t)=>{const all=Math.max(1,Math.ceil(ms/MINUTE)),h=Math.floor(all/60),m=all%60;return [h?h+" "+t.h:"",m?m+" "+t.m:""].filter(Boolean).join(" ");};
export const comingText=(language,name,ms)=>{const t=words[language]??words.ru;return t.come(wolfName(name),lasts(ms,t));};
export const resultText=(language,name,won)=>(words[language]??words.ru)[won?"lost":"held"](wolfName(name));
const hall=language=>palace[language]??palace.ru;
export const siegeText=(language,clan,name,ms)=>hall(language).come(clan,wolfName(name),lasts(ms,words[language]??words.ru));
// e: a battle of the palace as the server keeps it; clan: whose wolf reads this.
export function hallText(language,e,clan){
 const t=hall(language),mine=clan===e.c,name=wolfName(e.name)+(e.with?.length?" +"+e.with.length:"");
 return (mine?e.won?t.took(name):t.failed(name):e.won?t.gone(name,e.clan):t.held(name,e.clan,e.left))+"\n📜 "+t.see;
}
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
// claim(proof): the battles of the palace nobody has told of, marked as told in the same moment: {news,world} or null.
export function createAlarm({post,look,claim=null,pause=ms=>new Promise(r=>setTimeout(r,ms)),clock=Date.now,after=(f,ms)=>setTimeout(f,ms).unref?.()}){
 const told=new Map();
 const once=id=>{const now=clock();if(told.has(id))return false;for(const [k,at] of told)if(at<now-2*LATE)told.delete(k);told.set(id,now);return true;};
 const send=(...a)=>void Promise.resolve(post(...a)).catch(()=>console.error("BELL_FAILED"));
 let telling=false;
 async function tell({rows,forts},clan,text){
  const chats=new Map(rows.map(r=>[r.key,r.subject]));
  for(const {k,l} of heraldsOf(forts,clan)){const to=chats.get(k);if(typeof to==="string"&&/^[1-9][0-9]{0,15}$/.test(to)){send(to,l,text(l));await pause(50);}}
 }
 return {
  // To everybody of the clan that holds the palace, one after another: Telegram takes about thirty a second.
  // One clan is announced once in a while, however many squads it sends.
  siege({palace:clan,foe,name,there,now},rows,proof,subject){
   if(once("siege:"+clan+":"+foe+":"+Math.floor(there/(5*MINUTE))))void tell(rows,clan,l=>siegeText(l,foe,name,there-now));
   const ms=there+3000-now;
   if(ms<2**31)after(()=>void Promise.resolve().then(()=>look(proof,subject)).catch(()=>console.error("BELL_LATE")),ms);
  },
  // Every fresh reading of the map looks whether the palace has seen a battle; the row of the palace remembers
  // what has been told, so a restart of the server repeats nothing.
  hall(world,proof){
   if(!claim||!proof||telling||!world?.forts?.forts)return;
   try{if(!newsOf(settleForts(fortWorld(world.forts),world.now).world,world.now,LATE))return;}catch{console.error("BELL_HALL_INVALID");return;}
   telling=true;
   return Promise.resolve().then(()=>claim(proof,LATE)).then(async got=>{
    const e=got?.news[0];if(!e)return;
    for(const clan of new Set([e.c,...got.news.map(x=>x.o)].filter(Boolean))){const own=got.news.find(x=>x.c===clan||x.o===clan);await tell({rows:world.players,forts:got.world},clan,l=>hallText(l,own,clan));}
   }).catch(()=>console.error("BELL_HALL_FAILED")).finally(()=>{telling=false;});
  },
  // A raid on a lair, right after the order of the attacker has been saved.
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
