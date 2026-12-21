// Mobile Chromium and WebKit, actual catalog paths, synthetic read model only.
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {resolve} from "node:path";
import {chromium,webkit} from "playwright";
const repo=resolve(import.meta.dirname,"../..");
const index=readFileSync(resolve(repo,"index.html"),"utf8");
const core=readFileSync(resolve(repo,"js/core.js"),"utf8");
const show=core.match(/function show\(id\)\{[\s\S]*?\n\}/)?.[0];
const entry=index.match(/<button id="lw-estate-tree-entry"[\s\S]*?<\/button>/)?.[0];
const tree=index.match(/<section id="estate-tree">[\s\S]*?<\/section>/)?.[0];
const estate=index.match(/<section id="estates">[\s\S]*?<\/section>/)?.[0];
assert.ok(entry&&tree&&estate&&show);
assert.ok(index.indexOf("js/estate-tree.js")<index.indexOf("js/estate-view.js"));
const fixture='<html lang="ru"><head><base href="https://estate.test/"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><section id="home" class="active">'+entry+'</section>'+tree+estate+'</body></html>';
for(const [engine,browserType] of [["chromium",chromium],["webkit",webkit]]){
 const browser=await browserType.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:320,height:780},isMobile:true,hasTouch:true});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  let recovered=false;
  await page.route("**/*",route=>{
   const url=new URL(route.request().url()),path=resolve(repo,"."+url.pathname);
   if(url.origin!=="https://estate.test"||!url.pathname.startsWith("/assets/"))return route.abort();
   if(recovered&&url.pathname.endsWith("/wolf-supplies-1.webp"))return route.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="gold"/></svg>'});
   if(!existsSync(path))return route.fulfill({status:404,body:"missing"});
   if(url.pathname.endsWith("/alpha-throne-1.webp"))return route.fulfill({path,contentType:"image/webp"});
   return route.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="gold"/></svg>'});
  });
  await page.setContent(fixture);
  for(const m of index.matchAll(/<style(?:\s[^>]*)?>([\s\S]*?)<\/style>|<link\b[^>]*href="(css\/[^"?]+)(?:\?[^"]*)?"[^>]*>/gi)){
   if(m[1]!==undefined)await page.addStyleTag({content:m[1]});else await page.addStyleTag({path:resolve(repo,m[2])});
  }
  await page.addScriptTag({content:"const tg=null;let state=null;"+show});
  for(const script of ["estate-catalog","estate-tree","estate-view"])await page.addScriptTag({path:resolve(repo,"js",script+".js")});
  const catalog=await page.evaluate(()=>window.LWEstateCatalog);
  assert.equal(catalog.length,8);assert.equal(catalog.flatMap(b=>b.levels).length,40);
  assert.equal(new Set(catalog.flatMap(b=>b.levels.map(l=>l.artwork))).size,40);
  const levels=Object.fromEntries(catalog.map((b,i)=>[b.id,i%5+1]));
  const snapshot={fang_balance:50,levels,costs:[{building_id:"alpha-throne",target_level:2,cost:30}]};
  await page.evaluate(s=>window.lwEstateApplyReadModel(s),snapshot);
  await page.locator("#lw-estate-tree-entry").click();
  await page.waitForFunction(()=>document.querySelectorAll(".lw-tree-cell").length===40);
  assert.equal(await page.locator(".lw-tree-cell[data-status=current]").count(),8);
  assert.equal(await page.locator(".lw-tree-cell[data-status=built]").count(),13);
  assert.equal(await page.locator(".lw-tree-cell[data-status=future]").count(),19);
  for(const width of [320,375,390,430]){
   await page.setViewportSize({width,height:780});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,engine+" page overflow "+width);
   assert.equal(await page.locator(".lw-tree-scroll").evaluate(e=>e.scrollWidth>e.clientWidth),true);
  }
  for(const b of catalog)for(const slot of b.levels){
   const cell=page.locator('[data-building="'+b.id+'"] [data-level="'+slot.level+'"]');
   assert.equal(await cell.locator("img").getAttribute("src"),slot.artwork);
   await cell.scrollIntoViewIfNeeded();await cell.locator("img").evaluate(e=>e.loading="eager");
   await page.waitForFunction(({id,n})=>document.querySelector('[data-building="'+id+'"] [data-level="'+n+'"] .lw-tree-art').dataset.art!=="loading",{id:b.id,n:slot.level});
   const expected=existsSync(resolve(repo,slot.artwork.split("?")[0]))?"ready":"missing";
   assert.equal(await cell.locator(".lw-tree-art").getAttribute("data-art"),expected);
   if(expected==="missing")assert.equal(await cell.locator("img").isVisible(),false);
  }
  const first=page.locator('[data-building="alpha-throne"] [data-level="2"]');
  await first.click();assert.equal(await page.locator(".lw-tree-detail-cost").textContent(),"Стоимость улучшения: 30");
  await page.locator(".lw-tree-close").click();
  await page.evaluate(s=>window.lwEstateApplyReadModel({...s,levels:{...s.levels,"alpha-throne":2}}),snapshot);
  assert.equal(await first.getAttribute("data-status"),"current");
  await page.evaluate(()=>window.lwEstateApplyReadModel(null));
  assert.equal(await page.locator(".lw-tree-cell[data-status=unknown]").count(),40);
  for(const [lang,title] of [["uk","Дерево розвитку"],["en","Development tree"],["ru","Дерево развития"]]){
   await page.evaluate(l=>document.documentElement.lang=l,lang);
   await page.waitForFunction(t=>document.getElementById("lw-estate-tree-title").textContent===t,title);
   assert.equal(await page.locator(".lw-tree-cell").count(),40);
  }
  await page.locator("#estate-tree > button").click();
  assert.equal(await page.locator("#home").isVisible(),true);
  recovered=true;await page.locator("#lw-estate-tree-entry").click();
  const recoveredCell=page.locator('[data-building="wolf-supplies"] [data-level="1"]');
  await recoveredCell.scrollIntoViewIfNeeded();await recoveredCell.locator("img").evaluate(e=>e.loading="eager");
  await page.waitForFunction(()=>document.querySelector('[data-building="wolf-supplies"] [data-level="1"] .lw-tree-art').dataset.art==="ready");
  assert.deepEqual(errors,[]);console.log("PASS",engine,"40 cells, real paths, missing/recovered, progress, language, mobile scrolling");
 }finally{await browser.close();}
}
