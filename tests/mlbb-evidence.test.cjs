// Run with: node --test tests/mlbb-evidence.test.cjs
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),vm=require("node:vm");
const source=fs.readFileSync(require("node:path").join(__dirname,"../js/mlbb-evidence.js"),"utf8");
const compact=fs.readFileSync(require("node:path").join(__dirname,"../js/mlbb-compact-form.js"),"utf8");
const samples=[
 ["image/jpeg",[255,216,255,224,0,8,1,2,3,4,255,217]],
 ["image/png",[137,80,78,71,13,10,26,10,0,0,0,0]],
 ["image/webp",[82,73,70,70,4,0,0,0,87,69,66,80]]
];
// These are signature fixtures, not decodable pictures. Full validation remains server-side.
function make(bytes,type="",mode="modern"){
 const data=Uint8Array.from(bytes).buffer;
 const file={size:data.byteLength,type,name:"1000012282.jpg",data};
 if(mode==="modern")file.arrayBuffer=async()=>data;
 if(mode==="reject")file.arrayBuffer=async()=>{throw Error("unsupported");};
 return file;
}
function setup(){
 class Reader{readAsArrayBuffer(f){this.result=f.data;this.onload();}abort(){}}
 const context=vm.createContext({ArrayBuffer,Uint8Array,Number,FileReader:Reader,setTimeout,clearTimeout,AbortController,window:{Telegram:{WebApp:{initData:"signed-test"}}}});
 vm.runInContext(source+"\n"+compact,context);
 return context;
}
test("canonical MIME, original bytes, Android metadata variants",async()=>{
 const ctx=setup();
 for(const [mime,bytes] of samples)for(const type of ["","application/octet-stream","image/jpg","image/jpeg",mime]){
  const f=make(bytes,type),r=await ctx.lwReadEvidence(f);
  assert.equal(r.mime,mime);assert.equal(r.bytes,f.data);
 }
});
test("FileReader fallback when arrayBuffer absent or rejects",async()=>{
 const ctx=setup();
 for(const mode of ["legacy","reject"]){const f=make(samples[0][1],"",mode);assert.equal((await ctx.lwReadEvidence(f)).bytes,f.data);}
});
test("reject unsupported signatures, short, oversized and inconsistent files",async()=>{
 const ctx=setup();
 await assert.rejects(ctx.lwReadEvidence(make(Array(12).fill(0),"image/jpeg")),/invalid_image_signature/);
 await assert.rejects(ctx.lwReadEvidence(make([255,216,255],"image/jpeg")),/invalid_size/);
 await assert.rejects(ctx.lwReadEvidence({size:5242881}),/invalid_size/);
 const f=make(samples[0][1]);f.size++;await assert.rejects(ctx.lwReadEvidence(f),/file_read_failed/);
});
test("compact submit sends exact bytes, canonical MIME, unchanged auth and data",async()=>{
 const ctx=setup(),f=make(samples[1][1],"image/jpeg");
 const data={wins:2,losses:3,mvp:0};
 const result=await ctx.lwCompactSubmit({endpoint:"mock",publicJwt:"anon"},f,data,async(url,opts)=>{
  assert.equal(url,"mock");assert.equal(opts.body,f.data);assert.equal(opts.headers["content-type"],"image/png");
  assert.equal(opts.headers["x-telegram-init-data"],"signed-test");
  assert.equal(opts.headers.authorization,"Bearer anon");assert.deepEqual(JSON.parse(decodeURIComponent(opts.headers["x-match-data"])),data);
  return {ok:true,json:async()=>({ok:true,id:"test"})};
 });
 assert.equal(result.id,"test");
});
test("compact server validation rejection is not retried or bypassed",async()=>{
 const ctx=setup();let calls=0;
 await assert.rejects(ctx.lwCompactSubmit({endpoint:"mock",publicJwt:"anon"},make(samples[0][1]),{wins:2,losses:3,mvp:0},async()=>{calls++;return {ok:false,status:422,json:async()=>({error:"invalid_image"})};}),/invalid_image/);
 assert.equal(calls,1);
});

test("single match submits original bytes and rejects unsupported signatures locally",async()=>{
 const ctx=setup();
 const match=fs.readFileSync(require("node:path").join(__dirname,"../js/mlbb-matches.js"),"utf8");
 const start=match.indexOf(' form.addEventListener("submit",async event=>{'),end=match.indexOf(' const historyButton=',start);
 assert.ok(start>=0&&end>start);
 // Isolate the actual submit handler without mounting the entire profile DOM.
 const build=new Function("lwReadEvidence","lwMatchFetch","lwNormalizeEvidence","file",`
 let sending=false,recognizing=false,submit,reset=0;
 const status={textContent:""},button={disabled:false};
 const fields={evidence:{files:[file]},battle:{value:"123"}};
 const form={addEventListener:(name,fn)=>submit=fn,checkValidity:()=>true,reset:()=>reset++};
 const tr=(a,b)=>a;
 const testConfig={endpoint:"https://ncbsueoengjrqeovushl.supabase.co/functions/v1/mlbb-upload-release9",publicJwt:"anon",initData:"signed-test"};
 const window={Telegram:{WebApp:{initData:"signed-test"}}},document={documentElement:{lang:"ru"}};
 const lwMatchPayload=()=>({battle_id:"123",hero:"UNKNOWN",kills:0,deaths:0,assists:0,win:true,mvp:false});
 const lwMatchAuthMessage=()=>null,api="mock",tg={initData:"signed-test"},LW_EVIDENCE_MAX=5242880;
 ${match.slice(start,end)}
 return async()=>{await submit({preventDefault(){}});return {status:status.textContent,reset,disabled:button.disabled};};
 `);
 const f=make(samples[2][1],"image/jpeg");let calls=0;
 const run=build(ctx.lwReadEvidence,async(url,opts)=>{
  calls++;assert.equal(opts.body,f.data);assert.equal(opts.headers["Content-Type"],"image/webp");
  assert.equal(opts.headers["x-telegram-init-data"],"signed-test");
  return {ok:true,status:201,json:async()=>({ok:true,match_id:"test",status:"pending"})};
 },async()=>{throw Error("unexpected conversion");},f);
 const result=await run();assert.equal(calls,1);assert.equal(result.reset,1);assert.equal(result.disabled,false);
 const bad=make(Array(12).fill(0),"image/jpeg");
 const invalid=build(ctx.lwReadEvidence,async()=>{throw Error("must not send");},async()=>{},bad);
 const rejected=await invalid();assert.match(rejected.status,/invalid_image_signature/);assert.equal(rejected.reset,0);assert.equal(rejected.disabled,false);
});
