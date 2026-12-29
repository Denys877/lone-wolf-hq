import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {once} from "node:events";
import {createRenderAlphaServer} from "./render-alpha.mjs";
const origin="https://lone-wolf-test.onrender.com";
async function withServer(options,run){
 const s=createRenderAlphaServer(options);s.listen(0,"127.0.0.1");await once(s,"listening");
 try{return await run("http://127.0.0.1:"+s.address().port);}finally{s.closeAllConnections();await new Promise(r=>s.close(r));}
}
test("deployable dark gateway refuses game, config, arbitrary files and mutations",()=>withServer({},async base=>{
 const health=await fetch(base+"/healthz");assert.equal(health.status,200);assert.deepEqual(await health.json(),{service:"clan-empire-test",gameEnabled:false});
 for(const path of ["/clan-empire-test/","/clan-empire-test/config.json","/v1/session/login"]){const r=await fetch(base+path);assert.equal(r.status,503);assert.equal(r.headers.get("cache-control"),"no-store");}
 for(const path of ["/.env","/DEVELOPMENT_STATUS.md","/server/clan-empire/closed-alpha.mjs","/clan-empire-test/demo-rules/hunt.mjs"]){assert.equal((await fetch(base+path)).status,404);}
}));
test("enabled bridge needs exact Render HTTPS origin plus trusted handler and rate key",()=>{
 for(const o of [{enabled:true},{enabled:true,origin:"https://example.com",handle:()=>{},deriveRateKey:()=>{}},{enabled:true,origin,handle:()=>{}}])assert.throws(()=>createRenderAlphaServer(o));
});
test("injected bridge serves only launch assets and forwards exact allowed API with no arbitrary headers",()=>{
 const calls=[];
 return withServer({enabled:true,origin,deriveRateKey:()=>"trusted-fixture",handle:async(r,c)=>{calls.push([r,c,await r.json()]);return new Response(JSON.stringify({fixture:true}),{status:200,headers:{"set-cookie":"unexpected=1"}});}},async base=>{
  const page=await fetch(base+"/clan-empire-test/");assert.equal(page.status,200);const html=await page.text();assert.match(html,/closed-alpha-bootstrap\.mjs/);
  assert.equal((await fetch(base+"/clan-empire-test/assets/scenes/wolf/silver-armor_epic-bg.webp")).headers.get("content-type"),"image/webp");
  assert.equal((await fetch(base+"/clan-empire-test/assets/scenes/tracks.webp")).status,200);
  // The palace: its model is packed on the way, whole after it, and nothing else of its kind is served.
  {const url=base+"/clan-empire-test/assets/map/palace.glb",file=await readFile(new URL("../../release/clan-empire-preview/assets/map/palace.glb",import.meta.url)),packed=await fetch(url),plain=await fetch(url,{headers:{"accept-encoding":"identity"}});
   assert.deepEqual([packed.status,packed.headers.get("content-type"),packed.headers.get("content-encoding"),plain.headers.get("content-encoding")],[200,"model/gltf-binary","gzip",null]);assert.match(packed.headers.get("cache-control"),/max-age=86400/);
   assert.ok(file.equals(Buffer.from(await packed.arrayBuffer()))&&file.equals(Buffer.from(await plain.arrayBuffer())));
   for(const [name,status] of [["palace.webp",200],["fort.webp",404],["other.glb",404]])assert.equal((await fetch(base+"/clan-empire-test/assets/map/"+name)).status,status);}
  // Every drawn frame of the interface that the styles ask for is really served.
  const drawn=new Set((await Promise.all(["home.css","character.css","skin.css"].map(f=>readFile(new URL("../../release/clan-empire-preview/"+f,import.meta.url),"utf8")))).join("").match(/assets\/ui\/[a-z-]+\.webp/g));assert.equal(drawn.size,25);
  for(const href of drawn)assert.equal((await fetch(base+"/clan-empire-test/"+href)).status,200,href);
  assert.equal((await fetch(base+"/clan-empire-test/assets/ui/other.webp")).status,404);
  for(const [name,status] of [["frame",200],["frame-on",200],["arrow",200],["wolves",200],["other",404]])assert.equal((await fetch(base+"/clan-empire-test/assets/players/"+name+".webp")).status,status);
  for(const good of ["black/hand-g",...["common","uncommon","rare","epic","legendary"].map(r=>"black/weapon_"+r+"-g"),"silver/armor_epic-h","black/body-h","black/helmet_rare","silver/shield_common","shadow/armor_rare-h","shadow/helmet_epic","marked/armor_epic","marked/hand"])assert.equal((await fetch(base+"/clan-empire-test/assets/characters/wolf/gear/"+good+".webp")).status,200);
  for(const [name,status] of [["foe/hare",200],["foe/dark_lord",200],["place/throne",200],["hero/weapon_legendary",200],["hero/head_marked",200],["hero/sword",404],["foe/nobody_here",404],["other/hare",404]])assert.equal((await fetch(base+"/clan-empire-test/assets/battle/"+name+".webp")).status,status);
  for(const [name,status] of [["shop-1",200],["shop",404],["fire",200],["lair-3",200],["lair-4",404]])assert.equal((await fetch(base+"/clan-empire-test/assets/scenes/glow/"+name+".webp")).status,status);
  assert.equal((await fetch(base+"/clan-empire-test/assets/characters/wolf/gear/black/hand.webp")).headers.get("content-type"),"image/webp");
  assert.equal((await fetch(base+"/clan-empire-test/assets/characters/wolf/gear/silver/amulet_epic.webp")).status,200);
  for(const good of ["weapon_rare","bag","shadow-hand","silver-log-body","black-log-armor_epic","silver-lap-body","black-lap-armor_epic-g","silver-gloves_rare-h","silver-gloves_epic","black-amulet_rare","shadow-body-bg","shadow-boots_rare","marked-armor_rare-bg","marked-armor_rare-bh","silver-body-h","shadow-top-armor_epic","black-top-body"])assert.equal((await fetch(base+"/clan-empire-test/assets/scenes/wolf/"+good+".webp")).status,200);
  for(const none of ["scenes/wolf/marked-lap-body","scenes/wolf/marked-log-body","scenes/wolf/black-top-body-h","scenes/wolf/black-helmet_epic","scenes/wolf/shadow-gloves_epic","characters/wolf/gear/shadow/shield_rare","characters/wolf/gear/marked/helmet_rare","scenes/wolf/marked-boots_rare"])assert.equal((await fetch(base+"/clan-empire-test/assets/"+none+".webp")).status,404);
  assert.equal((await fetch(base+"/clan-empire-test/assets/scenes/camp-4.webp")).status,404);
  // Invite links arrive with the parameter Telegram appends; nothing else is accepted.
  const invited=await fetch(base+"/clan-empire-test/?tgWebAppStartParam=Abc_123-xyzABCDE");assert.equal(invited.status,200);assert.equal(await invited.text(),html);
  for(const q of ["?x=1","?tgWebAppStartParam=a&x=1","?tgWebAppStartParam=%2e","config.json?tgWebAppStartParam=a"])assert.equal((await fetch(base+"/clan-empire-test/"+q)).status,404,q);
  const music=await fetch(base+"/clan-empire-test/campfire.mp3",{headers:{Range:"bytes=0-1"}});
  assert.equal(music.status,206);assert.equal(music.headers.get("content-type"),"audio/mpeg");
  assert.equal((await music.arrayBuffer()).byteLength,2);
  assert.equal((await fetch(base+"/clan-empire-test/unknown.mp3")).status,404);
  for(const css of ["character.css","inventory.css","shop.css","home.css","skin.css"]){assert.ok(html.includes(`href="${css}"`));const asset=await fetch(base+"/clan-empire-test/"+css);assert.equal(asset.status,200,css);assert.match(asset.headers.get("content-type"),/^text\/css/);assert.equal(asset.headers.get("cache-control"),"no-store");assert.ok((await asset.text()).length>0);}
  assert.equal((await fetch(base+"/clan-empire-test/unknown.css")).status,404);assert.match(page.headers.get("content-security-policy"),/connect-src 'self'/);
  assert.deepEqual(await (await fetch(base+"/clan-empire-test/config.json")).json(),{enabled:true,apiOrigin:origin});
  assert.match((await fetch(base+"/clan-empire-test/closed-alpha-bootstrap.mjs")).headers.get("content-type"),/javascript/);
  for(const path of ["/clan-empire-test/alpha.html","/clan-empire-test/closed-alpha-bootstrap.test.mjs","/clan-empire-test/.env","/clan-empire-test/assets/items/weapon/unknown.webp","/server/clan-empire/closed-alpha.mjs","/clan-empire-test/demo-rules/%2e%2e/%2e%2e/DEVELOPMENT_STATUS.md"]){assert.equal((await fetch(base+path)).status,404,path);}
  const post=(path,body="{}",o=origin)=>fetch(base+path,{method:"POST",headers:{origin:o,"content-type":"application/json","x-forwarded-for":"spoof"},body});
  assert.equal((await post("/v1/quests/list")).status,404);assert.equal((await post("/v1/session/login","{}","https://evil.example")).status,403);assert.equal((await post("/v1/session/login","x".repeat(65537))).status,413);assert.equal(calls.length,0);
  const r=await post("/v1/session/login","{\"proof\":\"synthetic\"}");assert.equal(r.status,200);assert.equal(r.headers.get("set-cookie"),null);assert.equal(calls.length,1);assert.equal(calls[0][0].url,origin+"/v1/session/login");assert.equal(calls[0][0].headers.get("x-forwarded-for"),null);assert.deepEqual(calls[0][1],{rateKey:"trusted-fixture"});assert.deepEqual(calls[0][2],{proof:"synthetic"});
 });
});
test("a phone keeps a picture but always learns when it has changed",()=>withServer({enabled:true,origin,deriveRateKey:()=> "fixture",handle:()=>new Response()},async base=>{
 const url=base+"/clan-empire-test/assets/scenes/wolf/weapon_",get=(rarity,tag)=>fetch(url+rarity+".webp",{cache:"no-store",headers:tag?{"if-none-match":tag}:{}});
 const first=await get("common"),tag=first.headers.get("etag");assert.equal(first.status,200);assert.match(tag,/^"[\w-]{22}"$/);
 for(const same of [tag,"W/"+tag,'"old", '+tag]){const r=await get("common",same);assert.equal(r.status,304);assert.equal((await r.arrayBuffer()).byteLength,0);assert.equal(r.headers.get("etag"),tag);}
 const changed=await get("rare",tag);assert.equal(changed.status,200);assert.notEqual(changed.headers.get("etag"),tag);
}));
test("evolution portraits use exact allowlisted paths, image-only caching and no source export",()=>withServer({enabled:true,origin,deriveRateKey:()=> "fixture",handle:()=>new Response()},async base=>{
 const root=base+"/clan-empire-test/assets/characters/wolf/evolution/";
 for(const file of ["wolf_level_01.webp",...["black","silver"].flatMap(form=>[1,11,21,31,41,51,61,71,81,91,100].flatMap(level=>["","_512","_256"].map(suffix=>"v2/"+form+"/wolf_level_"+String(level).padStart(2,"0")+suffix+".webp")))]){
  const r=await fetch(root+file);assert.equal(r.status,200);assert.equal(r.headers.get("content-type"),"image/webp");assert.equal(r.headers.get("cache-control"),"private, max-age=60, must-revalidate");
  assert.equal(Buffer.from(await r.arrayBuffer()).subarray(0,4).toString(),"RIFF");
 }
 for(const file of ["wolf_level_02.webp","wolf_level_01_999.webp","wolf_level_01.png","v2/unknown/wolf_level_01.webp","v2/black/wolf_level_02.webp","v2/silver/wolf_level_01_999.webp","v2/silver/wolf_level_01.png","README.md","%2e%2e/.env"]){
  const r=await fetch(root+file);assert.equal(r.status,404);assert.equal(r.headers.get("cache-control"),"no-store");
 }
}));
test("the fonts of the game are served from here, kept by the phone, and nothing beside it",()=>withServer({enabled:true,origin,deriveRateKey:()=> "fixture",handle:()=>new Response()},async base=>{
 const root=base+"/clan-empire-test/",css=await (await fetch(root+"character.css")).text(),files=[...new Set([...css.matchAll(/url\("(assets\/fonts\/[^"]+)"\)/g)].map(m=>m[1]))];
 assert.equal(files.length,4);
 for(const f of files){const r=await fetch(root+f);assert.equal(r.status,200);assert.equal(r.headers.get("content-type"),"font/woff2");assert.match(r.headers.get("cache-control"),/immutable/);assert.match(r.headers.get("content-security-policy"),/font-src 'self'/);const data=Buffer.from(await r.arrayBuffer());assert.equal(data.subarray(0,4).toString(),"wOF2");assert.ok(data.length<36*1024);}
 for(const f of ["OFL-forum.txt","forum-greek.woff2","../../closed-alpha.html"])assert.equal((await fetch(root+"assets/fonts/"+f)).status,404);
}));
