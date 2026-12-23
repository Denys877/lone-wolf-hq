import test from "node:test";
import assert from "node:assert/strict";
import {createRequestWindow} from "./request-window.mjs";

const base="https://alpha.example.com/functions/v1/clan-empire-alpha/v1/";
test("only overlapping identical reads share a response, never separate identities or writes",async()=>{
 let calls=0;
 const {request}=createRequestWindow({now:Date.now,fetchImpl:async()=>Response.json({n:++calls})});
 const send=async(path,body="a")=>(await request(base+path,{body})).json();
 const values=await Promise.all([send("wallet/read"),send("wallet/read"),send("wallet/read","b")]);
 assert.deepEqual(values,[{n:1},{n:1},{n:2}]);
 await send("wallet/read");assert.equal(calls,3);
 await Promise.all([send("training/resolve"),send("training/resolve")]);
 assert.equal(calls,5);
});

test("in-flight reads on either side of a mutation are independent",async()=>{
 let calls=0;
 const gate=Promise.withResolvers();
 const {request}=createRequestWindow({now:Date.now,fetchImpl:async()=>{
  const n=++calls;
  if(n===1)await gate.promise;
  return Response.json({n});
 }});
 const send=path=>request(base+path,{body:"same"});
 const old=send("inventory/list");
 await send("inventory/change");
 const current=await send("inventory/list");
 gate.resolve();await old;
 assert.deepEqual(await current.json(),{n:3});
});

test("429 backs off reads and writes without deferring them, preserving explicit logout",async()=>{
 for(const [header,wait] of [["2",2],["bad",60],[null,60],["-1",60]]){
  let clock=100,calls=0;
  const {request,seconds}=createRequestWindow({now:()=>clock,fetchImpl:async()=>{
   if(++calls===1)return new Response(null,{status:429,headers:header?{"Retry-After":header}:{}});
   return Response.json({});
  }});
  const send=path=>request(base+path,{body:"test"});
  assert.equal((await send("wallet/read")).status,429);
  assert.equal(seconds(),wait);
  clock+=wait*1000-1;
  assert.equal((await send("training/resolve")).status,429);
  assert.equal((await send("wallet/read")).status,429);
  assert.equal(calls,1);
  assert.equal((await send("session/logout")).status,200);
  clock++;
  assert.equal(seconds(),0);
  assert.equal(calls,2);
  assert.equal((await send("wallet/read")).status,200);
 }
});
