// Public, non-mutating smoke probes for the isolated hosted test project only.
import assert from "node:assert/strict";
const host="https://muuljcthjwwcmahyryry.supabase.co/functions/v1/";
const origin="https://denys877.github.io";
for(const slug of ["estate-read","estate-upgrade","estate-treasury","profile-cosmetics","fang-review"]){
 const url=host+slug;
 const pre=await fetch(url,{method:"OPTIONS",headers:{Origin:origin,"Access-Control-Request-Method":"POST","Access-Control-Request-Headers":"content-type,x-telegram-init-data,x-lw-session"},signal:AbortSignal.timeout(15000)});
 assert.equal(pre.status,204,slug+" preflight");
 assert.equal(pre.headers.get("access-control-allow-origin"),origin);
 assert.match(pre.headers.get("access-control-allow-methods")||"",/POST/i);
 for(const h of ["x-telegram-init-data","x-lw-session"])assert.ok((pre.headers.get("access-control-allow-headers")||"").toLowerCase().includes(h));
 const invalid=await fetch(url,{method:"POST",headers:{Origin:origin,"x-telegram-init-data":"invalid","x-lw-session":"a".repeat(64),...(slug==="estate-read"?{}:{"Content-Type":"application/json"})},...(slug==="estate-read"?{}:{body:"{}"}),signal:AbortSignal.timeout(15000)});
 const denied=await invalid.json();
 if(slug==="estate-read"&&invalid.status===400){
  // Hosted gateway may forward a bodyless POST as an empty stream; fail closed.
  assert.equal(denied.ok,false); console.log("NOTE",slug,"gateway/body validation rejected request before auth");
 }else{assert.equal(invalid.status,401,slug+" invalid Telegram auth");assert.equal(denied.ok,false); }
 const foreign=await fetch(url,{method:"OPTIONS",headers:{Origin:"https://invalid.example","Access-Control-Request-Method":"POST"},signal:AbortSignal.timeout(15000)});
 assert.equal(foreign.status,403,slug+" foreign origin");
 console.log("PASS",slug,"preflight, invalid auth, foreign origin");
}
