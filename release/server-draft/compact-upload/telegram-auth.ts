const enc=new TextEncoder();
export async function verifyTelegramIdentity(raw:string,token:string,now=Math.floor(Date.now()/1000)){
 if(!token||!raw||raw.length>16384)throw Error("unauthorized");
 const params=new URLSearchParams(raw);
 const seen=new Set<string>();
 for(const [key] of params){if(seen.has(key))throw Error("unauthorized");seen.add(key);}
 const hash=params.get("hash"),date=params.get("auth_date");
 if(!hash||!/^[a-f0-9]{64}$/.test(hash)||!date||!/^\d{1,12}$/.test(date))throw Error("unauthorized");
 const age=now-Number(date);
 if(age>900||age< -60)throw Error("unauthorized");
 params.delete("hash");
 const check=[...params.entries()].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([k,v])=>k+"="+v).join("\n");
 const root=await crypto.subtle.importKey("raw",enc.encode("WebAppData"),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 const secret=await crypto.subtle.sign("HMAC",root,enc.encode(token));
 const key=await crypto.subtle.importKey("raw",secret,{name:"HMAC",hash:"SHA-256"},false,["verify"]);
 const signature=Uint8Array.from(hash.match(/../g)!,x=>parseInt(x,16));
 if(!await crypto.subtle.verify("HMAC",key,signature,enc.encode(check)))throw Error("unauthorized");
 const user=JSON.parse(params.get("user")??"null");
 if(!user||!Number.isSafeInteger(user.id)||user.id<=0)throw Error("unauthorized");
 return user.id as number;
}
