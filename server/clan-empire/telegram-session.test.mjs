import test from "node:test";
import assert from "node:assert/strict";
import {createHmac,createHash} from "node:crypto";
import {createTelegramSessionService,createTelegramSessionStore,SESSION_SQL} from "./telegram-session.mjs";
import {createCharacterApi} from "./character-api.mjs";
import {createCharacterService} from "./character-service.mjs";
const bot="synthetic",now=1800000000;
function signed(id=123){
 const fields={auth_date:String(now),user:JSON.stringify({id})};
 const check=Object.keys(fields).sort().map(k=>k+"="+fields[k]).join("\n");
 const secret=createHmac("sha256","WebAppData").update(bot).digest();
 return new URLSearchParams({...fields,hash:createHmac("sha256",secret).update(check).digest("hex")}).toString();
}
function setup(){
 const rows=new Map(),proofs=new Set();
 const service=createTelegramSessionService({botToken:bot,nowSeconds:()=>now,store:{issue:async p=>{if(proofs.has(p.proofHash))return null;proofs.add(p.proofHash);rows.set(p.tokenHash,p);return "2030-01-01T08:00:00.000Z";},read:async h=>rows.get(h)?.subject??null,revoke:async h=>{rows.delete(h);}}});
 return {service,rows};
}
test("login stores hash, not bearer token or initData",async()=>{const {service,rows}=setup();const proof=signed();const s=await service.login(proof);assert.match(s.token,/^[A-Za-z0-9_-]{43}$/);const hash=createHash("sha256").update(s.token).digest("hex");assert.equal(rows.has(hash),true);assert.equal(JSON.stringify([...rows]).includes(s.token),false);assert.equal(JSON.stringify([...rows]).includes(proof),false);assert.deepEqual(await service.verify(s.token),{provider:"telegram",subject:"123"});});
test("canonical replay blocked even after logout",async()=>{const {service}=setup();const proof=signed(),s=await service.login(proof);await service.logout(s.token);await assert.rejects(service.verify(s.token),/invalid_credentials/);await assert.rejects(service.login(proof.split("&").reverse().join("&")),/session_unavailable/);});
test("invalid proof cannot create session",async()=>{const {service,rows}=setup();await assert.rejects(service.login(signed()+"x"),/invalid_telegram_credentials/);assert.equal(rows.size,0);});
test("invalid or unknown session rejected",async()=>{const {service}=setup();await assert.rejects(service.verify("x"),/invalid_credentials/);await assert.rejects(service.verify("a".repeat(43)),/invalid_credentials/);});
test("SQL store uses fixed statements and parameters",async()=>{const calls=[];const s=createTelegramSessionStore(async(sql,params)=>{calls.push([sql,params]);return {rows:[{expires_at:"2030-01-01T08:00:00Z",subject:"123"}]};});await s.issue({tokenHash:"h",proofHash:"p",subject:"123",authDate:now});assert.equal(await s.read("h"),"123");await s.revoke("h");assert.deepEqual(calls,[[SESSION_SQL.issue,["h","p","123",now]],[SESSION_SQL.read,["h"]],[SESSION_SQL.revoke,["h"]]]);});
test("session-enabled API rejects raw Telegram proof on character routes",async()=>{const {service:s}=setup();const origin="https://preview.example";const api=createCharacterApi({sessionService:s,allowedOrigins:[origin],rateLimit:async()=>true,service:createCharacterService({verifyTelegram:async()=>{throw Error("must not call");},verifyWeb:async()=>{throw Error("invalid_credentials");},verifyTelegramSession:s.verify,store:{read:async ids=>{assert.equal(ids.subject,"123");return null;},register:async()=>{}}})});const call=async(path,body)=>api(new Request("https://api.example/v1/"+path,{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify(body)}),{rateKey:"ci"});
 const login=await call("session/login",{proof:signed()});assert.equal(login.status,200);const {session}=await login.json();
 assert.equal((await call("character/read",{provider:"telegram",proof:signed()})).status,400);
 assert.equal((await call("character/read",{provider:"telegram_session",proof:session.token})).status,200);
 assert.equal((await call("session/login",{proof:signed()})).status,409);
 assert.equal((await call("session/logout",{proof:session.token})).status,200);
 assert.equal((await call("character/read",{provider:"telegram_session",proof:session.token})).status,401);
});
