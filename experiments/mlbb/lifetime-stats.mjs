// Combine archived monthly counters and current approved matches.
// Caller must read both sources from one consistent database snapshot.
export function lifetimeStats(archive,live){
 if(!Array.isArray(archive)||!Array.isArray(live))throw Error("invalid_input");
 const keys=["games","wins","losses","kills","deaths","assists","mvp"];
 const totals=Object.fromEntries(keys.map(k=>[k,0]));
 const months=new Set(),ids=new Set();
 function add(r){if(!keys.every(k=>Number.isSafeInteger(r[k])&&r[k]>=0)||r.wins+r.losses!==r.games||r.mvp>r.games)throw Error("invalid_counters");for(const k of keys){const v=totals[k]+r[k];if(!Number.isSafeInteger(v))throw Error("overflow");totals[k]=v}}
 for(const r of archive){if(typeof r.month!=="string"||!/^\d{4}-(0[1-9]|1[0-2])$/.test(r.month)||months.has(r.month))throw Error("invalid_month");months.add(r.month);add(r)}
 for(const r of live){if(r.status!=="approved")continue;if(typeof r.battle_id!=="string"||!/^\d{1,30}$/.test(r.battle_id)||ids.has(r.battle_id)||typeof r.win!=="boolean"||typeof r.mvp!=="boolean")throw Error("invalid_match");ids.add(r.battle_id);add({games:1,wins:Number(r.win),losses:Number(!r.win),kills:r.kills,deaths:r.deaths,assists:r.assists,mvp:Number(r.mvp)})}
 return {...totals,win_rate:totals.games?100*totals.wins/totals.games:null,kda:totals.games?(totals.kills+totals.assists)/Math.max(1,totals.deaths):null};
}
