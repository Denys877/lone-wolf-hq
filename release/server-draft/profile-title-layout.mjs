import {chromium,webkit,devices} from 'playwright';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const css=readFileSync('css/estates.css','utf8');
for(const [engine,device] of [[webkit,'iPhone 13'],[chromium,'Pixel 7']]){
 const browser=await engine.launch();
 try{
 const page=await browser.newPage({...devices[device]});
 await page.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><style>'+css+'</style><section id="profile"><div class="card center"><h2>Stanislav</h2><div id="lw-profile-ornaments"><span class="lw-cosmetic-mark">♧ Лесной волк</span></div></div></section>');
 const root=page.locator('#lw-profile-ornaments'),mark=root.locator('span');
 for(const label of ['♧ Лесной волк','Лісовий вовк','Forest wolf']){
 await mark.evaluate((e,t)=>e.textContent=t,label);
 const a=await root.boundingBox(),b=await mark.boundingBox();
 assert.ok(Math.abs(a.x+a.width/2-b.x-b.width/2)<1);
 assert.ok(b.width<=a.width);
 }
 await root.evaluate(e=>e.hidden=true);assert.equal(await root.isVisible(),false);
 console.log(device,'passed');
 }finally{await browser.close();}
}
