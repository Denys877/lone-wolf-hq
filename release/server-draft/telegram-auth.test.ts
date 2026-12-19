import {verifyTelegramIdentity} from "./telegram-auth.ts";
const token="000000:test-only-token";
const now=1800000000;
const enc=new TextEncoder();
async function signed(fields:Record<string,string>,secret=token){
 const p=new URLSearchParams(fields);
 const check=[...p.entries()].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([k,v])=>k+"="+v).join("\n");
 const root=await crypto.subtle.importKey("raw",enc.encode("WebAppData"),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 const seed=await crypto.subtle.sign("HMAC",root,enc.encode(secret));
 const key=await crypto.subtle.importKey("raw",seed,{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 const hash=Array.from(new Uint8Array(await crypto.subtle.sign("HMAC",key,enc.encode(check))),x=>x.toString(16).padStart(2,"0")).join("");
 p.set("hash",hash);return p.toString();
}
const fields={auth_date:String(now),user:JSON.stringify({id:123,first_name:"Wolf"}),query_id:"test"};
async function denied(raw:string){let rejected=false;try{await verifyTelegramIdentity(raw,token,now);}catch{rejected=true;}if(!rejected)throw Error("forged or invalid identity accepted");}
Deno.test("valid Telegram HMAC returns verified identity",async()=>{if(await verifyTelegramIdentity(await signed(fields),token,now)!==123)throw Error("identity mismatch");});
Deno.test("changed identity and wrong token rejected",async()=>{
 const p=new URLSearchParams(await signed(fields));p.set("user",JSON.stringify({id:999}));await denied(p.toString());await denied(await signed(fields,"wrong-token"));
});
Deno.test("expired, future and duplicate fields rejected",async()=>{
 await denied(await signed({...fields,auth_date:String(now-901)}));await denied(await signed({...fields,auth_date:String(now+61)}));await denied((await signed(fields))+"&user=%7B%22id%22%3A123%7D");
});
Deno.test("invalid identity and oversized input rejected",async()=>{
 await denied(await signed({...fields,user:JSON.stringify({id:0})}));await denied(await signed({...fields,user:JSON.stringify({id:"123"})}));await denied("x".repeat(16385));
});
