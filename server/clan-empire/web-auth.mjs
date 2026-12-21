// Server-only verification. Never trust a decoded JWT until Auth has validated it.
// sessionIsActive is a trusted database adapter, not a client callback.
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const validUuid=s=>typeof s==="string"&&uuid.test(s)&&s!=="00000000-0000-0000-0000-000000000000";
const invalid=()=>{throw new Error("invalid_web_credentials");};
export function createWebVerifier({projectUrl,publishableKey,sessionIsActive,fetchImpl=fetch,now=()=>Math.floor(Date.now()/1000)}){
  const u=new URL(projectUrl);
  if(u.protocol!=="https:"||u.username||u.password||u.port||u.pathname!=="/"||u.search||u.hash||! /^[a-z0-9]+\.supabase\.co$/.test(u.hostname)||typeof publishableKey!=="string"||!publishableKey||typeof sessionIsActive!=="function")throw new Error("invalid_server_configuration");
  const issuer=u.origin+"/auth/v1";
  return async function verifyWeb(token){
    if(typeof token!=="string"||token.length>16384||! /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token))invalid();
    let response,user,claims;
    try{
      response=await fetchImpl(issuer+"/user",{method:"GET",headers:{apikey:publishableKey,Authorization:"Bearer "+token,Accept:"application/json"},redirect:"error",cache:"no-store",signal:AbortSignal.timeout(5000)});
      if(!response.ok)invalid();
      user=await response.json();
      claims=JSON.parse(Buffer.from(token.split(".")[1],"base64url").toString("utf8"));
    }catch{invalid();}
    const t=now();
    if(!user||!claims||!validUuid(user.id)||user.is_anonymous!==false||!(user.email_confirmed_at||user.phone_confirmed_at)||
      claims.sub!==user.id||claims.iss!==issuer||claims.role!=="authenticated"||claims.is_anonymous!==false||
      !(claims.aud==="authenticated"||Array.isArray(claims.aud)&&claims.aud.includes("authenticated"))||
      !validUuid(claims.session_id)||!Number.isSafeInteger(claims.exp)||claims.exp<=t||
      !Number.isSafeInteger(claims.iat)||claims.iat>t+30||
      (claims.nbf!==undefined&&(!Number.isSafeInteger(claims.nbf)||claims.nbf>t)))invalid();
    let active=false;
    try{active=await sessionIsActive(user.id,claims.session_id);}catch{invalid();}
    if(active!==true)invalid();
    return Object.freeze({provider:"web",subject:user.id,sessionId:claims.session_id});
  };
}
