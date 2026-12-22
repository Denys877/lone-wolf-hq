// Provisional quest catalog. Counts must come from committed server receipts.
export const QUESTS=Object.freeze([
 Object.freeze({id:"daily_hunts",period:"daily",metric:"hunts",target:3,gold:15,crystals:0,xp:30}),
 Object.freeze({id:"daily_wins",period:"daily",metric:"wins",target:2,gold:20,crystals:0,xp:40}),
 Object.freeze({id:"weekly_hunts",period:"weekly",metric:"hunts",target:20,gold:100,crystals:1,xp:150}),
 Object.freeze({id:"weekly_wins",period:"weekly",metric:"wins",target:15,gold:150,crystals:2,xp:200})
]);
export function questWindow(period,now){
 if(!Number.isSafeInteger(now)||now<0||now>8640000000000000)throw Error("invalid_time");
 const day=86400000,d=Math.floor(now/day);
 const start=period==="daily"?d:period==="weekly"?d-((d+3)%7):null;
 if(start===null)throw Error("invalid_period");
 const startMs=start*day,endMs=(start+(period==="daily"?1:7))*day;
 if(!Number.isSafeInteger(endMs)||endMs>8640000000000000)throw Error("invalid_window");
 return {startMs,endMs};
}
export function questStatus(id,counts,now){
 const q=QUESTS.find(x=>x.id===id);if(!q)throw Error("unknown_quest");
 const n=counts?.[q.metric];if(!Number.isSafeInteger(n)||n<0)throw Error("invalid_count");
 const window=questWindow(q.period,now);
 return {id:q.id,...window,progress:Math.min(n,q.target),target:q.target,complete:n>=q.target,reward:{gold:q.gold,crystals:q.crystals,xp:q.xp},eventKey:"quest:"+q.id+":"+window.startMs};
}
