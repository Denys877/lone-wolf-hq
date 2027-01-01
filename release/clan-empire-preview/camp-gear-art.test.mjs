import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {campCrest,campVisibleGear,campSeat,portraitWolf,shownGear,hideGear,wolfLayers,campLayers,fightLayers} from './wolf-gear.mjs';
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
   assert.equal(pct(shield.ground.top),97.5);
   if(look==='emperor'){
    assert.equal(helmet.path,'./assets/scenes/wolf/helmet_emperor.webp');
    assert.ok(pct(helmet.at.top)>8&&pct(helmet.at.top)+pct(helmet.at.height)<15);
    assert.ok(pct(helmet.at.height)<6);
   }
   if(look==='shade'){
    assert.equal(shield.path,'./assets/scenes/wolf/shield_shade.webp');
    assert.ok(pct(shield.at.left)>=0&&pct(shield.at.left)+pct(shield.at.width)<33);
    assert.ok(pct(shield.at.top)+pct(shield.at.height)>97&&pct(shield.at.top)+pct(shield.at.height)<98);
    assert.equal(portraitWolf(form,'shield_shade'),'./assets/characters/wolf/gear/black/shield_shade.webp');
   }else assert.match(shield.path,/characters\/wolf\/gear/);
 }
});
// Visible alpha bounds of the source art (not the largely empty sprite canvas).
const visible={
 common:[246,159,227,296],uncommon:[240,160,238,296],rare:[237,158,244,298],
 epic:[244,157,228,300],legendary:[245,156,228,301],moon:[308,271,161,163],
 north:[300,182,176,338],shade:[4,3,348,606],fenrir:[293,203,192,299],
 lord:[294,212,189,281],emperor:[287,200,203,305]
};
test('eleven shields retain their aspect ratio and their painted lower edge reaches the ground',()=>{
 for(const form of forms)for(const look of looks){
  const [x,y,w,h]=visible[look],{at,ground}=campCrest(form,[on('shield',look)]).shield;
  const scale=pct(at.width)*7.2/(look==='shade'?356:512);
  assert.ok(Math.abs(pct(at.height)*9.6/(look==='shade'?612:768)-scale)<.00001);
  const left=pct(at.left)*7.2+x*scale,bottom=pct(at.top)*9.6+(y+h)*scale;
  assert.ok(Math.abs(bottom-936)<.01,look);
  assert.ok(left>=0&&left+w*scale<280,look);
  assert.ok(h*scale>220&&h*scale<=340.01,look);
  const contact=pct(ground.left)*7.2;
  assert.ok(contact>=left&&contact<=left+w*scale,look);
 }
});
// Transform the CSS polygon back to pixels and test the former protrusions.
function contains(cut,x,y){
 const points=cut.slice(8,-1).split(',').map(p=>p.split(' ').map(pct)).map(([a,b])=>[a*7.2,b*9.6]);
 let inside=false;
 for(let i=0,j=points.length-1;i<points.length;j=i++){
  const [ax,ay]=points[i],[bx,by]=points[j];
  if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
 }
 return inside;
}
test('female closed helmets hide the rear mane and muzzle without cutting the braid or cloak',()=>{
 for(const form of ['silver','shadow'])for(const look of ['common','uncommon','rare','epic','legendary','fenrir','north']){
  const {cut}=campCrest(form,[on('helmet',look)]);
  for(const [x,y] of [[255,150],[265,195],[250,220],[431,208]])assert.equal(contains(cut,x,y),false,look);
  for(const [x,y] of [[330,270],[215,270],[361,307]])assert.equal(contains(cut,x,y),true,look);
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

test('own and visited camps always hide helmets and shields without altering equipment',()=>{
 for(const form of forms)for(const look of looks){
  const items=['armor','amulet','boots','gloves','weapon','helmet','shield'].map(slot=>on(slot,look));
  const before=structuredClone(items),standing=wolfLayers(items),battle=fightLayers(form,items);
  // Server inventory and the visitor's worn list are different representations.
  const guest=items.map(({equipped,...i})=>i).map(i=>({...i,equipped:true}));
  for(const input of [items,guest]){
   const visible=campVisibleGear(input);
   assert.deepEqual(visible.map(i=>i.slot),['armor','amulet','boots','gloves','weapon']);
   assert.deepEqual(campCrest(form,visible),{helmet:null,lining:null,cut:'',shield:null});
   assert.deepEqual(campLayers(visible),campLayers(items));
   assert.equal(campSeat(form,visible),campSeat(form,items));
  }
  assert.deepEqual(items,before);
  assert.deepEqual(wolfLayers(items),standing);
  assert.deepEqual(fightLayers(form,items),battle);
  assert.ok(standing.some(i=>i.slot==='helmet'&&i.name));
  assert.ok(standing.some(i=>i.slot==='shield'&&i.name));
  assert.ok(battle.some(i=>i.slot==='helmet')&&battle.some(i=>i.slot==='shield'));
 }
 assert.equal(campVisibleGear(undefined),undefined);
 assert.deepEqual(campVisibleGear([]),[]);
});
test('both courtyard renderers use the presentation filter, not the hall preference',async()=>{
 const own=await readFile(new URL('./camp-scene.mjs',import.meta.url),'utf8');
 const guest=await readFile(new URL('./camp-yard.mjs',import.meta.url),'utf8');
 assert.match(own,/items=campVisibleGear\(snapshot\.inventory\?\.items\)/);
 assert.match(guest,/worn=campVisibleGear\(yard\?\.worn\.map/);
 assert.doesNotMatch(own,/shownGear\(/);
});
