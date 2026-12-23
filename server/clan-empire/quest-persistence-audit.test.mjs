import test from "node:test";
import assert from "node:assert/strict";
import {createQuestStore,QUEST_SQL as S} from "./quest-store.mjs";
import {questWindow} from "./quests.mjs";
test("quest claim survives store recreation and remains scoped to account and UTC period",async()=>{
 let now=Date.UTC(2026,11,23,12),claims=new Set();
 const driver={transaction:fn=>fn(async(sql,args)=>{
 if(sql===S.account)return [{account_id:args[1]}];
 if(sql===S.time)return [{now_ms:now}];
 if(sql===S.counts)return [{counts:{hunts:3,wins:2}}];
 if(sql===S.claimed)return claims.has(args[0]+":"+args[1])?[{quest_id:"daily_hunts"}]:[];
 if(sql===S.claim){const key=args[0]+":"+questWindow("daily",now).startMs;const alreadyClaimed=claims.has(key);claims.add(key);return [{result:{alreadyClaimed}}];}
 throw Error("unexpected_query");
 })};
 const a={provider:"telegram",subject:"alice"},b={provider:"telegram",subject:"bob"};
 const daily=async(store,identity)=>(await store.list(identity)).find(q=>q.id==="daily_hunts");
 assert.equal((await daily(createQuestStore(driver),a)).claimed,false);
 assert.equal((await createQuestStore(driver).claim(a,"daily_hunts")).alreadyClaimed,false);
 assert.equal((await daily(createQuestStore(driver),a)).claimed,true);
 assert.equal((await daily(createQuestStore(driver),b)).claimed,false);
 assert.equal((await createQuestStore(driver).claim(a,"daily_hunts")).alreadyClaimed,true);
 now+=86400000;
 assert.equal((await daily(createQuestStore(driver),a)).claimed,false);
});
