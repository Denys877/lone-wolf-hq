// Offline adapter for documented legacy Rone Arena match response.
// No network, credentials, or production writes.
export function normalizeMatches(payload) {
 if(payload?.code!==0 || !Array.isArray(payload?.data?.result)) throw new Error("Invalid match response");
 const matches=new Map();
 for(const x of payload.data.result){
  if(typeof x.bid_s!=="string"||!/^\d{1,30}$/.test(x.bid_s)||![0,1].includes(x.res)||![x.sid,x.hid,x.k,x.d,x.a,x.ts].every(n=>Number.isSafeInteger(n)&&n>=0)) throw new Error("Invalid match record");
  matches.set(x.bid_s,{battle_id:x.bid_s,season:x.sid,hero_id:x.hid,win:x.res===1,kills:x.k,deaths:x.d,assists:x.a,played_at:x.ts,mvp:x.mvp===1});
 }
 return [...matches.values()];
}
export function summarize(matches){
 const wins=matches.filter(x=>x.win).length;
 return {matches:matches.length,wins,losses:matches.length-wins,win_rate:matches.length?100*wins/matches.length:null};
}
