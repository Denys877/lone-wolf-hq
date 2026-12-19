// Exercises the generated staging frontend with synthetic network responses only.
import assert from "node:assert/strict";
import {readFileSync,statSync} from "node:fs";
import {resolve,extname,sep} from "node:path";
import {pathToFileURL} from "node:url";
import {createServer} from "node:http";
const {chromium,webkit}=await import(pathToFileURL(process.env.LW_PLAYWRIGHT_MODULE).href);
const root=resolve(process.argv[2]);
const mime={".html":"text/html",".js":"text/javascript",".css":"text/css"};
const server=createServer((req,res)=>{
 const path=resolve(root,"."+new URL(req.url,"http://localhost").pathname.replace(/\/$/,"/index.html"));
 try{if(!path.startsWith(root+sep)||!statSync(path).isFile())throw Error();res.writeHead(200,{"Content-Type":mime[extname(path)]||"application/octet-stream"});res.end(readFileSync(path));}catch{res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const origin="http://127.0.0.1:"+server.address().port,staging="https://muuljcthjwwcmahyryry.supabase.co";
// Poll via separate browser evaluations; waitForFunction internally uses eval, blocked by the QA CSP.
async function waitForState(page,expectedBalance,expectedTreasury){
 const end=Date.now()+15000;
 while(Date.now()<end){
  const state=await page.evaluate(()=>[window.lwEstateBalance?.(),window.lwEstateTreasury?.()?.balance]);
  if(state[0]===expectedBalance&&state[1]===expectedTreasury)return;
  await new Promise(r=>setTimeout(r,100));
 }
 throw Error("Expected wallet/treasury state not reached: "+expectedBalance+"/"+expectedTreasury);
}
const ids=["alpha-throne","fang-barracks","hunters-den","pack-treasury","fang-forge","watchtower","wolf-supplies","brotherhood-hall"];
try{
 for(const [engine,type] of [["chromium",chromium],["webkit",webkit]]){
  const browser=await type.launch({headless:true});
  try{
   const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
   const seen=[],unexpected=[];let balance=100,treasury=0;
   const snapshot=()=>({fang_balance:balance,levels:Object.fromEntries(ids.map(id=>[id,1])),costs:ids.map(building_id=>({building_id,target_level:2,cost:30})),can_upgrade:false,can_spend_treasury:false,treasury:{enabled:true,balance:treasury,contributed:treasury},cosmetics:{enabled:true,catalog:[],owned:[],equipped:{}}});
   await page.route("**/*",async route=>{
    const req=route.request(),u=new URL(req.url());
    if(u.origin===origin)return route.continue();
    if(u.href==="https://telegram.org/js/telegram-web-app.js")return route.fulfill({contentType:"text/javascript",body:'window.Telegram={WebApp:{initData:"user="+encodeURIComponent(JSON.stringify({id:900000001})),platform:"qa",ready(){}}};'});
    if(u.origin!==staging){unexpected.push(u.origin);return route.abort();}
    const slug=u.pathname.split("/").pop();
    seen.push(slug);
    const headers={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"*","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json"};
    if(req.method()==="OPTIONS")return route.fulfill({status:204,headers});
    if(slug==="multi-session-api")return route.fulfill({headers,body:JSON.stringify({allowed:true})});
    if(slug==="estate-read")return route.fulfill({headers,body:JSON.stringify({ok:true,snapshot:snapshot()})});
    if(slug==="estate-treasury"){
     const body=req.postDataJSON();assert.equal(body.action,"contribute");assert.equal(body.amount,100);assert.match(body.event,/^[0-9a-f-]{36}$/);balance-=100;treasury+=100;
     return route.fulfill({headers,body:JSON.stringify({ok:true,applied:true})});
    }
    unexpected.push(slug);return route.abort();
   });
   page.on("dialog",d=>d.accept());
   await page.goto(origin+"/");
   await waitForState(page,100,0);
   assert.equal(await page.locator(".lw-estate-card").count(),8);
   await page.getByRole("button",{name:"Отдать всё",exact:true}).click();
   await waitForState(page,0,100);
   await page.reload();
   await waitForState(page,0,100);
   const keys=await page.evaluate(()=>Object.keys(localStorage));
   assert.ok(keys.includes("lw.qa.multi.session.v1"));
   assert.ok(!keys.includes("lw.multi.session.v1"));
   assert.ok(seen.includes("estate-read")&&seen.includes("estate-treasury")&&seen.includes("multi-session-api"));
   assert.deepEqual(unexpected,[]);
   console.log("PASS",engine,"staging client, contribute all, reload, isolated storage");
  }finally{await browser.close();}
 }
}finally{await new Promise(r=>server.close(r));}
