import test from "node:test";
import assert from "node:assert/strict";
import {createChronicleService,CHRONICLE_ACCOUNT_SQL} from "./chronicle-service.mjs";
import {CHRONICLE_SQL} from "./chronicle-store.mjs";
const rows=[{event_key:"a",event_type:"hunt_win",details:{},created_at:"2026-01-01T00:00:00Z"},{event_key:"b",event_type:"craft",details:{},created_at:"2025-12-31T00:00:00Z"}];
test("chronicle resolves verified owner, ignores supplied account and paginates",async()=>{
 const service=createChronicleService({verifySession:async proof=>({provider:"telegram",subject:proof}),driver:{transaction:fn=>fn(async(statement,args)=>{
 if(statement===CHRONICLE_ACCOUNT_SQL)return [{account_id:args[1]}];
 assert.equal(statement,CHRONICLE_SQL.list);
 assert.equal(args[0],"alice");assert.equal(args[3],2);
 return args[1]?rows.slice(1):rows;
 })}});
 const first=await service({proof:"alice",accountId:"bob",limit:1});
 assert.equal(first.items[0].eventKey,"a");
 assert.deepEqual(first.nextCursor,{createdAt:rows[0].created_at,eventKey:"a"});
 const second=await service({proof:"alice",limit:1,cursor:first.nextCursor});
 assert.equal(second.items[0].eventKey,"b");assert.equal(second.nextCursor,null);
 await assert.rejects(service({proof:"alice",limit:51}),/invalid_chronicle_query/);
 await assert.rejects(service({proof:"alice",cursor:{createdAt:"bad",eventKey:"a"}}),/invalid_cursor/);
});
test("chronicle rejects invalid identity before database access",async()=>{
 const service=createChronicleService({verifySession:async()=>null,driver:{transaction:()=>{throw Error("unexpected_db_access");}}});
 await assert.rejects(service({proof:"invalid"}),/invalid_credentials/);
});
