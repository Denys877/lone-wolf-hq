// One-time owner task only. Never import into the web process or a build.
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {RENDER_DB_HOST} from "./render-alpha-install.mjs";
import {DATABASE,OWNER} from "./render-alpha-provision.mjs";
async function install(){
 const source=(await readFile(new URL("./render-alpha-bosses.sql",import.meta.url),"utf8")).trimEnd()+"\n";
 if(createHash("sha256").update(source).digest("hex")!=="aa5a002bdae8eb7f400d7c993769ae109d486531eb6f96afb6ecc63f77651652")throw Error();
 const u=new URL(process.env.ALPHA_OWNER_INTERNAL_URL);
 if(!["postgres:","postgresql:"].includes(u.protocol)||u.username!==OWNER||!u.password||u.hostname!==RENDER_DB_HOST||
    (u.port&&u.port!=="5432")||u.pathname!=="/"+DATABASE||u.search||u.hash)throw Error();
 const {default:postgres}=await import("postgres");
 const sql=postgres({host:RENDER_DB_HOST,database:DATABASE,username:OWNER,password:decodeURIComponent(u.password),
  port:5432,ssl:"require",prepare:false,max:1,connect_timeout:10,onnotice(){}});
 try{
  await sql.begin(async tx=>{
   const [r]=await tx.unsafe("select current_database() as db, current_user as owner, pg_get_userbyid(relowner) as table_owner from pg_class where oid='clan_empire.hunt_receipts'::regclass");
   if(r.db!==DATABASE||r.owner!==OWNER||r.table_owner!==OWNER)throw Error();
   const [prior]=await tx.unsafe("select to_regprocedure('clan_empire.read_hunt_wins_v1(text,text)') is not null as installed");
   if(!prior.installed)await tx.unsafe(source.replace(/^begin;$/m,"").replace(/^commit;$/m,"")).simple();
   const [check]=await tx.unsafe("select has_function_privilege('clan_empire_snapshot_v2_runtime','clan_empire.read_hunt_wins_v1(text,text)','EXECUTE') as allowed");
   if(!check.allowed)throw Error();
  });
  console.log("BOSSES_READY");
 }finally{await sql.end({timeout:5});}
}
install().catch(()=>{console.error("BOSSES_INSTALL_FAILED");process.exitCode=1;});
