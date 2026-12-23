import test from "node:test";
import assert from "node:assert/strict";
import {createTelegramSessionClient} from "../../release/clan-empire-preview/telegram-session-client.mjs";
const token="A".repeat(43),proof="auth_date=1&hash="+"a".repeat(64),now=1000000;
const response=(body,status=200)=>new Response(JSON.stringify(body),{status});
const session={token,expiresAt:new Date(now+10000).toISOString()};
const make=(fetchImpl,extra={})=>createTelegramSessionClient({apiOrigin:"https://api.example",getTelegramProof:async()=>proof,now:()=>now,fetchImpl,...extra});
test("login coalesces, sends proof only once, then returns memory-only credentials",async()=>{const calls=[];const c=make(async(url,opts)=>{calls.push([url,opts]);return response({session});});assert.equal(c.getCredentials(),null);await Promise.all([c.login(),c.login()]);await c.login();assert.deepEqual(c.getCredentials(),{provider:"telegram_session",proof:token});assert.equal(calls.length,1);assert.equal(calls[0][0],"https://api.example/v1/session/login");assert.deepEqual(JSON.parse(calls[0][1].body),{proof});assert.equal(calls[0][1].credentials,"omit");assert.equal(calls[0][1].redirect,"error");});
test("logout clears immediately, even when server unavailable",async()=>{const c=make(async(url)=>url.endsWith("login")?response({session}):response({},503));await c.login();const p=c.logout();assert.equal(c.getCredentials(),null);await assert.rejects(p,/service_unavailable/);await assert.rejects(c.login(),/authentication_required/);});
test("expired token not returned and same proof cannot be reused",async()=>{let clock=now;const c=make(async()=>response({session}),{now:()=>clock});await c.login();clock+=10000;assert.equal(c.getCredentials(),null);await assert.rejects(c.login(),/authentication_required/);});
test("lost login response does not trigger replay",async()=>{let n=0;const c=make(async()=>{n++;throw Error("network");});await assert.rejects(c.login(),/service_unavailable/);await assert.rejects(c.login(),/authentication_required/);assert.equal(n,1);});
test("late login after logout is revoked and never restored",async()=>{let resolve,started;const ready=new Promise(r=>started=r);const calls=[];const c=make(async(url,opts)=>{calls.push([url,JSON.parse(opts.body)]);if(url.endsWith("login")){started();return new Promise(r=>resolve=r);}return response({ok:true});});const p=c.login();await ready;await c.logout();resolve(response({session}));await assert.rejects(p,/authentication_required/);assert.equal(c.getCredentials(),null);assert.deepEqual(calls[1],["https://api.example/v1/session/logout",{proof:token}]);});
test("malformed response and expired session rejected",async()=>{for(const bad of [{token:"bad",expiresAt:session.expiresAt},{token,expiresAt:"bad"},{token,expiresAt:new Date(now).toISOString()}]){const c=make(async()=>response({session:bad}));await assert.rejects(c.login(),/invalid_response/);assert.equal(c.getCredentials(),null);}});


test("explicit pre-auth HTTP 429 allows manual login retry, but successful proof remains single-use",async()=>{
 let calls=0;
 const c=make(async(url)=>{
  calls++;
  if(url.endsWith("/logout"))return response({ok:true});
  if(calls===1)return response({error:"rate_limited"},429);
  return response({session});
 });
 await assert.rejects(c.login(),/rate_limited/);
 assert.equal(c.getCredentials(),null);
 assert.equal(calls,1);
 await c.login();
 assert.equal(c.getCredentials().proof,token);
 assert.equal(calls,2);
 await c.logout();
 await assert.rejects(c.login(),/authentication_required/);
 assert.equal(calls,3);
});

test("late 429 after logout cannot reopen the cancelled login proof",async()=>{
 const started=Promise.withResolvers(),reply=Promise.withResolvers();
 let calls=0;
 const c=make(async()=>{calls++;started.resolve();return reply.promise;});
 const login=c.login();
 await started.promise;
 await c.logout();
 reply.resolve(response({error:"rate_limited"},429));
 await assert.rejects(login,/rate_limited/);
 await assert.rejects(c.login(),/authentication_required/);
 assert.equal(calls,1);
});
