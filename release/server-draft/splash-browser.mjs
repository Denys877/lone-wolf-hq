import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium,webkit,devices} from 'playwright';
const html=readFileSync('index.html','utf8');
const main=readFileSync('js/main.js','utf8');
const style=html.match(/<style id="lw-splash-style">[\s\S]*?<\/style>/)[0];
const markup=html.slice(html.indexOf('<div id="lw-splash"'),html.indexOf('</noscript>')+11);
const startup=main.slice(main.indexOf('if(window.LWSplash)window.LWSplash.begin();'),main.indexOf('window.addEventListener("online"'));
for(const [engine,device] of [[webkit,'iPhone 13'],[chromium,'Pixel 7']]){
 const browser=await engine.launch({headless:true});
 try{
  for(const [outcome,motion] of [['success','no-preference'],['failure','reduce']]){
   const page=await browser.newPage({...devices[device],reducedMotion:motion});
   await page.setContent('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1">'+style+markup+'<button id="hq">HQ</button><script>window.load=function(){return new Promise(function(resolve,reject){window.settle='+ (outcome==='success'?'resolve':'reject') +';});};'+startup+'</script>');
   const splash=page.locator('#lw-splash');
   assert.equal(await splash.isVisible(),true);
   assert.equal(await splash.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(11, 11, 11)');
   assert.equal(await page.locator('.lw-splash-mark').isVisible(),true);
   const bounds=await splash.boundingBox();const viewport=page.viewportSize();
   assert.ok(bounds.width>=viewport.width-1&&bounds.height>=viewport.height-1);
   const animation=await page.locator('.lw-splash-track').evaluate(e=>getComputedStyle(e,'::after').animationName);
   assert.equal(animation,motion==='reduce'?'none':'lw-splash-sweep');
   await page.evaluate(()=>window.settle(true));
   await splash.waitFor({state:'hidden',timeout:1000});
   await page.locator('#hq').click({timeout:1000});
   await page.close();
   console.log(device,outcome,motion,'passed');
  }
 }finally{await browser.close();}
}
