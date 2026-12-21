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
