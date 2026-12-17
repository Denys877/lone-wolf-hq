import test from "node:test";
import assert from "node:assert/strict";
import {validateHistory,proposedPoints} from "./history-validation.mjs";
const row=(time,kills,deaths,assists,win,mvp)=>({played_at:"2026-12-16T"+time+":00+01:00",hero:"UNKNOWN",kills,deaths,assists,win,mvp,mode:"ranked"});
const a=[row("20:37",17,1,4,true,true),row("20:19",6,5,6,false,false),row("19:53",12,5,17,true,true),row("19:52",7,5,8,false,false),row("19:16",8,6,5,true,false)];
const b=[row("21:52",4,6,11,false,false),row("21:31",8,5,4,false,true),row("20:56",5,4,4,false,false),a[0],a[1]];
test("overlapping history batches: eight matches, 45 points",()=>{
 const now=new Date("2026-12-17T00:00:00Z");
 const unique=new Map();
 for(const batch of [a,b,a])for(const r of validateHistory(batch,now)){
 const old=unique.get(r.played_at);
 if(old)assert.deepEqual(old,r);
 else unique.set(r.played_at,r);
 }
 assert.equal(unique.size,8);
 assert.equal([...unique.values()].reduce((s,r)=>s+proposedPoints(r),0),45);
});
