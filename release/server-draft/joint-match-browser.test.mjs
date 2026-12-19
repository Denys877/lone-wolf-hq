import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const {chromium,webkit}=await import(process.env.LW_PLAYWRIGHT_MODULE);
const single=readFileSync(new URL("../../js/mlbb-matches.js",import.meta.url),"utf8");
const compact=readFileSync(new URL("../../js/mlbb-compact-form.js",import.meta.url),"utf8");
const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aZ1sAAAAASUVORK5CYII=","base64");
const screenshot={name:"qa.png",mimeType:"image/png",buffer:png};
for(const [engine,browserType] of [["chromium",chromium],["webkit",webkit]]){
 const browser=await browserType.launch({headless:true});
 try{
  for(const lang of ["ru","uk","en"]){
   const page=await browser.newPage({viewport:{width:375,height:812}});
   try{
    await page.route("**/*",route=>route.abort());
    await page.setContent('<html lang="'+lang+'"><body><div id="single"></div><div id="compact"></div></body></html>');
    await page.addScriptTag({content:single});await page.addScriptTag({content:compact});
    await page.evaluate(()=>{
     window.sent=[];window.rejectCompact=false;
     window.fetch=async(url,init)=>{
      if(!url.startsWith("https://muuljcthjwwcmahyryry.supabase.co/functions/v1/")||!url.endsWith("-joint-test"))throw Error("unexpected network target");
      window.sent.push({url,metadata:JSON.parse(decodeURIComponent(init.headers["x-match-data"])),bytes:init.body.size});
      if(window.rejectCompact&&url.includes("compact"))return {ok:false,status:422,json:async()=>({ok:false})};
      return {ok:true,status:201,json:async()=>({ok:true,match_id:"qa-id",status:"pending"})};
     };
     const config={publicJwt:"fixture",initData:"fixture"};
     lwMountMatchForm(document.getElementById("single"),{...config,endpoint:"https://muuljcthjwwcmahyryry.supabase.co/functions/v1/mlbb-upload-release9-joint-test"});
     lwMountHistoryForm(document.getElementById("compact"),{...config,endpoint:"https://muuljcthjwwcmahyryry.supabase.co/functions/v1/mlbb-compact-upload-joint-test"});
    });
    const sf=page.locator("#single form"),cf=page.locator("#compact form");
    const sj=sf.locator('input[type="checkbox"]').first(),cj=cf.locator('input[type="checkbox"]');
    assert.equal(await sj.isChecked(),false);assert.equal(await cj.isChecked(),false);
    assert.match(await sj.locator("..").innerText(),lang==="en"?/Played with clan/:lang==="uk"?/сокланівцями/:/соклановцами/);
    assert.match(await cj.locator("..").innerText(),lang==="en"?/joint match/:lang==="uk"?/спільний матч/:/совместный матч/);
    await sj.check();await sf.locator('input[type="file"]').setInputFiles(screenshot);assert.equal(await sj.isChecked(),false);
    await sf.locator('input[type="text"]').fill("12345");await sf.locator("select").selectOption("win",{force:true});await sj.check();
    await sf.locator('button[type="submit"]').click();await page.waitForFunction(()=>window.sent.length===1);
    await page.waitForFunction(()=>!document.querySelector('#single form input[type="checkbox"]').checked);
    const s=await page.evaluate(()=>window.sent[0]);assert.equal(s.metadata.joint_match,true);assert.equal(s.metadata.win,true);assert.equal(s.bytes,png.length);
    await cf.locator('input[type="file"]').setInputFiles(screenshot);await cf.locator('input[type="number"]').nth(0).fill("3");await cf.locator('input[type="number"]').nth(1).fill("2");await cj.check();
    await page.evaluate(()=>window.rejectCompact=true);await cf.locator('button[type="submit"]').click();await page.waitForFunction(()=>window.sent.length===2);assert.equal(await cj.isChecked(),true);
    await page.evaluate(()=>window.rejectCompact=false);await cf.locator('button[type="submit"]').click();await page.waitForFunction(()=>window.sent.length===3);
    await page.waitForFunction(()=>!document.querySelector('#compact form input[type="checkbox"]').checked);
    const c=await page.evaluate(()=>window.sent.slice(1));assert.deepEqual(c.map(x=>x.metadata),[{wins:3,losses:2,mvp:0,joint_match:true},{wins:3,losses:2,mvp:0,joint_match:true}]);assert.equal(c[0].bytes,png.length);
    await cf.locator('input[type="file"]').setInputFiles(screenshot);await cf.locator('input[type="number"]').nth(0).fill("1");await cf.locator('input[type="number"]').nth(1).fill("4");await cf.locator('button[type="submit"]').click();await page.waitForFunction(()=>window.sent.length===4);assert.equal(await page.evaluate(()=>window.sent[3].metadata.joint_match),false);
    console.log("PASS",engine,lang,"both forms, screenshot replacement, retry, reset, true/false metadata; no live network");
   }finally{await page.close();}
  }
 }finally{await browser.close();}
}
