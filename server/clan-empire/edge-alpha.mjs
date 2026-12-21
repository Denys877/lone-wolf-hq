// Staging-only adapter. No deployment, no production fallback.
export const TEST_PROJECT="muuljcthjwwcmahyryry";
const prefix="/clan-empire-alpha",full="/functions/v1"+prefix;
const routes=new Set(["/v1/character/read","/v1/character/register","/v1/session/login","/v1/session/logout"]);
const validSubject=s=>/^[1-9][0-9]{0,15}$/.test(s)&&Number(s)<=4503599627370495;
export function alphaConfig(get){
 if(typeof get!=="function"||get("SUPABASE_URL")!=="https://"+TEST_PROJECT+".supabase.co"||get("CLAN_EMPIRE_ALPHA_ENABLED")!=="true")throw Error("alpha_disabled");
 const ids=(get("CLAN_EMPIRE_ALPHA_TELEGRAM_IDS")??"").split(",").map(s=>s.trim());
 if(!ids.length||ids.length>50||ids.some(s=>!validSubject(s))||new Set(ids).size!==ids.length)throw Error("invalid_alpha_allowlist");
 const subjects=new Set(ids);
 const host=get("CLAN_EMPIRE_DB_HOST"),user=get("CLAN_EMPIRE_DB_USER");
 // Direct test host only, no pooler ambiguity or production target.
 if(host!=="db."+TEST_PROJECT+".supabase.co"||user!=="clan_empire_login")throw Error("invalid_alpha_database");
 const botToken=get("CLAN_EMPIRE_ALPHA_BOT_TOKEN"),rateSecret=get("CLAN_EMPIRE_RATE_SECRET");
 if(!botToken||typeof rateSecret!=="string"||rateSecret.length<32)throw Error("invalid_alpha_secrets");
 const allowedOrigins=(get("CLAN_EMPIRE_ALPHA_ORIGINS")??"").split(",").map(s=>s.trim());
 if(!allowedOrigins.length||allowedOrigins.some(o=>{try{return new URL(o).origin!==o||new URL(o).protocol!=="https:";}catch{return true;}}))throw Error("invalid_alpha_origins");
 return {db:{host,user,password:get("CLAN_EMPIRE_DB_PASSWORD"),ca:get("CLAN_EMPIRE_DB_CA")},botToken,rateSecret,allowedOrigins,allowSubject:s=>subjects.has(s)};
}
export function createEdgeAlphaHandler(handle){
 if(typeof handle!=="function")throw Error("invalid_configuration");
 return async request=>{
  const url=new URL(request.url);
  const p=url.pathname.startsWith(full+"/")?full:url.pathname.startsWith(prefix+"/")?prefix:null;
  if(!p||!routes.has(url.pathname.slice(p.length))||url.search)return new Response('{"error":"not_found"}',{status:404,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
  url.pathname=url.pathname.slice(p.length);
  // Never trust forwarded client IP headers. One shared conservative alpha bucket.
  return handle(new Request(url,request),{rateKey:"closed-alpha-shared"});
 };
}
