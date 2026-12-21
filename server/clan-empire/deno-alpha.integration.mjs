// Disposable Deno runtime + real PostgreSQL. Never uses hosted credentials.
import assert from "node:assert/strict";
import {createHmac} from "node:crypto";
import {createPostgresDriver} from "./server/clan-empire/postgres-driver.mjs";
import {createGameRuntime,RATE_SQL} from "./server/clan-empire/runtime.mjs";
import {verifyTelegramInitData} from "./server/clan-empire/telegram-auth.mjs";
import {createTelegramSessionService} from "./server/clan-empire/telegram-session.mjs";
import {createEdgeAlphaHandler} from "./server/clan-empire/edge-alpha.mjs";
const port=Number(Deno.env.get("PG_TEST_PORT"));
const bot="synthetic-deno-alpha-only",origin="https://preview.example",id=987701;
const driver=createPostgresDriver({host:"127.0.0.1",port,database:"empire_ci",user:"clan_empire_login",password:"ci-driver-only",localTest:true});
const proof=(subject,q)=>{
 const fields={auth_date:String(Math.floor(Date.now()/1000)),query_id:q,user:JSON.stringify({id:subject,first_name:"CI"})};
 const check=Object.keys(fields).sort().map(k=>k+"="+fields[k]).join("\n");
 const secret=createHmac("sha256","WebAppData").update(bot).digest();
 return new URLSearchParams({...fields,hash:createHmac("sha256",secret).update(check).digest("hex")}).toString();
};
let server;
try{
 // Diagnose cryptographic compatibility independently of HTTP error sanitization.
 assert.equal(verifyTelegramInitData(proof(id,"crypto-preflight"),bot).subject,String(id));
 const isolatedAuth=createTelegramSessionService({botToken:bot,allowSubject:s=>s===String(id),store:{issue:async()=>assert.fail("denied identity must not reach store"),read:async()=>null,revoke:async()=>{}}});
 await assert.rejects(isolatedAuth.login(proof(id+1,"allowlist-preflight")),/invalid_credentials/);
 assert.equal((await driver.query(RATE_SQL,["d".repeat(64)])).rows[0].allowed,true);
 const runtime=await createGameRuntime({query:driver.query,botToken:bot,rateSecret:"synthetic-deno-alpha-rate-secret-32",allowedOrigins:[origin],allowSubject:s=>s===String(id)});
 server=Deno.serve({hostname:"127.0.0.1",port:0,onListen:()=>{}},createEdgeAlphaHandler(runtime));
 const base="http://127.0.0.1:"+server.addr.port+"/functions/v1/clan-empire-alpha";
 const call=async(path,body,expected=200)=>{
  const r=await fetch(base+path,{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify(body)});
  const bodyResult=await r.json();
  assert.equal(r.status,expected,`${path}: expected ${expected}, got ${r.status} (${bodyResult.error??"no error code"})`);return bodyResult;
 };
 const pre=await fetch(base+"/v1/session/login",{method:"OPTIONS",headers:{origin,"access-control-request-method":"POST","access-control-request-headers":"content-type"}});
 assert.equal(pre.status,204);assert.equal(pre.headers.get("access-control-allow-origin"),origin);
 await call("/v1/session/login",{proof:proof(id+1,"denied")},401);
 const login=await call("/v1/session/login",{proof:proof(id,"first")});
 const credentials={provider:"telegram_session",proof:login.session.token};
 assert.equal((await call("/v1/character/read",credentials)).character,null);
 const saved=(await call("/v1/character/register",{...credentials,nickname:"Deno Wolf",form:"silver"})).character;
 assert.equal(saved.form,"silver");assert.equal(saved.energy,100);
 await call("/v1/session/logout",{proof:credentials.proof});
 await call("/v1/character/read",credentials,401);
 const again=await call("/v1/session/login",{proof:proof(id,"second")});
 const restored=(await call("/v1/character/read",{provider:"telegram_session",proof:again.session.token})).character;
 assert.equal(restored.gameId,saved.gameId);assert.equal(restored.form,"silver");
 await call("/v1/session/logout",{proof:again.session.token});
 console.log("PASS Deno HTTP + Edge route + real PostgreSQL + allowlist + persistent character");
}finally{if(server)await server.shutdown();await driver.close();}
