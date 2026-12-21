// Disposable Docker PostgreSQL only. No live credentials. Uses psql as a CI-only
// transport; production must use a real parameterized driver. Hex-encoded test
// values are inserted only into the two fixed SQL templates, never arbitrary SQL.
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createHmac} from "node:crypto";
import {createCharacterStore,READ_SQL,REGISTER_SQL} from "./character-store.mjs";
import {createCharacterService} from "./character-service.mjs";
import {createCharacterApi} from "./character-api.mjs";
import {verifyTelegramInitData} from "./telegram-auth.mjs";
const container=process.env.PG_CONTAINER;
if(!container)throw Error("disposable CI container required");
const query=async(sql,params)=>{
 if(![READ_SQL,REGISTER_SQL].includes(sql))throw Error("unexpected SQL");
 const bound=sql.replace(/\$(\d+)/g,(_,i)=>"convert_from(decode('"+Buffer.from(params[Number(i)-1],"utf8").toString("hex")+"','hex'),'UTF8')");
 const result=execFileSync("docker",["exec",container,"psql","-X","-qAt","-U","postgres","-d","empire_ci","-v","ON_ERROR_STOP=1","-c","set role service_role; "+bound],{encoding:"utf8"}).trim();
 return {rows:[sql===READ_SQL?{character:result?JSON.parse(result):null}:{account_id:result}]};
};
const bot="synthetic-ci-bot",now=1800000000;
function signed(id){
 const fields={auth_date:String(now),user:JSON.stringify({id,first_name:"CI"})};
 const check=Object.keys(fields).sort().map(k=>k+"="+fields[k]).join("\n");
 const secret=createHmac("sha256","WebAppData").update(bot).digest();
 return new URLSearchParams({...fields,hash:createHmac("sha256",secret).update(check).digest("hex")}).toString();
}
const service=createCharacterService({store:createCharacterStore(query),verifyTelegram:proof=>verifyTelegramInitData(proof,bot,{nowSeconds:now}),verifyWeb:async()=>{throw Error("invalid_web_credentials");}});
const origin="https://preview.example";
const api=createCharacterApi({service,allowedOrigins:[origin],rateLimit:async()=>true});
async function call(path,body){const r=await api(new Request("https://api.example/v1/character/"+path,{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify(body)}),{rateKey:"ci"});return {status:r.status,body:await r.json()};}
const creds={provider:"telegram",proof:signed(987651)};
assert.deepEqual(await call("read",creds),{status:200,body:{character:null}});
const first=await call("register",{...creds,nickname:"CI Wolf",form:"silver"});
assert.equal(first.status,200);assert.equal(first.body.character.level,1);assert.equal(first.body.character.energy,100);
const second=await call("register",{...creds,nickname:"Do not overwrite",form:"black"});
assert.equal(second.status,200);assert.equal(second.body.character.gameId,first.body.character.gameId);assert.equal(second.body.character.nickname,"CI Wolf");assert.equal(first.body.character.form,"silver");assert.equal(second.body.character.form,"silver");assert.equal(second.body.character.appearanceStage,1);
const read=await call("read",creds);assert.equal(read.body.character.gameId,first.body.character.gameId);
assert.equal((await call("read",{provider:"telegram",proof:signed(987652)})).body.character,null);
assert.equal((await call("read",{...creds,proof:creds.proof+"x"})).status,401);
assert.equal((await call("register",{...creds,nickname:"Wolf",form:"black",energy:999})).status,400);
console.log("PASS HTTP handler -> Telegram verification -> service -> disposable PostgreSQL -> character snapshot");

