// Server-only Telegram Mini App verification; no HTTP endpoint or session issuance.
// Never log initData or bot tokens. nowSeconds and maxAgeSeconds are server-owned.
import {createHmac,timingSafeEqual} from "node:crypto";
import {Buffer} from "node:buffer";
const fail=()=>{throw new Error("invalid_telegram_credentials");};
function decode(s){try{return decodeURIComponent(s.replace(/\+/g," "));}catch{fail();}}
export function verifyTelegramInitData(initData,botToken,{nowSeconds=Math.floor(Date.now()/1000),maxAgeSeconds=300,futureSkewSeconds=30}={}){
  if(typeof botToken!=="string"||!botToken||!Number.isSafeInteger(nowSeconds)||nowSeconds<0||
    !Number.isSafeInteger(maxAgeSeconds)||maxAgeSeconds<1||maxAgeSeconds>3600||
    !Number.isSafeInteger(futureSkewSeconds)||futureSkewSeconds<0||futureSkewSeconds>60)throw new Error("invalid_server_configuration");
  if(typeof initData!=="string"||initData.length===0||initData.length>16384)fail();
  const fields=new Map();
  for(const entry of initData.split("&")){
    const at=entry.indexOf("=");
    if(at<1)fail();
    const key=decode(entry.slice(0,at)),value=decode(entry.slice(at+1));
    if(!/^[a-zA-Z0-9_]+$/.test(key)||fields.has(key)||/[\r\n\0]/.test(value))fail();
    fields.set(key,value);
  }
  const hash=fields.get("hash");
  if(!hash||!/^[a-f0-9]{64}$/.test(hash))fail();
  fields.delete("hash");
  const check=[...fields.keys()].sort().map(k=>k+"="+fields.get(k)).join("\n");
  const secret=createHmac("sha256","WebAppData").update(botToken,"utf8").digest();
  const expected=createHmac("sha256",secret).update(check,"utf8").digest();
  if(!timingSafeEqual(expected,Buffer.from(hash,"hex")))fail();
  const authDate=fields.get("auth_date");
  if(!authDate||!/^[1-9][0-9]{0,15}$/.test(authDate))fail();
  const issued=Number(authDate);
  if(!Number.isSafeInteger(issued)||issued>nowSeconds+futureSkewSeconds||nowSeconds-issued>maxAgeSeconds)fail();
  let user;
  try{user=JSON.parse(fields.get("user")??"null");}catch{fail();}
  if(!user||typeof user!=="object"||Array.isArray(user)||!Number.isSafeInteger(user.id)||user.id<1||user.id>4503599627370495||user.is_bot===true)fail();
  return Object.freeze({provider:"telegram",subject:String(user.id),issuedAt:issued});
}
