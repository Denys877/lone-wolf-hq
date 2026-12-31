import test from "node:test";
import assert from "node:assert/strict";
import {createHmac,randomUUID,createHash} from "node:crypto";
import {renderRuntimeConfig,verifyTestBot,auditRenderRuntime,createRenderAlphaIngress} from "./render-alpha-runtime.mjs";
import {RENDER_ORIGIN,RENDER_DB_HOST} from "./render-alpha-install.mjs";
import {SESSION_SQL} from "./telegram-session.mjs";
const token="123456789:"+ "a".repeat(35),origin=RENDER_ORIGIN,ids=["12345678901","12345678902"],session="b".repeat(43),second="c".repeat(43);
const env={RENDER:"true",IS_PULL_REQUEST:"false",RENDER_SERVICE_ID:"srv-dcmirim8bjmc738e5un0",RENDER_SERVICE_TYPE:"web",RENDER_EXTERNAL_URL:origin,RENDER_GIT_BRANCH:"feature/clan-empire-v0.1",RENDER_GIT_REPO_SLUG:"Denys877/lone-wolf-hq",PORT:"10000",ALPHA_ENABLE_GAME:"ENABLE_CLOSED_ALPHA",ALPHA_RUNTIME_PASSWORD:"x".repeat(32),ALPHA_RATE_SECRET:"z".repeat(32),ALPHA_BOT_TOKEN:token,ALPHA_ALLOWED_TELEGRAM_IDS:ids.join(",")};
const digest=s=>createHash("sha256").update(s).digest("hex");
function proof(id){
 const fields={auth_date:String(Math.floor(Date.now()/1000)),query_id:randomUUID(),user:JSON.stringify({id:Number(id),first_name:"CI"})};
 const check=Object.keys(fields).sort().map(k=>k+"="+fields[k]).join("\n");
 return new URLSearchParams({...fields,hash:createHmac("sha256",createHmac("sha256","WebAppData").update(token).digest()).update(check).digest("hex")}).toString();
}
test("runtime is explicitly enabled, exact service, dedicated non-owner DB, maximum fifty IDs and separate secrets",()=>{
 const c=renderRuntimeConfig(env);
 assert.equal(c.db.host,RENDER_DB_HOST);assert.equal(c.db.username,"render_alpha_login");assert.equal(c.db.database,"empire_alpha_test");assert.equal(c.db.ssl,"require");
 assert.equal(c.launch.allowSubject(ids[0]),true);assert.equal(c.launch.allowSubject("12345678903"),false);
 const fifty=Array.from({length:50},(_,i)=>String(i+1));
 const wide=renderRuntimeConfig({...env,ALPHA_ALLOWED_TELEGRAM_IDS:fifty.join(","),ALPHA_BLOCKED_TELEGRAM_IDS:"7, 99"});
 assert.deepEqual(["1","7","50","99"].map(wide.launch.allowSubject),[true,false,true,false]);
 assert.throws(()=>renderRuntimeConfig({...env,ALPHA_BLOCKED_TELEGRAM_IDS:"7;8"}),/invalid_testers/);
 for(const bad of [{ALPHA_OWNER_INTERNAL_URL:""},{ALPHA_PROVISION_CONFIRM:""},{ALPHA_POTIONS_UPGRADE_CONFIRM:""},{DATABASE_URL:""},{SUPABASE_URL:""},{BOT_TOKEN:""},{ALPHA_ENABLE_GAME:""},{ALPHA_RATE_SECRET:env.ALPHA_RUNTIME_PASSWORD},{ALPHA_ALLOWED_TELEGRAM_IDS:""},{ALPHA_ALLOWED_TELEGRAM_IDS:ids[0]+","+ids[0]},{ALPHA_ALLOWED_TELEGRAM_IDS:"4503599627370496"},{ALPHA_ALLOWED_TELEGRAM_IDS:Array.from({length:51},(_,i)=>String(i+1)).join(",")},{ALPHA_BOT_TOKEN:"wrong"},{RENDER_GIT_BRANCH:"main"},{RENDER_SERVICE_ID:"wrong"}])assert.throws(()=>renderRuntimeConfig({...env,...bad}));
});
test("bot identity confirmed through fixed Telegram endpoint; wrong bot and network errors redacted",async()=>{
 const good={ok:true,result:{is_bot:true,id:123456789,username:"LoneWolfClanEmpireTestBot"}};
 await verifyTestBot(token,async(url,o)=>{assert.equal(url,"https://api.telegram.org/bot"+token+"/getMe");assert.equal(o.redirect,"error");return Response.json(good);});
 for(const r of [{...good,result:{...good.result,username:"HQBot"}},{...good,result:{...good.result,id:123456780}},{...good,ok:false}])await assert.rejects(verifyTestBot(token,async()=>Response.json(r)),{message:"test_bot_unverified"});
 let calls=0;const waits=[],wait=async ms=>{waits.push(ms);},ask=(...answers)=>{calls=0;waits.length=0;return verifyTestBot(token,async()=>{const a=answers[Math.min(calls++,answers.length-1)];if(a===null)throw Error(token);return a();},wait);};
 const ok=()=>Response.json(good),busy=()=>new Response("",{status:502}),many=()=>new Response("",{status:429}),broken=()=>new Response("<html>"),denied=()=>Response.json({ok:false},{status:401});
 // Silence is asked again, four times in all, and the token never gets into the error.
 await assert.rejects(ask(null),{message:"test_bot_unverified"});assert.deepEqual([calls,waits],[4,[1000,2000,4000]]);
 await ask(null,busy,many,ok);assert.equal(calls,4);await ask(broken,ok);assert.equal(calls,2);
 // A clear no is final.
 await assert.rejects(ask(denied,ok),{message:"test_bot_unverified"});assert.equal(calls,1);
 await assert.rejects(ask(()=>Response.json({...good,result:{...good.result,username:"HQBot"}}),ok),{message:"test_bot_unverified"});assert.equal(calls,1);
});
test("runtime checks read-only role and catalog, refuses TLS/role/grant/HQ changes",async()=>{
 const role={login:"render_alpha_login",role:"render_alpha_login",db:"empire_alpha_test",rolcanlogin:true,rolsuper:false,rolinherit:false,rolcreaterole:false,rolcreatedb:false,rolreplication:false,rolbypassrls:false};
 const catalog={version:170012,tls:true,expected_memberships:10,memberships:10,tables:29,clan_tables:0,friend_tables:0,invite_tables:0,fire_tables:0,fort_tables:0,market_tables:0,district_tables:0,npc_tables:0,private_snapshot:1,other_memberships:0,foreign_schemas:0,foreign_extensions:0,foreign_servers:0,public_objects:0,public_functions:0,missing_rls:0,direct_grants:0,direct_schema_grants:0};
 const sql=(a,b)=>({begin:fn=>{let i=0;return fn({unsafe:async s=>{i++;if(i===1)assert.equal(s,"set transaction read only");return i===3?[a]:i===4?[b]:[];}});}});
 assert.equal(await auditRenderRuntime(sql(role,catalog)),true);
 assert.equal(await auditRenderRuntime(sql(role,{...catalog,tables:33,clan_tables:3,friend_tables:1})),true);assert.equal(await auditRenderRuntime(sql(role,{...catalog,tables:34,clan_tables:3,friend_tables:1,invite_tables:1})),true);assert.equal(await auditRenderRuntime(sql(role,{...catalog,tables:35,clan_tables:3,friend_tables:1,invite_tables:2})),true);assert.equal(await auditRenderRuntime(sql(role,{...catalog,tables:37,clan_tables:3,friend_tables:1,invite_tables:2,fire_tables:2})),true);assert.equal(await auditRenderRuntime(sql(role,{...catalog,tables:38,clan_tables:3,friend_tables:1,invite_tables:2,fire_tables:2,fort_tables:1})),true);
 assert.equal(await auditRenderRuntime(sql(role,{...catalog,tables:44,clan_tables:6,friend_tables:1,invite_tables:2,fire_tables:2,fort_tables:1,district_tables:3})),true);
 assert.equal(await auditRenderRuntime(sql(role,{...catalog,tables:45,market_tables:1,clan_tables:6,friend_tables:1,invite_tables:2,fire_tables:2,fort_tables:1,district_tables:3})),true);
 const whole={...catalog,market_tables:1,clan_tables:6,friend_tables:1,invite_tables:2,fire_tables:2,fort_tables:1,district_tables:3};
 assert.equal(await auditRenderRuntime(sql(role,{...whole,tables:50,npc_tables:5})),true);await assert.rejects(auditRenderRuntime(sql(role,{...whole,tables:49,npc_tables:4})),/runtime_audit_failed/);
 await assert.rejects(auditRenderRuntime(sql(role,{...catalog,tables:33,clan_tables:3})),/runtime_audit_failed/);
 for(const k of ["other_memberships","foreign_schemas","foreign_extensions","foreign_servers","public_objects","public_functions","missing_rls","direct_grants","direct_schema_grants"])await assert.rejects(auditRenderRuntime(sql(role,{...catalog,[k]:1})),/runtime_audit_failed/);
 await assert.rejects(auditRenderRuntime(sql({...role,rolsuper:true},catalog)),/runtime_audit_failed/);
 await assert.rejects(auditRenderRuntime(sql(role,{...catalog,tls:false})),/runtime_audit_failed/);
});
const req=(path,proof,headers={})=>new Request(origin+"/v1/"+path,{method:"POST",headers:{origin,"Content-Type":"application/json",...headers},body:JSON.stringify({proof})});
test("forged/outside proofs never reach DB/handler, login and separate sessions attribute only verified subjects",async()=>{
 const keys=[],lookups=[];let revoked=false;
 const ingress=createRenderAlphaIngress({origin,botToken:token,allowSubject:s=>ids.includes(s),roleQuery:async(role,sql,p)=>{assert.equal(role,"clan_empire_runtime");assert.equal(sql,SESSION_SQL.read);lookups.push(p[0]);return {rows:[{subject:p[0]===digest(second)?ids[1]:null}]};},handle:async(r,c)=>{keys.push(c.rateKey);const p=await r.json();return r.url.endsWith("/login")?Response.json({session:{token:session}}):p.proof===session&&revoked?Response.json({}, {status:401}):Response.json({ok:true});}});
 const outside=await ingress(req("session/login",proof("12345678903")));
 assert.equal(outside.status,401);assert.deepEqual(await outside.json(),{error:"invalid_credentials",reason:"INVITE"});
 assert.equal((await (await ingress(req("session/login",proof("12345678903")+"x"))).json()).reason,undefined);
 assert.equal((await ingress(req("session/login",proof(ids[0])+"x"))).status,401);
 assert.equal((await ingress(req("snapshot/read-v2","invalid"))).status,401);
 assert.equal(keys.length,0);assert.equal(lookups.length,0);
 assert.equal((await ingress(req("session/login",proof(ids[0])))).status,200);
 assert.equal((await ingress(req("snapshot/read-v2",session,{"X-Forwarded-For":"spoof"}))).status,200);
 assert.equal((await ingress(req("snapshot/read-v2",second))).status,200);
 assert.deepEqual(keys,[...Array(2).fill("telegram:"+ids[0]),"telegram:"+ids[1]]);
 assert.deepEqual(lookups,[digest(second)]);
 revoked=true;
 assert.equal((await ingress(req("snapshot/read-v2",session))).status,401);
 assert.equal((await ingress(req("snapshot/read-v2",session))).status,401);
 assert.deepEqual(lookups,[digest(second),digest(session)]);
});
test("unknown-token floods are bounded; verified logins and newly issued sessions still work",async()=>{
 let n=0,calls=0,time=0;
 const ingress=createRenderAlphaIngress({origin,botToken:token,allowSubject:s=>ids.includes(s),now:()=>time,roleQuery:async()=>{n++;return {rows:[{subject:null}]};},handle:async()=>{calls++;return Response.json({session:{token:session}});}});
 for(let i=0;i<2000;i++)assert.equal((await ingress(req("snapshot/read-v2",i.toString(36).padStart(43,"a")))).status,401);
 assert.equal((await ingress(req("snapshot/read-v2",second))).status,429);assert.equal(n,2000);assert.equal(calls,0);
 assert.equal((await ingress(req("session/login",proof(ids[0])))).status,200);
 assert.equal((await ingress(req("snapshot/read-v2",session))).status,200);
 time=60000;assert.equal((await ingress(req("snapshot/read-v2",second))).status,401);assert.equal(n,2001);
});
