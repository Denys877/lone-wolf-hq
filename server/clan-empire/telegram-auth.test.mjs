import test from "node:test";
import assert from "node:assert/strict";
import {createHmac} from "node:crypto";
import {verifyTelegramInitData as verify} from "./telegram-auth.mjs";
const token="123456:synthetic-test-secret",now=1800000000;
const opts={nowSeconds:now};
const user=JSON.stringify({id:123456789,first_name:"Волк + & = 🐺"});
function signed(overrides={},key=token){
  const fields={auth_date:String(now),user,query_id:"AA_TEST",signature:"synthetic-signature",...overrides};
  const check=Object.entries(fields).sort(([a],[b])=>a<b?-1:a>b?1:0).map(([k,v])=>k+"="+v).join("\n");
  const secret=createHmac("sha256","WebAppData").update(key).digest();
  return new URLSearchParams({...fields,hash:createHmac("sha256",secret).update(check).digest("hex")}).toString();
}
const reject=(s,options=opts)=>assert.throws(()=>verify(s,token,options),/invalid_telegram_credentials/);
test("valid signed identity with unicode and signature field",()=>assert.deepEqual(verify(signed(),token,opts),{provider:"telegram",subject:"123456789",issuedAt:now}));
test("field order does not affect validation",()=>assert.equal(verify(signed().split("&").reverse().join("&"),token,opts).subject,"123456789"));
test("tampered identity",()=>reject(signed().replace("123456789","123456788")));
test("wrong bot secret",()=>reject(signed({},"wrong-token")));
test("expired proof",()=>reject(signed({auth_date:String(now-301)})));
test("future proof",()=>reject(signed({auth_date:String(now+31)})));
test("valid freshness boundary",()=>assert.equal(verify(signed({auth_date:String(now-300)}),token,opts).issuedAt,now-300));
test("duplicate key",()=>reject(signed()+"&user="+encodeURIComponent(user)));
test("encoded duplicate key",()=>reject(signed()+"&%75ser="+encodeURIComponent(user)));
test("duplicate hash",()=>reject(signed()+"&hash="+"a".repeat(64)));
test("malformed encoding",()=>reject(signed()+"&extra=%ZZ"));
test("invalid UTF8",()=>reject(signed()+"&extra=%FF"));
test("missing hash",()=>reject(signed().split("&").filter(x=>!x.startsWith("hash=")).join("&")));
test("invalid hash",()=>reject(signed().replace(/hash=[a-f0-9]+/,"hash=bad")));
test("signed missing user ID",()=>reject(signed({user:"{}"})));
test("signed invalid JSON",()=>reject(signed({user:"{"})));
test("signed noncanonical ID",()=>reject(signed({user:'{"id":"123"}'})));
test("signed out-of-range ID",()=>reject(signed({user:'{"id":4503599627370496}'})));
test("signed bot ID",()=>reject(signed({user:'{"id":123,"is_bot":true}'})));
test("signed newline in field",()=>reject(signed({extra:"a\nb"})));
test("oversized request",()=>reject("x".repeat(16385)));
test("configuration cannot disable freshness",()=>assert.throws(()=>verify(signed(),token,{nowSeconds:now,maxAgeSeconds:999999}),/invalid_server_configuration/));

// Node and Deno must not rely on an implicit global Buffer for verification.
test("verification works without global Buffer",()=>{
 const original=globalThis.Buffer;
 const fields={auth_date:"1700000000",user:JSON.stringify({id:123})};
 const check=Object.keys(fields).sort().map(k=>k+"="+fields[k]).join("\n");
 const key=createHmac("sha256","WebAppData").update("buffer-test").digest();
 const data=new URLSearchParams({...fields,hash:createHmac("sha256",key).update(check).digest("hex")}).toString();
 try{globalThis.Buffer=undefined;assert.equal(verifyTelegramInitData(data,"buffer-test",{nowSeconds:1700000000}).subject,"123");}
 finally{globalThis.Buffer=original;}
});
