import {changeBalance} from "./economy.mjs";
export const DAILY_GOLD=Object.freeze([10,15,20,25,30,40,60]);
// Pure server rule: caller must supply locked persisted state and trusted server time.
// Persist wallet and login marker atomically; this is not a public endpoint.
export function dailyStatus(login,now){
 if(!Number.isSafeInteger(now)||now<0)throw Error("invalid_time");
 const day=Math.floor(now/86400000);
 if(login==null)return {day,available:true,step:1};
 if(!Number.isSafeInteger(login.day)||login.day<0||login.day>day||!Number.isInteger(login.step)||login.step<1||login.step>7)throw Error("invalid_login_state");
 return {day,available:day>login.day,step:day===login.day?login.step:day===login.day+1?login.step%7+1:1};
}
export function claimDaily(state,now){
 const s=dailyStatus(state.dailyLogin,now);
 if(!s.available)throw Error("daily_unavailable");
 const reward={gold:DAILY_GOLD[s.step-1],crystals:0};
 return {dailyLogin:{day:s.day,step:s.step},wallet:changeBalance(state.wallet,reward),reward,eventKey:"daily:"+s.day};
}
