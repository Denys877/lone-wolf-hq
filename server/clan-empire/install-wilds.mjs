// One-time owner task only. Never import into the web process or a build.
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {RENDER_DB_HOST} from "./render-alpha-install.mjs";
import {DATABASE,OWNER} from "./render-alpha-provision.mjs";
async function install(){
 const source=(await readFile(new URL("./render-alpha-wilds.sql",import.meta.url),"utf8")).trimEnd()+"\n";
 if(createHash("sha256").update(source).digest("hex")!=="652689d02a3affe7178b61ad5f189cd36a62deb1f42cbd6c5f92b77b6f185f8a")throw Error();
 const u=new URL(process.env.ALPHA_OWNER_INTERNAL_URL);
 if(!["postgres:","postgresql:"].includes(u.protocol)||u.username!==OWNER||!u.password||u.hostname!==RENDER_DB_HOST||
    (u.port&&u.port!=="5432")||u.pathname!=="/"+DATABASE||u.search||u.hash)throw Error();
 const {default:postgres}=await import("postgres");
 const sql=postgres({host:RENDER_DB_HOST,database:DATABASE,username:OWNER,password:decodeURIComponent(u.password),
  port:5432,ssl:"require",prepare:false,max:1,connect_timeout:10,onnotice(){}});
 try{
  await sql.begin(async tx=>{
   const [r]=await tx.unsafe("select current_database() as db, current_user as owner, pg_get_userbyid(relowner) as table_owner from pg_class where oid='clan_empire.characters'::regclass");
   if(r.db!==DATABASE||r.owner!==OWNER||r.table_owner!==OWNER)throw Error();
   const [prior]=await tx.unsafe("select to_regprocedure('clan_empire.read_wild_state_v1(text,text)') is not null as installed");
   if(!prior.installed)await tx.unsafe(source.replace(/^begin;$/m,"").replace(/^commit;$/m,"")).simple();
   const [check]=await tx.unsafe("select has_function_privilege('clan_empire_snapshot_v2_runtime','clan_empire.read_wild_state_v1(text,text)','EXECUTE') as allowed");
   if(!check.allowed)throw Error();
  });
  console.log("WILD_HUNT_READY");
 }finally{await sql.end({timeout:5});}
}
install().catch(()=>{console.error("WILD_HUNT_INSTALL_FAILED");process.exitCode=1;});