const {createCharacterClient}=await import("../../release/clan-empire-preview/character-client.mjs");
const {createRegistrationController}=await import("../../release/clan-empire-preview/registration-controller.mjs");
const browser=createCharacterClient({apiOrigin:"https://api.example",getCredentials:async()=>({provider:"telegram",proof:signed(987653)}),fetchImpl:(url,opts)=>api(new Request(url,{...opts,headers:{...opts.headers,origin}}),{rateKey:"ci-browser"})});
const controller=createRegistrationController({client:browser,onState:()=>{}});
await controller.load();assert.equal(controller.getState().phase,"new");
await controller.register("Browser CI Wolf","black");assert.equal(controller.getState().phase,"ready");
const gameId=controller.getState().character.gameId;
controller.reset();await controller.load();assert.equal(controller.getState().character.gameId,gameId);
console.log("PASS browser client/controller -> HTTP handler -> Telegram verification -> PostgreSQL");

 // Real session lifecycle on disposable PostgreSQL; clock must match DB.
 const {createTelegramSessionService,createTelegramSessionStore,SESSION_SQL}=await import("./telegram-session.mjs");
 const {createTelegramSessionClient}=await import("../../release/clan-empire-preview/telegram-session-client.mjs");
 const sessionQuery=async(sql,params)=>{
  if(!Object.values(SESSION_SQL).includes(sql))throw Error("unexpected SQL");
  const bound=sql.replace(/\$(\d+)/g,(_,i)=>"convert_from(decode('"+Buffer.from(String(params[Number(i)-1]),"utf8").toString("hex")+"','hex'),'UTF8')");
  const result=execFileSync("docker",["exec",container,"psql","-X","-qAt","-U","postgres","-d","empire_ci","-v","ON_ERROR_STOP=1","-c","set role service_role; "+bound],{encoding:"utf8"}).trim();
  return {rows:[sql===SESSION_SQL.issue?{expires_at:result||null}:sql===SESSION_SQL.read?{subject:result||null}:{}]};
 };
 const sessionService=createTelegramSessionService({botToken:bot,store:createTelegramSessionStore(sessionQuery)});
 const securedService=createCharacterService({store:createCharacterStore(query),verifyTelegram:()=>{throw Error("invalid_credentials");},verifyTelegramSession:sessionService.verify,verifyWeb:async()=>{throw Error("invalid_web_credentials");}});
 const securedApi=createCharacterApi({service:securedService,sessionService,allowedOrigins:[origin],rateLimit:async()=>true});
 const transport=(url,opts)=>securedApi(new Request(url,{...opts,headers:{...opts.headers,origin}}),{rateKey:"session-ci"});
 function freshProof(queryId){
  const fields={auth_date:String(Math.floor(Date.now()/1000)),query_id:queryId,user:JSON.stringify({id:987655,first_name:"CI"})};
  const check=Object.keys(fields).sort().map(k=>k+"="+fields[k]).join("\n");
  const secret=createHmac("sha256","WebAppData").update(bot).digest();
  return new URLSearchParams({...fields,hash:createHmac("sha256",secret).update(check).digest("hex")}).toString();
 }
 const proof1=freshProof("first");
 const sc=createTelegramSessionClient({apiOrigin:"https://api.example",getTelegramProof:async()=>proof1,fetchImpl:transport});
 await sc.login();
 const sessionCreds=sc.getCredentials();
 const game=createCharacterClient({apiOrigin:"https://api.example",getCredentials:sc.getCredentials,fetchImpl:transport});
 assert.equal(await game.read(),null);
 const created=await game.register("Session Silver","silver");
 assert.equal(created.form,"silver");
 assert.equal((await game.register("Attempt overwrite","black")).form,"silver");
 const raw=await transport("https://api.example/v1/character/read",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({provider:"telegram",proof:proof1})});
 assert.equal(raw.status,400);
 await sc.logout();assert.equal(sc.getCredentials(),null);
 await assert.rejects(createCharacterClient({apiOrigin:"https://api.example",getCredentials:async()=>sessionCreds,fetchImpl:transport}).read(),/authentication_required/);
 await assert.rejects(createTelegramSessionClient({apiOrigin:"https://api.example",getTelegramProof:async()=>proof1,fetchImpl:transport}).login(),/authentication_required/);
 const sc2=createTelegramSessionClient({apiOrigin:"https://api.example",getTelegramProof:async()=>freshProof("second"),fetchImpl:transport});
 await sc2.login();
 const restored=await createCharacterClient({apiOrigin:"https://api.example",getCredentials:sc2.getCredentials,fetchImpl:transport}).read();
 assert.equal(restored.gameId,created.gameId);assert.equal(restored.form,"silver");assert.equal(restored.appearanceStage,1);
 await sc2.logout();
 console.log("PASS full session login -> registration -> logout -> replay denial -> fresh login -> same character");

 // Actual TCP HTTP transport, not direct invocation of the Fetch handler.
 const {startLocalHttp}=await import("./local-http.mjs");
 const {createGameEntry}=await import("../../release/clan-empire-preview/game-entry.mjs");
 const local=await startLocalHttp({handle:securedApi});
 try{
  const httpTransport=(url,opts)=>fetch(local.origin+new URL(url).pathname,{...opts,headers:{...opts.headers,origin}});
  const entry=createGameEntry({apiOrigin:"https://api.example",getTelegramProof:()=>freshProof("http-third"),fetchImpl:httpTransport,onState:()=>{}});
  await entry.enter();assert.equal(entry.getState().phase,"ready");assert.equal(entry.getState().character.gameId,created.gameId);assert.equal(entry.getState().character.form,"silver");
  await entry.logout();assert.equal(entry.getState().phase,"idle");assert.equal(entry.hasSession(),false);
  const denied=await fetch(local.origin+"/v1/character/read",{method:"POST",headers:{origin:"https://evil.example","content-type":"application/json"},body:"{}"});assert.equal(denied.status,403);
  const preflight=await fetch(local.origin+"/v1/character/read",{method:"OPTIONS",headers:{origin,"access-control-request-method":"POST","access-control-request-headers":"content-type"}});assert.equal(preflight.status,204);assert.equal(preflight.headers.get("access-control-allow-origin"),origin);
  console.log("PASS actual loopback HTTP -> entry controller -> Telegram session -> PostgreSQL -> saved character");
 }finally{await local.close();}

 // Dedicated role + shared SQL limiter through the same actual HTTP transport.
 const {createGameRuntime,ROLE_SQL,RATE_SQL}=await import("./runtime.mjs");
 const runtimeQuery=async(sql,params)=>{
  if(![ROLE_SQL,RATE_SQL,READ_SQL,REGISTER_SQL,...Object.values(SESSION_SQL)].includes(sql))throw Error("unexpected SQL");
  const bound=sql.replace(/\$(\d+)/g,(_,i)=>"convert_from(decode('"+Buffer.from(String(params[Number(i)-1]),"utf8").toString("hex")+"','hex'),'UTF8')");
  const result=execFileSync("docker",["exec",container,"psql","-X","-qAt","-U","postgres","-d","empire_ci","-v","ON_ERROR_STOP=1","-c","set role clan_empire_runtime; "+bound],{encoding:"utf8"}).trim();
  return {rows:[sql===ROLE_SQL?{role:result}:sql===RATE_SQL?{allowed:result==="t"}:sql===READ_SQL?{character:result?JSON.parse(result):null}:sql===REGISTER_SQL?{account_id:result}:sql===SESSION_SQL.issue?{expires_at:result||null}:sql===SESSION_SQL.read?{subject:result||null}:{}]};
 };
 const runtime=await createGameRuntime({query:runtimeQuery,botToken:bot,rateSecret:"synthetic-only-shared-rate-secret-32",allowedOrigins:[origin]});
 const localRuntime=await startLocalHttp({handle:runtime});
 try{
  const httpTransport=(url,opts)=>fetch(localRuntime.origin+new URL(url).pathname,{...opts,headers:{...opts.headers,origin}});
  const entry=createGameEntry({apiOrigin:"https://api.example",getTelegramProof:()=>freshProof("runtime-fourth"),fetchImpl:httpTransport,onState:()=>{}});
  await entry.enter();assert.equal(entry.getState().phase,"ready");assert.equal(entry.getState().character.gameId,created.gameId);
  await entry.logout();assert.equal(entry.getState().phase,"idle");
  console.log("PASS dedicated non-bypass-RLS runtime role + shared PostgreSQL rate limiter + real HTTP");
 }finally{await localRuntime.close();}
