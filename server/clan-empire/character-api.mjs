import {POTION_IDS} from "../../release/clan-empire-preview/remedies.mjs";
import {isFreeForm} from "../../release/clan-empire-preview/appearance.mjs";
// Fetch-compatible private API handler. No live endpoint is deployed.
// The host must supply a trusted rate-limit key, not X-Forwarded-For from the client.
// Rate limiting must be shared across production instances.
const paths=new Set(["/v1/snapshot/read","/v1/snapshot/read-v2","/v1/training/resolve","/v1/potion/change","/v1/forge/upgrade","/v1/forge/act","/v1/craft/create","/v1/lair/act","/v1/map/read","/v1/clan/read","/v1/market/read","/v1/fire/read","/v1/players/read","/v1/players/friend","/v1/players/yard","/v1/invites/read","/v1/invites/answer","/v1/presence/ping","/v1/npc/admin","/v1/daily/claim","/v1/boss/resolve","/v1/chronicle/list","/v1/hunt/resolve","/v1/wild/act","/v1/character/read","/v1/character/register","/v1/session/login","/v1/session/logout","/v1/quests/list","/v1/quests/claim","/v1/wallet/read","/v1/inventory/change","/v1/inventory/list","/v1/shop/catalog","/v1/shop/purchase"]);
const maxBody=65536;
const authErrors=new Set(["invalid_telegram_credentials","invalid_web_credentials","invalid_credentials"]);
async function parseBody(request){
  const length=request.headers.get("content-length");
  if(length!==null&&(!/^\d+$/.test(length)||Number(length)>maxBody))throw new Error("body_too_large");
  const reader=request.body?.getReader();
  if(!reader)throw new Error("invalid_request");
  let size=0;const chunks=[];
  try{
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      size+=value.byteLength;
      if(size>maxBody){await reader.cancel();throw new Error("body_too_large");}
      chunks.push(value);
    }
    const bytes=new Uint8Array(size);let offset=0;
    for(const c of chunks){bytes.set(c,offset);offset+=c.byteLength;}
    return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));
  }catch(e){if(e?.message==="body_too_large")throw e;throw new Error("invalid_request");}
  finally{reader.releaseLock();}
}
export function createCharacterApi({service,allowedOrigins,rateLimit,sessionService,questService,walletService,inventoryService,shopService,huntService,wildService,chronicleService,bossService,potionService,lairService,mapService,clanService,marketService,fireService,playersService,friendService,yardService,inviteService,answerService,presenceService,npcService,forgeService,forgeWorkService,craftingService,dailyLoginService,trainingService,snapshotService,snapshotV2Service}){
  if(typeof service?.get!=="function"||typeof service?.register!=="function"||typeof rateLimit!=="function"||!Array.isArray(allowedOrigins)||!allowedOrigins.length)throw new Error("invalid_server_configuration");
  if(sessionService&&(typeof sessionService.login!=="function"||typeof sessionService.logout!=="function"))throw new Error("invalid_server_configuration");
  if(questService&&(typeof questService.list!=="function"||typeof questService.claim!=="function"))throw Error("invalid_server_configuration");
  if(walletService!==undefined&&typeof walletService!=="function")throw Error("invalid_server_configuration");
  if(inventoryService!==undefined&&typeof inventoryService?.change!=="function")throw Error("invalid_server_configuration");
  if(shopService!==undefined&&(typeof shopService?.catalog!=="function"||typeof shopService?.purchase!=="function"))throw Error("invalid_server_configuration");
  if(huntService!==undefined&&typeof huntService!=="function")throw Error("invalid_server_configuration");
  if(wildService!==undefined&&typeof wildService!=="function")throw Error("invalid_server_configuration");
  if(chronicleService!==undefined&&typeof chronicleService!=="function")throw Error("invalid_server_configuration");
  if(bossService!==undefined&&typeof bossService!=="function")throw Error("invalid_server_configuration");
  if((snapshotService!==undefined&&typeof snapshotService!=="function")||(snapshotV2Service!==undefined&&typeof snapshotV2Service!=="function"))throw Error("invalid_server_configuration");
  const actions=new Map([
    ["/v1/training/resolve",{service:trainingService,keys:["requestId"],result:"training"}],
    ["/v1/potion/change",{service:potionService,keys:["id","action","requestId"],result:"potion"}],
    ["/v1/forge/upgrade",{service:forgeService,keys:["itemId","requestId"],result:"forge"}],
    ["/v1/forge/act",{service:forgeWorkService,keys:["action","itemId","requestId"],result:"forge"}],
    ["/v1/craft/create",{service:craftingService,keys:["templateId","requestId"],result:"craft"}],
    ["/v1/lair/act",{service:lairService,keys:["command","requestId"],result:"lair"}],
    ["/v1/map/read",{service:mapService,keys:["area"],result:"map"}],
    ["/v1/clan/read",{service:clanService,keys:[],result:"clan"}],
    ["/v1/market/read",{service:marketService,keys:[],result:"market"}],
    ["/v1/fire/read",{service:fireService,keys:[],result:"fire"}],
    ["/v1/players/read",{service:playersService,keys:[],result:"players"}],
    ["/v1/players/friend",{service:friendService,keys:["key","on"],result:"friend"}],
    ["/v1/players/yard",{service:yardService,keys:["key"],result:"yard"}],
    ["/v1/invites/read",{service:inviteService,keys:[],result:"invites"}],
    ["/v1/invites/answer",{service:answerService,keys:["key"],result:"answer"}],
    ["/v1/npc/admin",{service:npcService,keys:["action","data"],result:"npc",most:{data:4000}}],
    ["/v1/presence/ping",{service:presenceService,keys:[],result:"presence"}],
    ["/v1/daily/claim",{service:dailyLoginService,keys:[],result:"daily"}]
  ]);
  for(const a of actions.values())if(a.service!==undefined&&typeof a.service!=="function")throw Error("invalid_server_configuration");
  const origins=new Set(allowedOrigins.map(o=>{
    const u=new URL(o);
    if(u.origin!==o||u.protocol!=="https:")throw new Error("invalid_server_configuration");
    return o;
  }));
  return async function handle(request,{rateKey}={}){
    const origin=request.headers.get("origin");
    const headers={"Cache-Control":"no-store","Vary":"Origin","X-Content-Type-Options":"nosniff","Content-Type":"application/json; charset=utf-8"};
    if(origins.has(origin))headers["Access-Control-Allow-Origin"]=origin;
    const respond=(status,body,extra={})=>new Response(body===null?null:JSON.stringify(body),{status,headers:{...headers,...extra}});
    if(!origins.has(origin))return respond(403,{error:"origin_denied"});
    const url=new URL(request.url);
    if((url.pathname==="/v1/snapshot/read"&&!snapshotService)||(url.pathname==="/v1/snapshot/read-v2"&&!snapshotV2Service)||(actions.has(url.pathname)&&!actions.get(url.pathname).service)||(!bossService&&url.pathname==="/v1/boss/resolve")||(!chronicleService&&url.pathname==="/v1/chronicle/list")||(!huntService&&url.pathname==="/v1/hunt/resolve")||(!wildService&&url.pathname==="/v1/wild/act")||(!shopService&&url.pathname.startsWith("/v1/shop/"))||(!inventoryService&&url.pathname.startsWith("/v1/inventory/"))|| (url.pathname==="/v1/inventory/list"&&typeof inventoryService?.list!=="function")||!paths.has(url.pathname)||url.search||(!sessionService&&url.pathname.startsWith("/v1/session/"))||(!questService&&url.pathname.startsWith("/v1/quests/"))||(!walletService&&url.pathname==="/v1/wallet/read"))return respond(404,{error:"not_found"});
    if(request.method==="OPTIONS"){
      if(request.headers.get("access-control-request-method")!=="POST")return respond(405,{error:"method_not_allowed"});
      const requested=(request.headers.get("access-control-request-headers")??"").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);
      if(requested.some(x=>x!=="content-type"))return respond(403,{error:"headers_denied"});
      return respond(204,null,{"Access-Control-Allow-Methods":"POST","Access-Control-Allow-Headers":"Content-Type","Access-Control-Max-Age":"300"});
    }
    if(request.method!=="POST")return respond(405,{error:"method_not_allowed"},{Allow:"POST, OPTIONS"});
    if(request.headers.has("cookie")||request.headers.has("authorization"))return respond(400,{error:"unexpected_credentials"});
    if(!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(request.headers.get("content-type")??""))return respond(415,{error:"json_required"});
    try{
      if(typeof rateKey!=="string"||!rateKey||rateKey.length>256)throw new Error("missing_rate_key");
      if(await rateLimit({key:rateKey,path:url.pathname})!==true)return respond(429,{error:"rate_limited"},{"Retry-After":"60","Access-Control-Expose-Headers":"Retry-After"});
      const body=await parseBody(request);
      if(url.pathname==="/v1/snapshot/read"||url.pathname==="/v1/snapshot/read-v2"){
        if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).length!==1||typeof body.proof!=="string"||!body.proof||body.proof.length>16384)return respond(400,{error:"invalid_request"});
        const chosen=url.pathname==="/v1/snapshot/read-v2"?snapshotV2Service:snapshotService;
        return respond(200,{snapshot:await chosen(body.proof)});
      }
      if(actions.has(url.pathname)){
        const a=actions.get(url.pathname),keys=["proof",...a.keys];
        // Legacy clients claim once per UTC day. Updated clients also bind retries to a UUID.
        if(a.result==="daily"&&body&&Object.hasOwn(body,"requestId"))keys.push("requestId");
        if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).length!==keys.length||keys.some(k=>!Object.hasOwn(body,k)||typeof body[k]!=="string"||!body[k]||body[k].length>(k==="proof"?16384:a.most?.[k]??64)))return respond(400,{error:"invalid_request"});
        if(keys.includes("requestId")&&!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(body.requestId))return respond(400,{error:"invalid_request"});
        if(a.result==="potion"&&(!POTION_IDS.includes(body.id)||!["buy","use"].includes(body.action)))return respond(400,{error:"invalid_request"});
        return respond(200,{[a.result]:a.result==="daily"?await a.service(body.proof,body.requestId):await a.service(body)});
      }
      if(url.pathname==="/v1/boss/resolve"){
        const keys=["proof","bossId","requestId"];
        if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).length!==3||keys.some(k=>!Object.hasOwn(body,k))||typeof body.proof!=="string"||!body.proof||body.proof.length>16384||typeof body.bossId!=="string"||body.bossId.length>64||typeof body.requestId!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(body.requestId))return respond(400,{error:"invalid_request"});
        return respond(200,{boss:await bossService({proof:body.proof,bossId:body.bossId,requestId:body.requestId})});
      }
      if(url.pathname==="/v1/chronicle/list"){
        if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).some(k=>!["proof","limit","cursor"].includes(k))||typeof body.proof!=="string"||!body.proof||body.proof.length>16384||(body.limit!==undefined&&(!Number.isInteger(body.limit)||body.limit<1||body.limit>50)))return respond(400,{error:"invalid_request"});
        return respond(200,{chronicle:await chronicleService({proof:body.proof,limit:body.limit,cursor:body.cursor})});
      }
      if(url.pathname==="/v1/hunt/resolve"){
        const keys=["proof","enemyId","requestId"];
        if(body&&Object.hasOwn(body,"move")){
          keys.push("move","turn");
          if(body.turn!==1)keys.push("fight");
          if(!["strike","guard","power","escape","scout","snare","ridge","fog","cache"].includes(body.move)||!Number.isInteger(body.turn)||body.turn<1||body.turn>12)return respond(400,{error:"invalid_request"});
        }
        if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).length!==keys.length||keys.some(k=>!Object.hasOwn(body,k))||typeof body.proof!=="string"||!body.proof||body.proof.length>16384||typeof body.enemyId!=="string"||body.enemyId.length>64||typeof body.requestId!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(body.requestId))return respond(400,{error:"invalid_request"});
        return respond(200,{hunt:await huntService({proof:body.proof,enemyId:body.enemyId,requestId:body.requestId,...(Object.hasOwn(body,"move")?{move:body.move,turn:body.turn,...(body.turn===1?{}:{fight:body.fight})}:{})})});
      }
      if(url.pathname==="/v1/wild/act"){
        const inRun=["choose","move","leave"].includes(body?.action);
        const keys=["proof","action","arg","requestId",...(inRun?["step","run"]:[])];
        if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).length!==keys.length||keys.some(k=>!Object.hasOwn(body,k))||typeof body.proof!=="string"||!body.proof||body.proof.length>16384||typeof body.action!=="string"||typeof body.arg!=="string"||body.arg.length>(body.action==="hero"?80:16)||typeof body.requestId!=="string")return respond(400,{error:"invalid_request"});
        const {proof,action,arg,requestId,step,run}=body;
        return respond(200,{wild:await wildService({proof,action,arg,requestId,...(inRun?{step,run}:{})})});
      }
      if(url.pathname.startsWith("/v1/shop/")){
        const purchase=url.pathname.endsWith("/purchase");
        const keys=purchase?["proof","templateId","requestId"]:["proof"];
        if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).length!==keys.length||keys.some(k=>!Object.hasOwn(body,k))||typeof body.proof!=="string"||!body.proof||body.proof.length>16384||(purchase&&(typeof body.templateId!=="string"||body.templateId.length>64||typeof body.requestId!=="string"||body.requestId.length!==36)))return respond(400,{error:"invalid_request"});
        return purchase?respond(200,{purchase:await shopService.purchase(body.proof,{templateId:body.templateId,requestId:body.requestId})}):respond(200,{catalog:await shopService.catalog(body.proof)});
      }
      if(url.pathname==="/v1/inventory/list"){
        if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).length!==1||typeof body.proof!=="string"||!body.proof||body.proof.length>16384)return respond(400,{error:"invalid_request"});
        return respond(200,{inventory:await inventoryService.list(body.proof)});
      }
      if(url.pathname==="/v1/inventory/change"){
        const keys=["proof","itemId","action"];
        if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).length!==3||Object.keys(body).some(k=>!keys.includes(k))||typeof body.proof!=="string"||!body.proof||body.proof.length>16384||typeof body.itemId!=="string"||body.itemId.length!==36||!["equip","unequip","sell"].includes(body.action))return respond(400,{error:"invalid_request"});
        return respond(200,{inventory:await inventoryService.change(body.proof,body.itemId,body.action)});
      }
      if(url.pathname==="/v1/wallet/read"){
        if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).length!==1||typeof body.proof!=="string"||!body.proof||body.proof.length>16384)return respond(400,{error:"invalid_request"});
        return respond(200,{wallet:await walletService(body.proof)});
      }
      if(url.pathname.startsWith("/v1/quests/")){
        const claim=url.pathname.endsWith("/claim");
        const keys=claim?["proof","questId"]:["proof"];
        if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).length!==keys.length||Object.keys(body).some(k=>!keys.includes(k))||typeof body.proof!=="string"||!body.proof||body.proof.length>16384||(claim&&(typeof body.questId!=="string"||body.questId.length>64)))return respond(400,{error:"invalid_request"});
        return claim?respond(200,{claim:await questService.claim(body.proof,body.questId)}):respond(200,{quests:await questService.list(body.proof)});
      }
      if(url.pathname.startsWith("/v1/session/")){
        if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).length!==1||typeof body.proof!=="string"||!body.proof||body.proof.length>16384)return respond(400,{error:"invalid_request"});
        if(url.pathname.endsWith("/login"))return respond(200,{session:await sessionService.login(body.proof)});
        await sessionService.logout(body.proof);return respond(200,{ok:true});
      }
      const register=url.pathname.endsWith("/register");
      const allowed=new Set(register?["provider","proof","nickname","form"]:["provider","proof"]);
      if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).some(k=>!allowed.has(k))||
         !(sessionService?["telegram_session","web"]:["telegram","web"]).includes(body.provider)||typeof body.proof!=="string"||!body.proof||body.proof.length>16384||
         (register&&(typeof body.nickname!=="string"||!isFreeForm(body.form))))return respond(400,{error:"invalid_request"});
      const credentials={provider:body.provider,proof:body.proof};
      const character=register?await service.register(credentials,body.nickname,body.form):await service.get(credentials);
      return respond(200,{character});
    }catch(e){
      if(["boss_unavailable","enemy_unavailable","character_recovering","insufficient_energy","character_not_found"].includes(e?.message))return respond(409,{error:e.message});
      if(["invalid_purchase","invalid_request_id"].includes(e?.message))return respond(400,{error:e.message});
      if(["request_conflict","item_unavailable","insufficient_gold"].includes(e?.message))return respond(409,{error:e.message});
      if(["invalid_item_id","invalid_action","unknown_item"].includes(e?.message))return respond(400,{error:e.message});
      if(["bag_full","invalid_equipment","upgrade_unavailable","potion_limit","potion_unavailable","potion_in_battle","already_full","craft_unavailable","insufficient_materials","insufficient_crystals","name_rejected","lair_unavailable","clan_name_taken","clan_name_rude","clan_full","players_unavailable","player_unavailable","friends_full","invites_unavailable","reward_limit","answer_unavailable","cell_taken","place_taken","district_full","clan_treasury_low","lot_gone","trade_limit"].includes(e?.message))return respond(409,{error:e.message});
      if(e?.message==="unknown_quest")return respond(400,{error:"unknown_quest"});
      if(["quest_incomplete","quests_unavailable"].includes(e?.message)||e?.message==="unknown_character")return respond(409,{error:e.message});
      if(e?.message==="session_unavailable"){
        const body={error:"session_unavailable"};
        if(url.pathname==="/v1/session/login"){
          if(e.reason==="REPLAY")body.reason="REPLAY";
          if(["ACTIVE","WINDOW"].includes(e.reason)&&Number.isInteger(e.minutes)&&e.minutes>0&&e.minutes<=480){
            body.reason=e.reason;body.minutes=e.minutes;
          }
        }
        return respond(409,body);
      }
      if(e?.message==="npc_forbidden")return respond(403,{error:"npc_forbidden"});
      if(["npc_limit","npc_unknown"].includes(e?.message))return respond(409,{error:e.message});
      if(authErrors.has(e?.message))return respond(401,{error:"invalid_credentials"});
      if(["invalid_cursor","invalid_chronicle_query"].includes(e?.message))return respond(400,{error:"invalid_request"});
      if(e?.message==="invalid_form"||e?.message==="invalid_nickname"||e?.message==="invalid_request")return respond(400,{error:e.message});
      if(e?.message==="body_too_large")return respond(413,{error:"body_too_large"});
      return respond(503,{error:"service_unavailable"});
    }
  };
}
