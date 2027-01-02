import {createServer} from "node:http";
import {createHash} from "node:crypto";
import {readFile,realpath,stat} from "node:fs/promises";
import {resolve,sep} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";

// Standalone Render gateway; never starts the HQ application. CLI remains dark
// until a separate reviewed persistent driver and initialization gate exist.
const prefix="/clan-empire-test/",maxBody=65536,maxAsset=8*1024*1024;
const root=fileURLToPath(new URL("../../release/clan-empire-preview/",import.meta.url));
const modules=new Set(`remedies.mjs camp-time.mjs splash.mjs desk.mjs map-door.mjs map-squads.mjs map-march.mjs map-alarm.mjs map-tags.mjs map-weather.mjs map-forest.mjs map-water.mjs map-peaks.mjs map-places.mjs map-homes.mjs alarm-view.mjs map-relief.mjs map-rules.mjs map-gl.mjs map-palace.mjs district-world.mjs map-ground.mjs map-land.mjs map-baker.mjs map-guide.mjs map-battle.mjs map-fight.mjs palace-news.mjs battle-watch.mjs clan-team.mjs guard-view.mjs wall-world.mjs dust-world.mjs path-world.mjs paths-view.mjs ward-view.mjs fort-world.mjs fort-view.mjs battle-view.mjs battle-stage.mjs battle-rig.mjs battle-rigs.mjs battle-cast.mjs battle-sound.mjs fire-world.mjs camp-memories.mjs loot-view.mjs demo-rules/loot.mjs services.mjs camp-pits.mjs pit-shop.mjs flame.mjs flame-text.mjs camp-flame.mjs fold.mjs invite-panel.mjs invite-world.mjs players-panel.mjs npc-panel.mjs players-world.mjs alpha-actions.mjs alpha-entry.mjs alpha-registration.mjs api-base.mjs appearance.mjs boss-actions.mjs boss-names.mjs character-client.mjs character.mjs closed-alpha-bootstrap.mjs closed-alpha-craft.mjs combat-stats-view.mjs demo-rules/boss.mjs demo-rules/combat-stats.mjs demo-rules/hunt.mjs demo-rules/inventory.mjs demo-rules/item-catalog.mjs demo-rules/rules.mjs forest-actions.mjs game-entry.mjs home-scene.mjs hero-hall.mjs item-card.mjs forge-view.mjs forge-world.mjs set-world.mjs camp-scene.mjs camp-views.mjs camp-fire.mjs camp-hearth.mjs camp-yard.mjs camp-wind.mjs camp-motion.mjs camp-guest.mjs camp-moon.mjs guest.mjs guest-text.mjs moon.mjs wolf-gear.mjs camp-art.mjs presence.mjs guide-view.mjs quest-view.mjs hunt-client.mjs inventory-client.mjs inventory-view.mjs item-artwork.mjs item-names.mjs lair-view.mjs lair-screen.mjs lair-scene.mjs army-view.mjs map-world.mjs map-view.mjs clan-world.mjs clan-view.mjs market-world.mjs market-view.mjs materials.mjs local-time.mjs purchase-view.mjs hunt-art.mjs resource-art.mjs resource-view.mjs pending-operation.mjs quest-client.mjs registration-controller.mjs remote-state.mjs request-window.mjs server-character-view.mjs server-game-view.mjs server-inventory-view.mjs server-shop-view.mjs shop-client.mjs shop-view.mjs potion-view.mjs snapshot-client.mjs telegram-session-client.mjs training-client.mjs v04-action-panel.mjs v04-client.mjs v04-controller.mjs v04-session.mjs wallet-client.mjs watch-progress.mjs wild-client.mjs wild-view.mjs wilds/text-en.mjs wilds/text-fr.mjs wilds/text-zh.mjs wilds/text-ar.mjs reading.mjs wilds/text-ru.mjs wilds/text-uk.mjs wilds/text.mjs`.split(" "));
const routes=new Set(["session/login","session/logout","character/read","character/register","snapshot/read-v2","training/resolve","quests/claim","hunt/resolve","wild/act","forge/act","shop/catalog","shop/purchase","inventory/change","craft/create","lair/act","map/read","clan/read","market/read","fire/read","players/read","players/friend","players/yard","invites/read","invites/answer","presence/ping","npc/admin","potion/change","daily/claim"].map(x=>"/v1/"+x));
const css=new Set(["splash.css","character.css","inventory.css","shop.css","home.css","skin.css","desk.css"]);
export const image=/^assets\/(?:splash\/(?:hero|far|frame|trough|fill|paw)|ui\/(?:back|bar|chart|card(?:-top|-gem)?|coin|crest|divide|dock|have|hud(?:-wolf|-gem)?|key|lack|make(?:-on|-bad)?|pin|plate|rim|shelf|signs|stock|window(?:-top|-gem)?)|potions\/(?:small|medium|large|great|imperial|energy)|players\/(?:arrow|frame|frame-on|wolves)|hunt\/[a-z_]{3,20}|battle\/(?:foe|place|hero)\/[a-z_]{3,20}|hall\/(?:(?:night\/)?(?:(?:yard|hall|club|ward|saw|range|well|bar|fence)-(?:wood|stone)|market[1-5]|store[123]|archers)|raider|night\/(?:down0|wind|granite|snarl|sage)|(?:wind|granite|snarl|sage)(?:-face)?)|map\/(?:march|raiders|clash|battle|dome|blaze|den[0-3]|places(?:-(?:b|[1-4]b?))?|homes(?:-[1-6])?|small|boss|palace-(?:yard|statue|guard|lamp|plate|keep|vista|cloth(?:-vista)?)|down0|forest|peaks(?:-near)?|bridges|shore|rock|stones|log|ground|growth|land-(?:grass|moss|soil|litter|pebbles))|scenes\/(?:move|leader-hall|camp-[023](?:-left|-right|-over)?|home\/(?:tent|hut)-(?:day|night|lit)|fire|wind|sky|moons|tracks|day\/(?:(?:tall|wide)-[023]|tall-over|(?:wind|sky)-(?:tall|wide)|fire|glow\/(?:guide|map|quests|daily|fire|craft|shop|clan|lair-[023]))|pit\/(?:common-shop|(?:elders|moon)(?:-lit|-shop)?)|glow\/(?:pit-elders|pit-moon|guide|map|quests|daily|fire|(?:hunt|eyes)(?:-3)?|(?:lair|shop|craft|clan)-[023])|wolf\/(?:bag|lining|shield_shade|helmet_(?:moon|north|shade|fenrir|lord|emperor)|(?:black|silver|marked|shadow)-hand|(?:black|silver)-(?:log-(?:body|armor_(?:common|uncommon|rare|epic|legendary))|lap-(?:body|armor_(?:common|uncommon|rare|epic|legendary))(?:-g)?|gloves_(?:common|uncommon|rare|epic|legendary)-h)|(?:black|silver|marked|shadow)-top-(?:body|armor_(?:common|uncommon|rare|epic|legendary))|weapon_(?:common|uncommon|rare|epic|legendary)|(?:black|silver)-(?:(?:body|armor_(?:common|uncommon|rare|epic|legendary))(?:-(?:b[gh]?|[gh]))?|(?:amulet|boots|gloves)_(?:common|uncommon|rare|epic|legendary))|marked-(?:body|armor_(?:common|uncommon|rare|epic|legendary))(?:-(?:b[gh]?|[gh]))?|shadow-(?:(?:body|armor_(?:common|uncommon|rare|epic|legendary))(?:-(?:b[gh]?|[gh]))?|boots_(?:common|uncommon|rare|epic|legendary))))|characters\/wolf\/gear\/(?:black|silver)\/(?:hand|(?:body|armor_(?:common|uncommon|rare|epic|legendary))(?:-h)?|(?:amulet|boots|gloves|weapon|helmet|shield)_(?:common|uncommon|rare|epic|legendary))|characters\/wolf\/gear\/black\/(?:hand|weapon_(?:common|uncommon|rare|epic|legendary))-g|characters\/wolf\/gear\/marked\/(?:hand|(?:body|armor_(?:common|uncommon|rare|epic|legendary))(?:-h)?|weapon_(?:common|uncommon|rare|epic|legendary))|characters\/wolf\/gear\/shadow\/(?:hand|(?:body|armor_(?:common|uncommon|rare|epic|legendary))(?:-h)?|(?:weapon|helmet)_(?:common|uncommon|rare|epic|legendary))|werewolves\/(?:black|silver)\/stage-[1-5]|characters\/wolf\/evolution\/(?:v2\/(?:black|silver)\/)?wolf_level_(?:01|11|21|31|41|51|61|71|81|91|100)(?:_512|_256)?|scenes\/wolf\/(?:weapon_(?:moon|north|shade|fenrir|lord|emperor)|(?:black|silver)-(?:(?:log-armor|amulet|boots|gloves)_(?:moon|north|shade|fenrir|lord|emperor)|gloves_(?:moon|north|shade|fenrir|lord|emperor)-h|lap-armor_(?:moon|north|shade|fenrir|lord|emperor)(?:-g)?)|shadow-boots_(?:moon|north|shade|fenrir|lord|emperor)|(?:black|silver|marked|shadow)-(?:top-armor_(?:moon|north|shade|fenrir|lord|emperor)|armor_(?:moon|north|shade|fenrir|lord|emperor)(?:-(?:b[gh]?|[gh]))?))|characters\/wolf\/gear\/(?:(?:black|silver)\/(?:armor_(?:moon|north|shade|fenrir|lord|emperor)(?:-h)?|(?:amulet|boots|gloves|weapon)_(?:moon|north|shade|fenrir|lord|emperor))|black\/(?:weapon_(?:moon|north|shade|fenrir|lord|emperor)-g|(?:helmet|shield)_(?:moon|north|shade|fenrir|lord|emperor))|marked\/(?:armor_(?:moon|north|shade|fenrir|lord|emperor)(?:-h)?|weapon_(?:moon|north|shade|fenrir|lord|emperor))|shadow\/(?:armor_(?:moon|north|shade|fenrir|lord|emperor)(?:-h)?|weapon_(?:moon|north|shade|fenrir|lord|emperor)))|items\/(?:helmet|armor|weapon|gloves|shield|boots|amulet|ring)\/(?:moon|north|shade|fenrir|lord|emperor)|items\/(?:helmet|armor|weapon|gloves|shield|boots|amulet|ring|artifact)\/(?:common|uncommon|rare|epic|legendary))\.webp$/;
const font=/^assets\/fonts\/(?:cormorant-sc|forum)-(?:cyrillic|latin)\.woff2$/;
const headers={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","X-Robots-Tag":"noindex, nofollow","Referrer-Policy":"no-referrer","Content-Security-Policy":"default-src 'none'; script-src 'self' https://telegram.org; style-src 'self'; img-src 'self'; font-src 'self'; media-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'"};
function send(res,status,body,type="application/json; charset=utf-8",extra={}){
 res.writeHead(status,{...headers,"Content-Type":type,...extra});res.end(body);
}
const json=(res,status,value,extra)=>send(res,status,JSON.stringify(value),undefined,extra);
const fail=(res,status,error)=>json(res,status,{error});
function permittedAsset(name){return name==="campfire.mp3"||name==="victory.mp3"||name==="closed-alpha.html"||modules.has(name)||css.has(name)||image.test(name)||font.test(name);}
async function readAsset(name,assetRoot){
 if(!permittedAsset(name))return null;
 const base=await realpath(assetRoot),p=await realpath(resolve(base,name)).catch(()=>null);
 if(!p||!p.startsWith(base+sep))return null;
 const info=await stat(p);
 if(!info.isFile()||info.size>maxAsset)return null;
 return {data:await readFile(p),type:name.endsWith(".mp3")?"audio/mpeg":name.endsWith(".woff2")?"font/woff2":name.endsWith(".html")?"text/html; charset=utf-8":name.endsWith(".mjs")?"text/javascript; charset=utf-8":name.endsWith(".css")?"text/css; charset=utf-8":"image/webp"};
}
async function boundedBody(req){
 const size=req.headers["content-length"];
 if(size!==undefined&&(!/^\d+$/.test(size)||Number(size)>maxBody)){req.resume();return null;}
 let n=0,large=false;const chunks=[];
 for await(const chunk of req){n+=chunk.length;if(n>maxBody){large=true;chunks.length=0;}else if(!large)chunks.push(chunk);}
 return large?null:Buffer.concat(chunks);
}
export function createRenderAlphaServer({enabled=false,origin,handle,deriveRateKey,assetRoot=root}={}){
 if(enabled===true){
  const u=new URL(origin);
  if(u.protocol!=="https:"||u.origin!==origin||!/^https:\/\/[a-z0-9][a-z0-9-]*\.onrender\.com$/.test(origin)||typeof handle!=="function"||typeof deriveRateKey!=="function")throw Error("invalid_render_alpha_configuration");
 }
 const active=enabled===true;
 return createServer({requestTimeout:15000,headersTimeout:10000,keepAliveTimeout:5000,maxHeaderSize:16384},async(req,res)=>{
  try{
   // Telegram adds the start parameter of an invite link to the launch address.
   // The page takes it from the signed launch data; here it is only accepted.
   const path=/^\/clan-empire-test\/\?tgWebAppStartParam=[A-Za-z0-9_-]{0,512}$/.test(req.url)?prefix:req.url,method=req.method;
   if(method==="GET"&&(path==="/healthz"||path==="/"))return json(res,200,{service:"clan-empire-test",gameEnabled:active});
   if(method==="GET"&&path===prefix+"config.json")return json(res,active?200:503,active?{enabled:true,apiOrigin:origin}:{enabled:false});
   if(!active)return fail(res,path===prefix||routes.has(path)?503:404,path===prefix||routes.has(path)?"alpha_disabled":"not_found");
   if(method==="GET"&&path.startsWith(prefix)){
    const name=path===prefix?"closed-alpha.html":path.slice(prefix.length);
    // Expose the launch HTML only at its canonical directory URL.
    if(name==="closed-alpha.html"&&path!==prefix)return fail(res,404,"not_found");
    const asset=await readAsset(name,assetRoot);
    if(asset?.type==="audio/mpeg"){
     const size=asset.data.length;
     const extra={"Accept-Ranges":"bytes","Cache-Control":"public, max-age=3600"};
     const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
     if(range){
      const start=Number(range[1]),end=range[2]?Math.min(Number(range[2]),size-1):size-1;
      if(start>end)return send(res,416,"",asset.type,{"Content-Range":"bytes */"+size});
      return send(res,206,asset.data.subarray(start,end+1),asset.type,{...extra,"Content-Length":end-start+1,"Content-Range":"bytes "+start+"-"+end+"/"+size});
     }
     return send(res,200,asset.data,asset.type,{...extra,"Content-Length":size});
    }
    // A font never changes under its name, so a phone downloads it once.
    if(asset?.type==="font/woff2")return send(res,200,asset.data,asset.type,{"Cache-Control":"public, max-age=31536000, immutable"});
    if(asset?.type==="image/webp"){
     // Pictures change under the same name between releases. A phone keeps its copy,
     // but asks once a minute at most whether it is still the current one.
     const tag='"'+createHash("sha256").update(asset.data).digest("base64url").slice(0,22)+'"',extra={"Cache-Control":"private, max-age=60, must-revalidate",ETag:tag};
     const known=String(req.headers["if-none-match"]??"").split(",").some(v=>v.trim().replace(/^W\//,"")===tag);
     return known?send(res,304,undefined,asset.type,extra):send(res,200,asset.data,asset.type,extra);
    }
    return asset?send(res,200,asset.data,asset.type):fail(res,404,"not_found");
   }
   if(!routes.has(path))return fail(res,404,"not_found");
   if(method!=="POST"&&method!=="OPTIONS")return fail(res,405,"method_not_allowed");
   if(req.headers.origin!==origin)return fail(res,403,"origin_denied");
   const body=method==="POST"?await boundedBody(req):undefined;
   if(body===null)return fail(res,413,"body_too_large");
   const incoming=new Headers();
   for(const name of ["origin","content-type","cookie","authorization","access-control-request-method","access-control-request-headers"]){
    const v=req.headers[name];if(typeof v==="string")incoming.set(name,v);
   }
   // The caller must implement an audited trusted proxy policy. Never derive
   // a rate key from arbitrary client-supplied forwarding headers here.
   const rateKey=await deriveRateKey(req);
   if(typeof rateKey!=="string"||!rateKey||rateKey.length>256)return fail(res,503,"service_unavailable");
   const result=await handle(new Request(origin+path,{method,headers:incoming,body}),{rateKey});
   if(!(result instanceof Response))return fail(res,503,"service_unavailable");
   const safe={};
   for(const name of ["vary","access-control-allow-origin","access-control-allow-methods","access-control-allow-headers","access-control-max-age","access-control-expose-headers","retry-after","allow"]){const v=result.headers.get(name);if(v!==null)safe[name]=v;}
   const bytes=result.status===204?null:Buffer.from(await result.arrayBuffer());
   return send(res,result.status,bytes,"application/json; charset=utf-8",safe);
  }catch{if(!res.headersSent)fail(res,503,"service_unavailable");else res.destroy();}
 });
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const port=Number(process.env.PORT??10000);
 if(!Number.isSafeInteger(port)||port<1||port>65535)throw Error("invalid_port");
 // Deliberately no DATABASE_URL, bot token, SQL, auto-init or enabled env
 // flag in this first runnable deployment. The game is NOT yet published.
 const server=createRenderAlphaServer();
 server.listen(port,"0.0.0.0",()=>console.log("Clan Empire test gateway listening; game disabled"));
 for(const signal of ["SIGTERM","SIGINT"])process.on(signal,()=>server.close(()=>process.exit(0)));
}
