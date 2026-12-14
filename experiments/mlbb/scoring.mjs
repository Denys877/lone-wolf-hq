// Approved scoring policy. No database writes in this module.
export function matchPoints(win,mvp){
 if(typeof win!=="boolean"||typeof mvp!=="boolean")throw Error("invalid_result");
 return (win?10:-5)+(mvp?5:0);
}
export function planAward(match,currentPoints){
 if(match?.status!=="approved")throw Error("not_approved");
 if(!Number.isSafeInteger(currentPoints)||currentPoints<0)throw Error("invalid_balance");
 const nominal=matchPoints(match.win,match.mvp);
 const delta=Math.max(-currentPoints,nominal);
 return {nominal,delta,balance:currentPoints+delta};
}
