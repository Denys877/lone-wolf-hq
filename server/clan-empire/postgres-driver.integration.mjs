import assert from "node:assert/strict";
import {createHmac} from "node:crypto";
import {createPostgresDriver} from "./postgres-driver.mjs";
import {createGameRuntime,ROLE_SQL} from "./runtime.mjs";
import {startLocalHttp} from "./local-http.mjs";
import {createGameEntry} from "../../release/clan-empire-preview/game-entry.mjs";
const port=Number(process.env.PG_TEST_PORT),bot="synthetic-driver-test",origin="https://preview.example";
const driver=createPostgresDriver({host:"127.0.0.1",port,database:"empire_ci",user:"clan_empire_login",password:"ci-driver-only",localTest:true});
function proof(q){
 const fields={auth_date:String(Math.floor(Date.now()/1000)),query_id:q,user:JSON.stringify({id:987700,first_name:"CI"})};
 const check=Object.keys(fields).sort().map(k=>k+"="+fields[k]).join("\n");
 const secret=createHmac("sha256","WebAppData").update(bot).digest();
 return new URLSearchParams({...fields,hash:createHmac("sha256",secret).update(check).digest("hex")}).toString();
}
let http;
try{
 assert.equal((await driver.query(ROLE_SQL)).rows[0].role,"clan_empire_runtime");
 await assert.rejects(driver.query('select * from public."Members"'),/unexpected_sql/);
 const runtime=await createGameRuntime({query:driver.query,botToken:bot,rateSecret:"synthetic-driver-rate-secret-32-only",allowedOrigins:[origin]});
 http=await startLocalHttp({handle:runtime});
 const transport=(url,opts)=>fetch(http.origin+new URL(url).pathname,{...opts,headers:{...opts.headers,origin}});
 const entry=q=>createGameEntry({apiOrigin:"https://api.example",getTelegramProof:()=>proof(q),fetchImpl:transport,onState:()=>{}});
 const first=entry("driver-first");await first.enter();assert.equal(first.getState().phase,"new");
 // SQL punctuation must remain data, never become executable SQL.
 const nickname="Wolf'; --";
 await first.register(nickname,"silver");assert.equal(first.getState().phase,"ready");
 const saved=first.getState().character;assert.equal(saved.nickname,nickname);assert.equal(saved.form,"silver");
 await first.logout();assert.equal(first.getState().phase,"idle");
 const second=entry("driver-second");await second.enter();assert.equal(second.getState().phase,"ready");assert.equal(second.getState().character.gameId,saved.gameId);
 await second.logout();
 console.log("PASS real postgres.js parameterized driver -> restricted role -> HTTP registration -> saved character");
}finally{if(http)await http.close();await driver.close();}
