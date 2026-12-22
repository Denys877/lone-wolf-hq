// Provisional balance, pure server rules. Not connected to existing HQ.
export const HUNT_GOLD=Object.freeze({forest_beast:10,wild_wolf:20,dark_hunter:40,pack_leader:80,ancient_predator:160});
export function huntReward(result){
 if(!result||!Object.hasOwn(HUNT_GOLD,result.enemyId)||typeof result.victory!=="boolean")throw Error("invalid_hunt_result");
 return {gold:result.victory?HUNT_GOLD[result.enemyId]:0,crystals:0};
}
export function changeBalance(balance,delta){
 const next={};
 for(const k of ["gold","crystals"]){
  const b=balance?.[k],d=delta?.[k];
  if(!Number.isSafeInteger(b)||b<0||!Number.isSafeInteger(d))throw Error("invalid_balance");
  const n=b+d;if(!Number.isSafeInteger(n)||n<0)throw Error("insufficient_or_overflow");
  next[k]=n;
 }
 return next;
}
