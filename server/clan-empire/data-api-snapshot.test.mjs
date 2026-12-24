import test from "node:test";
import assert from "node:assert/strict";
import {createDataApiSnapshotQuery} from "./data-api-snapshot.mjs";
import {SNAPSHOT_V2_SQL} from "./snapshot-v2-service.mjs";
const origin="https://muuljcthjwwcmahyryry.supabase.co",actorId="10000000-0000-4000-8000-000000000001";
const now=1700000000;
const jwt=(over={})=>"e30."+Buffer.from(JSON.stringify({sub:actorId,role:"authenticated",iss:origin+"/auth/v1",exp:now+60,...over})).toString("base64url")+".test";
const params=["a".repeat(64),"990091000001"];
const config={origin,enabled:true,publishableKey:"sb_publishable_synthetic_only_123456",actorId,getAccessToken:async()=>jwt(),nowSeconds:()=>now};
const json=value=>Response.json(value);
test("closed by default, denies foreign project and secret keys",()=>{
 for(const bad of [{enabled:false},{origin:"https://ncbsueoengjrqeovushl.supabase.co"},{publishableKey:"sb_secret_test"},{actorId:""}])assert.throws(()=>createDataApiSnapshotQuery({...config,...bad}),/disabled/);
});
test("only fixed RPC/read parameters; exact request body and schema",async()=>{
 let calls=0;
 const q=createDataApiSnapshotQuery({...config,fetchImpl:async(url,opts)=>{
  calls++;assert.equal(url,origin+"/rest/v1/rpc/snapshot_v2");assert.equal(opts.method,"POST");assert.equal(opts.redirect,"error");
  assert.equal(opts.headers["Content-Profile"],"clan_empire_data_api");assert.equal(opts.headers.Authorization,"Bearer "+jwt());
  assert.deepEqual(JSON.parse(opts.body),{p_token_hash:params[0],p_subject:params[1]});return json({character:{gameId:"sample"}});
 }});
 assert.deepEqual(await q(SNAPSHOT_V2_SQL,params),{rows:[{snapshot:{character:{gameId:"sample"}}}]});
 for(const x of [["select * from public.Members",params],[SNAPSHOT_V2_SQL,["x",params[1]]],[SNAPSHOT_V2_SQL,[params[0],"0"]],[SNAPSHOT_V2_SQL,[...params,"extra"]]])await assert.rejects(q(...x),/unexpected_data_api_query/);
 assert.equal(calls,1);
});
test("never transmits wrong role, actor, expired or foreign JWT",async()=>{
 let calls=0;
 for(const bad of [{role:"service_role"},{sub:"00000000-0000-4000-8000-000000000000"},{exp:now},{iss:"https://elsewhere.test"}]){
  const q=createDataApiSnapshotQuery({...config,getAccessToken:async()=>jwt(bad),fetchImpl:async()=>{calls++;return json(null)}});
  await assert.rejects(q(SNAPSHOT_V2_SQL,params),/data_api_unavailable/);
 }
 assert.equal(calls,0);
});
test("null snapshot preserved, malformed or excessive responses rejected without raw errors",async()=>{
 const q=createDataApiSnapshotQuery({...config,fetchImpl:async()=>json(null)});
 assert.deepEqual(await q(SNAPSHOT_V2_SQL,params),{rows:[{snapshot:null}]});
 for(const response of [json([]),json("secret"),json({value:"x".repeat(66000)}),new Response("private internal error",{status:403}),new Response("oops",{status:200})]){
  const broken=createDataApiSnapshotQuery({...config,fetchImpl:async()=>response});
  await assert.rejects(broken(SNAPSHOT_V2_SQL,params),{message:"data_api_unavailable"});
 }
});
