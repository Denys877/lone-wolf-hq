import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {campCrest,portraitWolf,shownGear,hideGear,wolfLayers,campLayers,fightLayers} from './wolf-gear.mjs';
import {SETS,SET_IDS} from './set-world.mjs';
import {image,createRenderAlphaServer} from '../../server/clan-empire/render-alpha.mjs';
const forms=['black','silver','shadow','marked'];
const looks=[...SET_IDS,'common','uncommon','rare','epic','legendary'];
const on=(slot,look)=>({templateId:slot+'_'+look,slot,rarity:SETS[look]?.rarity??look,equipped:true});
const pct=x=>parseFloat(x);
test('all four forms and all eleven looks retain correct paths, bounds and head clipping',()=>{
 for(const form of forms) for(const look of looks){
   const items=[on('helmet',look),on('shield',look)];
   const {helmet,shield,cut,lining}=campCrest(form,items);
   for(const p of [helmet.path,shield.path])assert.ok(image.test(p.slice(2)),p);
   assert.equal(Boolean(cut),!['lord','emperor'].includes(look));
   assert.equal(Boolean(lining),['moon','shade'].includes(look));
   if(look==='emperor'){
    assert.equal(helmet.path,'./assets/scenes/wolf/helmet_emperor.webp');
    assert.ok(pct(helmet.at.top)>8&&pct(helmet.at.top)+pct(helmet.at.height)<15);
    assert.ok(pct(helmet.at.height)<6);
   }
   if(look==='shade'){
    assert.equal(shield.path,'./assets/scenes/wolf/shield_shade.webp');
    assert.ok(pct(shield.at.left)>=0&&pct(shield.at.left)+pct(shield.at.width)<33);
    assert.ok(pct(shield.at.top)+pct(shield.at.height)>92&&pct(shield.at.top)+pct(shield.at.height)<96);
    assert.equal(portraitWolf(form,'shield_shade'),'./assets/characters/wolf/gear/black/shield_shade.webp');
   }else assert.match(shield.path,/characters\/wolf\/gear/);
 }
});
test('independent visuals, no inventory changes, hide/show works',()=>{
 for(const form of forms){
   const items=[on('helmet','emperor'),on('shield','shade'),on('armor','shade'),on('weapon','common')],copy=structuredClone(items);
   const full=campCrest(form,items);
   const win={localStorage:{getItem:()=>null,setItem(){},removeItem(){}}};
   hideGear(win,'shield',true);
   assert.equal(campCrest(form,shownGear(items,win)).shield,null);
   assert.deepEqual(campCrest(form,shownGear(items,win)).helmet,full.helmet);
   hideGear(win,'helmet',true);assert.equal(campCrest(form,shownGear(items,win)).helmet,null);
   assert.deepEqual(campLayers(items),campLayers(shownGear(items,win)));
   assert.deepEqual(items,copy);
   assert.ok(wolfLayers(items).some(x=>x.name==='shield_shade'));
   assert.ok(fightLayers(form,items).some(x=>x.name.endsWith('shield_epic')));
 }
});
test('real HTTP gateway serves only intended WebP with proper MIME, ETag and 304',async()=>{
 const root=new URL('./',import.meta.url).pathname;
 const server=createRenderAlphaServer({enabled:true,origin:'https://test.onrender.com',handle:()=>new Response(),deriveRateKey:()=> 'test',assetRoot:root});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
  const base='http://127.0.0.1:'+server.address().port+'/clan-empire-test/';
  for(const name of ['helmet_emperor','shield_shade']){
   const file='assets/scenes/wolf/'+name+'.webp',res=await fetch(base+file);
   assert.equal(res.status,200);assert.equal(res.headers.get('content-type'),'image/webp');
   const bytes=Buffer.from(await res.arrayBuffer());
   assert.deepEqual(bytes,await readFile(root+file));
   assert.equal(bytes.subarray(0,4).toString(),'RIFF');assert.equal(bytes.subarray(8,12).toString(),'WEBP');
   assert.ok(bytes.length<80000);
   const tag=res.headers.get('etag');assert.ok(tag);
   assert.equal((await fetch(base+file,{headers:{'if-none-match':tag}})).status,304);
  }
  assert.equal((await fetch(base+'assets/scenes/wolf/shield_random.webp')).status,404);
 }finally{await new Promise(resolve=>server.close(resolve));}
});
