// Whom a wolf remembers and how angry it is. Pure rules; the numbers live in npc_memory.
const DAY=86400000;
export const COOLS=8; // hostility lost in a day of peace
export const LEVELS=Object.freeze([[0,"Нейтральный"],[15,"Знакомый противник"],[35,"Соперник"],[60,"Враг"],[85,"Кровный враг"]]);
export const levelOfAnger=n=>LEVELS.filter(([from])=>n>=from).length-1;
export const angerNow=(m,now)=>Math.max(0,Math.round((Number(m.hostility)-COOLS*Math.max(0,now-m.at)/DAY)*10)/10);
// The battle list of the lair is all the game tells its owner; every line is read once,
// because "seen" is saved together with what it taught.
export function learn(log,seen,names,known,now){
 const rows=new Map(),news=[];
 for(const e of [...log].filter(e=>e.at>seen&&e.at<=now).sort((a,b)=>a.at-b.at)){
  news.push(e);
  const id=names[e.name];if(!id)continue;
  const old=known.find(m=>m.id===id),r=rows.get(id)??{id,name:e.name,attacked:0,attacks:0,wins:0,losses:0,gold:0,wood:0,hostility:old?angerNow(old,now):0};
  // "won" is always about the side that attacked.
  const mine=e.in!==true,win=mine===e.won,lost=!mine&&e.won?(e.gold??0)+(e.wood??0):0;
  rows.set(id,{...r,attacked:r.attacked+(mine?0:1),attacks:r.attacks+(mine?1:0),wins:r.wins+(win?1:0),losses:r.losses+(win?0:1),
   gold:r.gold+(lost?e.gold??0:0),wood:r.wood+(lost?e.wood??0:0),hostility:Math.min(100,r.hostility+(mine?win?0:6:20+Math.min(15,Math.floor(lost/40)))),
   outcome:(mine?"attack":"defense")+(win?"_won":"_lost"),at:e.at});
 }
 return {rows:[...rows.values()],news,seen:Math.max(seen,...news.map(e=>e.at))};
}
// Lost battles of the last day: after two of them a wolf licks its wounds.
export const defeats=(log,now)=>log.filter(e=>e.at>now-DAY&&e.at<=now&&(e.in===true)===e.won).length;
