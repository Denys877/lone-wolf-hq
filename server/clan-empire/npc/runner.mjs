import {createHash,randomBytes,randomInt,randomUUID} from "node:crypto";
import {at} from "../../../release/clan-empire-preview/map-world.mjs";
import {chores,huntMove,pauseFor,phaseOf,think} from "./brain.mjs";
import {defeats,learn} from "./memory.mjs";
import {WHY,createAttackGuard} from "./guard.mjs";
// One decision of one wolf. It plays through the very handler the players use: the same
// orders, prices, clocks and refusals, only without the network. While the owner only
// watches (dryRun), not a single order leaves this file.
const hash=s=>createHash("sha256").update(s).digest("hex"),HOUR=3600000,LATE=30*60000,STEPS=40;
const ROUTES={daily:()=>["daily/claim",{}],lair:o=>["lair/act",{command:o.command}],item:o=>["inventory/change",{itemId:o.itemId,action:o.action}],forge:o=>["forge/act",{action:o.action,itemId:o.itemId}],craft:o=>["craft/create",{templateId:o.templateId}],
 quest:o=>["quests/claim",{questId:o.questId}],wild:o=>["wild/act",{action:o.action,arg:o.arg}]};
const UNSIGNED=new Set(["item","quest"]);
const OUTCOMES={win:"победа",loss:"поражение",timeout:"зверь ушёл: вышло время",lost:"след потерян",retreat:"отступление",spared:"разошлись миром",left:"вернулся с полдороги"};
export function createNpcRunner({store,handle,origin,random=()=>randomInt(2**32)/2**32,clock=Date.now,quiet=new Set()}){
 const guard=createAttackGuard({store,now:clock});
 return async function live(wolf,lease,settings){
  const began=clock(),dry=settings.dryRun,late=began-wolf.due>LATE,logs=[],token=randomBytes(32).toString("base64url");
  const log=(kind,action,note="",more={})=>{logs.push({kind,action,note:String(note).slice(0,400),dry,...more});};
  let mode=wolf.mode,ready=0,until=0,last=wolf.last??null,rows=[],raided=false,memo=wolf.memo??{},failures=0,wait=null;
  if(dry)quiet.add(token);
  const call=async(path,body={})=>{
   const r=await handle(new Request(origin+"/v1/"+path,{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify({...body,proof:token})}),{rateKey:"npc:"+wolf.no});
   const d=await r.json();
   if(!r.ok)throw Object.assign(Error(d.error??"service_unavailable"),{refused:r.status===409});
   return Object.values(d)[0];
  };
  // The order is written down first. After a crash it is reported and never given again.
  const give=async(note,order,id=randomUUID())=>{
   if(!await store.begin(lease,wolf.id,{note:note.slice(0,200),id}))throw Object.assign(Error("npc_stopped"),{stopped:true});
   const [path,body]=ROUTES[order.do](order);
   return call(path,{...body,...(UNSIGNED.has(order.do)?{}:{requestId:id})});
  };
  const read=()=>call("snapshot/read-v2");
  async function hunt(run,note,tier){
   if(!await store.begin(lease,wolf.id,{note:note.slice(0,200),id:run?.run??null}))throw Object.assign(Error("npc_stopped"),{stopped:true});
   let view=run??await call("wild/act",{action:"start",arg:String(tier),requestId:randomUUID()});
   for(let i=0;i<STEPS&&view.ongoing;i++)view=await call("wild/act",{...huntMove(view),step:view.step,run:view.run,requestId:randomUUID()});
   if(view.ongoing)return "охота ещё идёт";
   return `${OUTCOMES[view.outcome]??view.outcome}: опыт ${view.xp}, золото ${view.reward?.gold??0}`;
  }
  const avoid=(what,ms)=>{memo={...memo,avoid:{...Object.fromEntries(Object.entries(memo.avoid??{}).filter(([,t])=>t>began).slice(-19)),[what]:began+ms}};};
  // A raid or its scouts. Returns true when the wolf has used its decision.
  async function war(wish){
   const {order}=wish,seen=await guard.look(wolf,order.home,settings);
   log("act",order.do+":target",`Выбрал цель: ${order.name}. ${wish.reason}`);
   if(!seen.ok||dry){
    log("act",order.do+":cancelled",`Нападение отменено: ${WHY[seen.ok?"dry":seen.why]}`);
    avoid(order.home,seen.ok?HOUR:6*HOUR);
    return seen.ok;
   }
   if(order.do==="spy"){await give(wish.reason,{do:"lair",command:order.command});return true;}
   const id=randomUUID(),answer=await guard.claim(id,lease,wolf,seen.key,settings);
   if(answer!=="ok"){log("act","strike:cancelled",`Нападение отменено: ${WHY[answer]??answer}`);avoid(order.home,6*HOUR);return false;}
   try{await give(wish.reason,{do:"lair",command:order.command},id);raided=true;log("battle","strike",`Отряд вышел на логово ${order.name}`);return true;}
   catch(e){
    // Only a clear refusal proves that nobody left; anything unclear keeps its place in the limit.
    if(e.refused||e.stopped)await guard.release(id,wolf);
    if(e.refused){log("act","strike:refused",`Игра отказала: ${e.message}`);avoid(order.home,HOUR);return false;}
    throw e;
   }
  }
  try{
   if(await store.open(lease,wolf.id,hash(token),hash("npc:"+token))===null)return false;
   if(wolf.pending)log("error","interrupted",`Прерванное действие не повторяется: ${wolf.pending.note??""}`);
   let snapshot=await read();const refused=new Set();
   // What is finished is taken first; a new lair needs a few rounds of it.
   for(let round=0;round<4;round++){
    const run=snapshot.wilds?.run,list=chores(snapshot,{...settings,wolf}).filter(c=>!refused.has(JSON.stringify(c.order)));
    if(!run&&!list.length)break;
    if(dry){for(const c of list)log("act","chore",c.note);if(run)log("act","hunt","Продолжаю начатую охоту");break;}
    if(run)log("act","hunt","Продолжаю начатую охоту. Итог: "+await hunt(run,"охота"));
    for(const c of list){
     try{await give(c.note,c.order);log("act","chore",c.note);}
     catch(e){if(!e.refused)throw e;refused.add(JSON.stringify(c.order));log("act","chore:refused",`${c.note}. Игра отказала: ${e.message}`);}
    }
    snapshot=await read();
   }
   const now=snapshot.character.serverTime,lair=snapshot.lair;
   if(!lair?.founded||!lair.map||lair.map.home===null){log("think","no_lair","Логово ещё не основано",{ms:clock()-began});last={at:now,did:"Ждёт логова",why:dry?WHY.dry:""};mode="waiting";}
   else{
    const ctx={...await store.context(wolf.id),avoid:memo.avoid??{}},news=learn(lair.map.log??[],memo.seen??0,ctx.names,ctx.memory,now);
    for(const e of news.news){const mine=e.in!==true,win=mine===e.won;log("battle",(mine?"attack":"defense")+(win?"_won":"_lost"),`${mine?"Набег на логово":"На логово напал"} ${e.name}: ${win?"победа":"поражение"}. Золото ${e.gold??0}, дерево ${e.wood??0}, раненых ${e.hurt??0}`);}
    rows=news.rows;memo={...memo,seen:news.seen};
    ctx.memory=[...ctx.memory.filter(m=>!rows.some(r=>r.id===m.id)),...rows.map(r=>{const old=ctx.memory.find(m=>m.id===r.id);return {...r,home:old?.home,attacked:r.attacked+(old?.attacked??0),wins:r.wins+(old?.wins??0),losses:r.losses+(old?.losses??0)};})];
    const tired=defeats(lair.map.log??[],now),day=phaseOf(wolf,settings,now),phase=day.mode==="rest"?day:tired>=2?{mode:"recovery",until:0}:day;
    ({mode,until}=phase);
    if(phase.mode==="rest"&&!(lair.map.threats??[]).length){log("think","rest","Отдыхает по своему распорядку",{ms:clock()-began});last={at:now,did:"Отдыхает",why:"Распорядок дня"};}
    else{
     const {x,y}=at(lair.map.home),edge=n=>Math.max(0,Math.min(199,n));
     const map=await call("map/read",{area:[edge(x-45),edge(y-45),edge(x+45),edge(y+45)].join(".")}),clan=settings.clan&&lair.clans?await call("clan/read"):null;
     const {wishes,plan,stop}=({ready}=think({wolf,settings,snapshot,map,ctx,clan,late,phase,tired:tired>=2?tired:0,random}));
     log("think","choice",(plan?`Цель: ${plan.id} ${plan.to}. `:"")+(wishes.slice(0,4).map(w=>`${w.what} ${w.score}`).join(", ")||"дел нет")+(stop.length?`. ${stop.join("; ")}`:""));
     let done=null,why="";
     // One action for a decision; the next wish is tried only when the game refused the better one.
     for(const w of wishes.slice(0,5)){
      why=w.reason;
      try{
       if(w.order.do==="spy"||w.order.do==="strike"){if(await war(w)){done=w;break;}continue;}
       if(dry){log("act",w.what,w.reason);done=w;break;}
       if(w.order.do==="hunt")log("act","hunt",`${w.reason}. Итог: ${await hunt(null,w.reason,w.order.tier)}`);
       else{await give(w.reason,w.order);log("act",w.what,w.reason);}
       done=w;break;
      }catch(e){if(!e.refused)throw e;log("act",w.what+":refused",`${w.reason}. Игра отказала: ${e.message}`);
       // The place was taken a moment ago: another one is chosen for an hour.
       const place=/^march:([^:]+):/.exec(w.order.command??"")?.[1];if(place)avoid(place,HOUR);
      }
     }
     if(!done){why=stop.join("; ")||"Все дела сделаны";log("act","wait","Копит силы: "+why);if(ready&&mode!=="recovery")mode="waiting";}
     last={at:now,did:done?.what??"wait",why:why.slice(0,300)};
     const thought=logs.find(l=>l.kind==="think");if(thought)thought.ms=Math.max(0,Math.round(clock()-began));
    }
   }
   wait=pauseFor(mode,settings,random,{until,ready,now});
  }catch(e){
   if(e.stopped){log("act","stopped","Остановлен до начала действия");failures=wolf.failures;wait=settings.maxMinutes*60000;}
   else{
    // One wolf in trouble waits longer and longer and disturbs nobody else.
    failures=wolf.failures+1;wait=Math.min(6*HOUR,60000*2**Math.min(failures,8))*(1+random()*.3);
    log("error","failed",/^[a-z_]{3,40}$/.test(e?.message??"")?e.message:"internal_error");
   }
  }finally{quiet.delete(token);}
  return store.finish(lease,wolf.id,{wait:Math.round(wait),mode,last,memo,failures,logs,memory:rows,token:raided?null:hash(token)});
 };
}
