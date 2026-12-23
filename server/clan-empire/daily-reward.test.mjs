import test from "node:test";
import assert from "node:assert/strict";
import {claimDaily,dailyStatus,DAILY_GOLD} from "./daily-reward.mjs";
const day=86400000,start=20000*day;
test("seven daily rewards match preview balance and reject same-day replay",()=>{
 let state={wallet:{gold:0,crystals:0}};
 for(let i=0;i<7;i++){const now=start+i*day;const next=claimDaily(state,now);assert.equal(next.reward.gold,DAILY_GOLD[i]);state=next;assert.throws(()=>claimDaily(state,now+1),/daily_unavailable/);}
 assert.equal(state.wallet.gold,200);
 assert.equal(claimDaily(state,start+7*day).reward.gold,10);
 assert.equal(claimDaily(state,start+8*day).dailyLogin.step,1);
});
test("invalid persisted login and future dates rejected",()=>{
 for(const login of [{day:20001,step:1},{day:19999,step:0},{day:19999,step:8},{day:19999.5,step:1}])assert.throws(()=>dailyStatus(login,start),/invalid_login_state/);
 assert.throws(()=>dailyStatus(null,-1),/invalid_time/);
});
