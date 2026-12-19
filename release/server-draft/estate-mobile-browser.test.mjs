// Real browser layout test using the production styles and actual economy renderers.
// Synthetic read models only; no Telegram account, live API or production writes.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
const {chromium,webkit}=await import(pathToFileURL(process.env.LW_PLAYWRIGHT_MODULE).href);
const repo=resolve(import.meta.dirname,"../..");
const index=readFileSync(resolve(repo,"index.html"),"utf8");
const styles=[...index.matchAll(/<style(?:\s[^>]*)?>([\s\S]*?)<\/style>/gi)].map(x=>x[1]).join("\n");
const css=[...index.matchAll(/<link\b[^>]*href="(css\/[^"?]+)(?:\?[^"]*)?"[^>]*>/gi)].map(x=>x[1]);
const ids=["alpha-throne","fang-barracks","hunters-den","pack-treasury","fang-forge","watchtower","wolf-supplies","brotherhood-hall"];
const snapshot={fang_balance:150,levels:Object.fromEntries(ids.map(id=>[id,1])),costs:ids.map(building_id=>({building_id,target_level:2,cost:30})),can_spend_treasury:true,treasury:{enabled:true,balance:125,contributed:75},cosmetics:{enabled:true,catalog:[{item_id:"frame-bronze",category:"frame",cost:25,available:true},{item_id:"frame-gold",category:"frame",cost:120,available:true},{item_id:"ornament-rune",category:"ornament",cost:100,available:true}],owned:["frame-bronze"],equipped:{frame:"frame-bronze"}}};
const queue={unique_amount:5,joint_amount:10,has_more:false,reports:[{source:"compact",report:"71000000-0000-4000-8000-000000000001",member_name:"Wolf_ОченьДлинноеИмяУчастникаКлана_1234567890",created_at:"2026-12-19T10:00:00Z",unique_status:"awarded",joint_status:"pending"}]};
const homeEntry=index.match(/<button  class="lw-tile lw-wide lw-voice"[\s\S]*?<\/button>/)?.[0];
const estateSection=index.match(/<section id="estates">[\s\S]*?<\/section>/)?.[0];
const nav=index.match(/<nav>[\s\S]*?<\/nav>/)?.[0];
const leisure=index.match(/<section id="leisure">[\s\S]*?<\/section>/)?.[0];
assert.ok(homeEntry&&estateSection&&nav&&leisure,"real navigation markup missing");
assert.ok(!nav.includes('data-tab="voice"')&&nav.includes('data-tab="estates"'));
assert.ok(!leisure.includes("show('voice');voiceRender()"));
const core=readFileSync(resolve(repo,"js/core.js"),"utf8");
const show=core.match(/function show\(id\)\{[\s\S]*?\n\}/)?.[0];
assert.ok(show&&core.includes('["Владения","Владения","Володіння","Estates"]'));
const markup=`<!doctype html><html lang="ru"><head><base href="https://estate.test/"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head><body>
<section id="home" class="active">${homeEntry}</section>${estateSection.replace('id="estates"','id="estates" class="active"').replace('data-read-enabled="false"','data-read-enabled="true"').replace('data-treasury-write-enabled="false"','data-treasury-write-enabled="true"')}
<section id="profile" class="active"><div class="card"><div id="profile-name">Wolf</div><div id="lw-profile-ornaments" hidden></div><p data-estate-fang-balance></p><p data-estate-contributed></p></div><div id="lw-profile-cosmetics" class="card" data-enabled="true" data-write-enabled="true" hidden></div></section>
<section id="admin" class="active" data-fang-review-enabled="true"><div class="card center"><div id="lw-fang-recovery" class="card" hidden></div><div id="lw-fang-queue" class="card" hidden></div></div></section>
${leisure}<section id="voice"></section>${nav}</body></html>`;
for(const [engine,browserType] of [["chromium",chromium],["webkit",webkit]]){
 const browser=await browserType.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await page.route("**/*",route=>{
   const url=new URL(route.request().url());
   if(url.origin==="https://estate.test"&&/^\/assets\/estates\/[a-z-]+-[1-5]\.webp$/.test(url.pathname)){
    if(url.pathname.endsWith("/watchtower-5.webp"))return route.fulfill({status:404,body:"missing test illustration"});
    return route.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="#80602e"/></svg>'});
   }
   return route.abort();
  });
  await page.setContent(markup);
  // Preserve stylesheet order, including inline styles in the actual page.
  for(const match of index.matchAll(/<style(?:\s[^>]*)?>([\s\S]*?)<\/style>|<link\b[^>]*href="(css\/[^"?]+)(?:\?[^"]*)?"[^>]*>/gi)){
   if(match[1]!==undefined)await page.addStyleTag({content:match[1]});else await page.addStyleTag({path:resolve(repo,match[2])});
  }
  await page.evaluate(q=>{
   window.Telegram={WebApp:{initData:"synthetic"}};
   window.LWMultiSession={start:async()=>true,credential:()=>"a".repeat(64)};
   window.lwEstateTreasuryAvailable=()=>true;window.lwCosmeticsAvailable=()=>true;
   window.lwEstateTreasurySubmit=x=>{window.lastContribution=x;};
   window.fetch=async()=>({ok:true,json:async()=>({ok:true,queue:q})});
   window.lwFangQueueDecide=async()=>({done:true});
  },queue);
  for(const script of ["estate-catalog","profile-cosmetics","estate-view","fang-queue"])await page.addScriptTag({path:resolve(repo,"js",script+".js")});
  for(const width of [320,375,390,430]){
   await page.setViewportSize({width,height:844});
   for(const lang of ["ru","uk","en"]){
    await page.evaluate(({lang,snapshot})=>{document.documentElement.lang=lang;window.lwEstateApplyReadModel(snapshot);},{lang,snapshot});
    await page.locator("#lw-fang-queue>button").click();
    await page.locator(".lw-fang-queue-item").waitFor();
    assert.equal(await page.locator(".lw-estate-card").count(),8);
    assert.equal(await page.locator(".lw-cosmetic-item").count(),3);
    assert.equal(await page.locator(".lw-estate-treasury").isVisible(),true,"treasury hidden by global section CSS");
    const problems=await page.evaluate(()=>{
     const bad=[],roots=["#lw-estates","#lw-profile-cosmetics","#lw-fang-queue"];
     for(const sel of roots){
      const root=document.querySelector(sel),r=root.getBoundingClientRect();
      if(r.left< -1||r.right>innerWidth+1||root.scrollWidth>root.clientWidth+1)bad.push(sel+" overflow");
      for(const e of root.querySelectorAll("button,input,.lw-estate-card,.lw-cosmetic-item,.lw-fang-queue-item")){
       const b=e.getBoundingClientRect();
       if(!b.width||!b.height)bad.push(sel+" hidden "+e.tagName);
       if(b.left<r.left-1||b.right>r.right+1||e.scrollWidth>e.clientWidth+2)bad.push(sel+" clipped "+e.textContent);
       if(e.matches("button,input")&&b.height<43.5)bad.push(sel+" touch target "+b.height);
      }
     }
     if(document.documentElement.scrollWidth>innerWidth+1)bad.push("page overflow");
     return bad;
    });
    assert.deepEqual(problems,[],engine+" "+width+" "+lang);
    const input=page.locator("#lw-estates input");await input.fill("25");
    await page.locator(".lw-estate-treasury button").first().click();
    assert.deepEqual(await page.evaluate(()=>window.lastContribution),{action:"contribute",amount:25});
    console.log("PASS",engine,width,lang);
   }
  }
  // Real image load and failure events, with synthetic fixtures rather than final artwork.
  await page.evaluate(snapshot=>window.lwEstateApplyReadModel({...snapshot,levels:Object.fromEntries(Object.keys(snapshot.levels).map(id=>[id,5]))}),snapshot);
  const lastLevel=page.locator(".lw-estate-art");
  assert.equal(await lastLevel.count(),8);
  for(let i=0;i<8;i++){
   const frame=lastLevel.nth(i);await frame.scrollIntoViewIfNeeded();
   await frame.locator("img").evaluate(e=>e.loading="eager");
   await page.waitForFunction(i=>document.querySelectorAll(".lw-estate-art")[i].dataset.state!=="loading",i);
   assert.equal(await frame.getAttribute("data-level"),"5");
   assert.equal(await frame.getAttribute("data-state"),i===5?"unavailable":"ready");
   assert.equal(await frame.locator("img").isVisible(),i!==5);
   assert.equal(await frame.locator(".lw-estate-art-placeholder").isVisible(),i===5);
  }
  await page.evaluate(snapshot=>window.lwEstateApplyReadModel(snapshot),snapshot);
  assert.equal(await page.locator(".lw-estate-art img").first().getAttribute("src"),"assets/estates/alpha-throne-1.webp");
  await page.addScriptTag({content:"const tg=null;let state=null;function voiceRender(){};"+show});
  await page.evaluate(()=>show("home"));
  assert.equal(await page.locator("#lw-estates").isVisible(),false);
  await page.locator('nav [data-tab="estates"]').click();
  assert.equal(await page.locator("#lw-estates").isVisible(),true);
  assert.equal(await page.locator('nav [data-tab="estates"]').getAttribute("aria-current"),"page");
  await page.locator('#estates > button').click();
  assert.equal(await page.locator("#home").isVisible(),true);
  await page.locator('nav [data-tab="estates"]').click();
  assert.equal(await page.locator("#lw-estates").isVisible(),true);
  await page.evaluate(()=>show("home"));
  await page.locator('#home button.lw-voice').click();
  assert.equal(await page.locator("#voice").evaluate(e=>e.classList.contains("active")),true);
  await page.evaluate(()=>{window.lwEstateApplyReadModel(null);document.getElementById("admin").dataset.fangReviewEnabled="false";});
  assert.equal(await page.locator("#lw-profile-cosmetics").isVisible(),false);
  assert.equal(await page.locator("#lw-fang-queue").isVisible(),false);
 }finally{await browser.close();}
}
