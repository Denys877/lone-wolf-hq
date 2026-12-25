// One-time owner task only. Never import into the web process or a build.
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {RENDER_DB_HOST} from "./render-alpha-install.mjs";
import {DATABASE,OWNER} from "./render-alpha-provision.mjs";
async function install(){
 const source=(await readFile(new URL("./render-alpha-battle.sql",import.meta.url),"utf8")).trimEnd()+"\n";
 if(createHash("sha256").update(source).digest("hex")!=="ad00d8870bc215443d363d1cebf4b76167dae33945f76e7fe6cf707e6c92f5bf")throw Error();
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
   const [prior]=await tx.unsafe("select exists(select 1 from pg_catalog.pg_attribute where attrelid='clan_empire.characters'::regclass and attname='active_hunt' and not attisdropped) as installed");
   if(!prior.installed)await tx.unsafe(source.replace(/^begin;$/m,"").replace(/^commit;$/m,"")).simple();
   const [check]=await tx.unsafe("select has_column_privilege('render_alpha_hunt','clan_empire.characters','active_hunt','UPDATE') as allowed");
   if(!check.allowed)throw Error();
  });
  console.log("BATTLE_SAVE_READY");
 }finally{await sql.end({timeout:5});}
}
install().catch(()=>{console.error("BATTLE_SAVE_INSTALL_FAILED");process.exitCode=1;});
