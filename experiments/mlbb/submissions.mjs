// Offline prototype: untrusted submissions never become verified automatically.
export function validateSubmission(x){
 if(!x||typeof x!=="object")throw Error("invalid submission");
 const {battle_id,hero,kills,deaths,assists,win,mvp}=x;
 if(typeof battle_id!=="string"||!/^\d{1,30}$/.test(battle_id))throw Error("invalid battle id");
 if(typeof hero!=="string"||!hero.trim()||hero.length>80)throw Error("invalid hero");
 if(![kills,deaths,assists].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=999))throw Error("invalid KDA");
 if(typeof win!=="boolean"||typeof mvp!=="boolean")throw Error("invalid result");
 return {battle_id,hero:hero.trim(),kills,deaths,assists,win,mvp,status:"pending",source:"manual"};
}
export function verifiedStats(records){
 const rows=records.filter(r=>r.status==="approved");
 const wins=rows.filter(r=>r.win).length;
 return {matches:rows.length,wins,losses:rows.length-wins,win_rate:rows.length?100*wins/rows.length:null};
}
