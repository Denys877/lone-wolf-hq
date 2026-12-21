// Trusted server. Store only SHA-256 token hashes and verified Telegram proof hashes.
import {randomBytes,createHash} from "node:crypto";
import {verifyTelegramInitData} from "./telegram-auth.mjs";
const hash=s=>createHash("sha256").update(s,"utf8").digest("hex");
const tokenPattern=/^[A-Za-z0-9_-]{43}$/;
const fail=()=>{throw Error("invalid_credentials");};
export function createTelegramSessionService({botToken,store,allowSubject=()=>true,nowSeconds=()=>Math.floor(Date.now()/1000)}){
 if(typeof allowSubject!=="function"||typeof botToken!=="string"||!botToken||typeof store?.issue!=="function"||typeof store?.read!=="function"||typeof store?.revoke!=="function")throw Error("invalid_server_configuration");
 return Object.freeze({
  async login(proof){
   const verified=verifyTelegramInitData(proof,botToken,{nowSeconds:nowSeconds(),maxAgeSeconds:300,futureSkewSeconds:30});
   if(await allowSubject(verified.subject)!==true)fail();
   // The verified HMAC is canonical even if form fields are reordered/re-encoded.
   const proofHash=new URLSearchParams(proof).get("hash");
   const token=randomBytes(32).toString("base64url");
   const expiresAt=await store.issue({tokenHash:hash(token),proofHash,subject:verified.subject,authDate:verified.issuedAt});
   if(!expiresAt)throw Error("session_unavailable");
   return {token,expiresAt};
  },
  async verify(token){
   if(typeof token!=="string"||!tokenPattern.test(token))fail();
   const subject=await store.read(hash(token));
   if(typeof subject!=="string"||!/^[1-9][0-9]{0,15}$/.test(subject)||Number(subject)>4503599627370495)fail();
   if(await allowSubject(subject)!==true)fail();
   return {provider:"telegram",subject};
  },
  async logout(token){
   if(typeof token!=="string"||!tokenPattern.test(token))fail();
   await store.revoke(hash(token));
  }
 });
}
export const SESSION_SQL=Object.freeze({
 issue:"select clan_empire.issue_telegram_session($1::text,$2::text,$3::text,$4::bigint) as expires_at",
 read:"select clan_empire.read_telegram_session($1::text) as subject",
 revoke:"select clan_empire.revoke_telegram_session($1::text)"
});
export function createTelegramSessionStore(query){
 if(typeof query!=="function")throw Error("invalid_server_configuration");
 const one=async(sql,params)=>{const r=await query(sql,params);if(r?.rows?.length!==1)throw Error("invalid_database_response");return r.rows[0];};
 return Object.freeze({
  async issue(p){const r=await one(SESSION_SQL.issue,[p.tokenHash,p.proofHash,p.subject,p.authDate]);return r.expires_at==null?null:new Date(r.expires_at).toISOString();},
  async read(h){return (await one(SESSION_SQL.read,[h])).subject;},
  async revoke(h){await one(SESSION_SQL.revoke,[h]);}
 });
}
