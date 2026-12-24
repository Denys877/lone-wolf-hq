// One-time, explicitly selected Render install command. NOT the normal start command.
// No database access until this service, branch, exact internal host and owner-approved
// confirmation are checked; never expose or log connection strings.
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {provisionRenderAlpha,DATABASE,OWNER} from "./render-alpha-provision.mjs";
import {createRenderAlphaServer} from "./render-alpha.mjs";
export const RENDER_ORIGIN="https://lone-wolf-clan-empire-test.onrender.com";
export const RENDER_DB_HOST="dpg-dcmihsjrjlhs73c10ctg-a";
const secretPattern=/^[A-Za-z0-9_-]{32,128}$/;
export function validateRenderService(env){
 if(env.RENDER!=="true"||env.IS_PULL_REQUEST!=="false"||
    env.RENDER_SERVICE_ID!=="srv-dcmirim8bjmc738e5un0"||
    env.RENDER_SERVICE_TYPE!=="web"||env.RENDER_EXTERNAL_URL!==RENDER_ORIGIN||
    env.RENDER_GIT_BRANCH!=="feature/clan-empire-v0.1"||
    env.RENDER_GIT_REPO_SLUG?.toLowerCase()!=="denys877/lone-wolf-hq")throw Error("wrong_render_service");
 const port=Number(env.PORT);
 if(!Number.isSafeInteger(port)||port<1||port>65535)throw Error("invalid_port");
 return port;
}
export function renderInstallConfig(env){
 const port=validateRenderService(env);
 if(env.ALPHA_PROVISION_CONFIRM!=="INITIALIZE_EMPTY_EMPIRE_ALPHA_TEST"||
    env.ALPHA_DB_PRIVATE_ACK!=="BLOCKED_EXTERNAL_IPS"||
    !secretPattern.test(env.ALPHA_RUNTIME_PASSWORD??""))throw Error("missing_install_confirmation");
 let u,ownerPassword;
 try{u=new URL(env.ALPHA_OWNER_INTERNAL_URL);ownerPassword=decodeURIComponent(u.password);}catch{throw Error("wrong_internal_database_url");}
 if(!["postgres:","postgresql:"].includes(u.protocol)||u.hostname!==RENDER_DB_HOST||
    (u.port!==""&&u.port!=="5432")||u.pathname!=="/"+DATABASE||u.username!==OWNER||
    !ownerPassword||ownerPassword===env.ALPHA_RUNTIME_PASSWORD||u.search||u.hash)throw Error("wrong_internal_database_url");
 return {port,runtimePassword:env.ALPHA_RUNTIME_PASSWORD,db:{host:RENDER_DB_HOST,port:5432,database:DATABASE,username:OWNER,password:ownerPassword,ssl:"require",prepare:false,max:2,connect_timeout:10,idle_timeout:10,onnotice(){}}};
}
async function run(){
 const config=renderInstallConfig(process.env);
 const {default:postgres}=await import("postgres");
 const sql=postgres(config.db);
 try{
  const result=await provisionRenderAlpha({sql,runtimePassword:config.runtimePassword,confirmed:true});
  if(!result.installed)throw Error("install_not_confirmed");
  console.log("RENDER_ALPHA_INSTALL_OK: 40 migrations; 45 templates; 0 accounts; game disabled. Remove owner secret and select normal gateway before any runtime activation.");
 }finally{await sql.end({timeout:5});}
 const server=createRenderAlphaServer();
 server.listen(config.port,"0.0.0.0",()=>console.log("Clan Empire test gateway listening; game disabled"));
 for(const signal of ["SIGTERM","SIGINT"])process.on(signal,()=>server.close(()=>process.exit(0)));
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 // Redact every raw error/connection detail. No fallbacks or automatic retries.
 run().catch(error=>{
  const message=error?.message??"";
  const safe=/^(wrong_render_service|invalid_port|missing_install_confirmation|wrong_internal_database_url|unsafe_or_nonempty_render_database|render_alpha_audit_failed|install_not_confirmed|migration_failed:release\/sql-draft\/clan-empire-v0[1-4]-[a-z0-9-]+\.sql:[0-9A-Z]{5}|migration_failed:server\/clan-empire\/render-alpha-roles\.sql:[0-9A-Z]{5})$/.test(message)?message:"installation_refused";
  console.error("RENDER_ALPHA_INSTALL_FAILED: "+safe);
  process.exitCode=1;
 });
}
