// Real repository images, actual CSS and renderers; no live API or Telegram session.
import assert from "node:assert/strict";
import {readFileSync,existsSync,statSync} from "node:fs";
import {resolve,extname,sep} from "node:path";
import {pathToFileURL} from "node:url";
import vm from "node:vm";
const root=resolve(import.meta.dirname,"../..");
const read=p=>readFileSync(resolve(root,p),"utf8");
const {chromium,webkit}=await import(pathToFileURL(process.env.LW_PLAYWRIGHT_MODULE).href);
const index=read("index.html");
const box={window:{}};vm.runInNewContext(read("js/estate-catalog.js"),box);
const catalog=JSON.parse(JSON.stringify(box.window.LWEstateCatalog));
const slots=catalog.flatMap(b=>b.levels.map(l=>l.artwork.split("?")[0]));
assert.equal(slots.length,40);assert.equal(new Set(slots).size,40);
const missing=slots.filter(p=>!existsSync(resolve(root,p)));
assert.deepEqual(missing,["wolf-supplies","brotherhood-hall"].flatMap(id=>Array.from({length:5},(_,i)=>"assets/estates/"+id+"-"+(i+1)+".webp")));
const styles=[...index.matchAll(/<style(?:\s[^>]*)?>([\s\S]*?)<\/style>|<link\b[^>]*href="(css\/[^"?]+)(?:\?[^"]*)?"[^>]*>/gi)].map(m=>m[1]??read(m[2]));
const section=index.match(/<section id="estates">[\s\S]*?<\/section>/)?.[0];assert.ok(section);
const mime={".webp":"image/webp",".png":"image/png",".jpeg":"image/jpeg",".svg":"image/svg+xml"};
for(const [engine,type] of [["chromium",chromium],["webkit",webkit]]){
 const browser=await type.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await page.route("**/*",route=>{
   const u=new URL(route.request().url()),p=resolve(root,"."+u.pathname);
   if(u.origin!=="https://estate.test"||!p.startsWith(root+sep+"assets"+sep))return route.abort();
   if(!existsSync(p)||!statSync(p).isFile())return route.fulfill({status:404,body:"missing"});
   return route.fulfill({path:p,contentType:mime[extname(p)]||"application/octet-stream"});
  });
  await page.setContent('<!doctype html><html lang="ru"><head><base href="https://estate.test/"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head><body>'+section.replace('id="estates"','id="estates" class="active"')+'</body></html>');
  for(const css of styles)await page.addStyleTag({content:css});
  for(const script of ["estate-catalog","estate-view"])await page.addScriptTag({content:read("js/"+script+".js")});
  for(const [width,height] of [[320,844],[360,844],[375,844],[390,844],[430,844],[844,390]]){
   await page.setViewportSize({width,height});
   for(const level of [1,2,3,4,5]){
    const lang=["ru","uk","en"][(level-1)%3];
    await page.evaluate(({level,lang})=>{
     document.documentElement.lang=lang;
     window.lwEstateApplyReadModel({fang_balance:0,levels:Object.fromEntries(window.LWEstateCatalog.map(b=>[b.id,level]))});
    },{level,lang});
    await page.locator(".lw-estate-art img").evaluateAll(images=>images.forEach(img=>img.loading="eager"));
    await page.waitForFunction(()=>document.querySelectorAll('.lw-estate-art').length===8&&[...document.querySelectorAll('.lw-estate-art')].every(e=>e.dataset.state!=="loading"),null,{timeout:15000});
    const result=await page.evaluate(()=>{
     const root=document.querySelector("#lw-estates"),grid=root.querySelector(".lw-estate-grid");
     return {overflow:document.documentElement.scrollWidth>innerWidth+1||root.scrollWidth>root.clientWidth+1,columns:getComputedStyle(grid).gridTemplateColumns.split(" ").length,frames:[...root.querySelectorAll(".lw-estate-art")].map(f=>{
      const img=f.querySelector("img"),p=f.querySelector(".lw-estate-art-placeholder"),card=f.closest(".lw-estate-card"),r=f.getBoundingClientRect(),c=card.getBoundingClientRect();
      return {level:f.dataset.level,state:f.dataset.state,src:img.getAttribute("src"),fit:getComputedStyle(img).objectFit,natural:img.naturalWidth,hidden:img.hidden,placeholder:p.hidden,inside:r.left>=c.left-1&&r.right<=c.right+1&&r.width>0&&r.height>0};
     })};
    });
    assert.equal(result.overflow,false,engine+" "+width+" overflow");
    assert.equal(result.columns,width<=360?1:2);
    for(let i=0;i<8;i++){
     const f=result.frames[i],expected=catalog[i].levels[level-1].artwork;
     assert.equal(f.level,String(level));assert.equal(f.src,expected);assert.equal(f.fit,"contain");assert.ok(f.inside);
     const absent=missing.includes(expected.split("?")[0]);
     assert.equal(f.state,absent?"unavailable":"ready");assert.equal(f.hidden,absent);assert.equal(f.placeholder,!absent);
     if(!absent)assert.ok(f.natural>0);
    }
    console.log("PASS",engine,width,height,"level",level,lang);
   }
  }
  await page.evaluate(()=>window.lwEstateApplyReadModel(null));
  assert.equal(await page.locator(".lw-estate-art").count(),0);
 }finally{await browser.close();}
}
