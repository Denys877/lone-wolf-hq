// One-time owner task only. Never import into the web process or a build.
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {RENDER_DB_HOST} from "./render-alpha-install.mjs";
import {DATABASE,OWNER} from "./render-alpha-provision.mjs";
async function install(){
 const source=(await readFile(new URL("./render-alpha-sale.sql",import.meta.url),"utf8")).trimEnd()+"\n";
 if(createHash("sha256").update(source).digest("hex")!=="b980fbeff02b4ff31c96ad02833a7e33d71a6ce5437abe72f0de984d90ff3111")throw Error();
 const u=new URL(process.env.ALPHA_OWNER_INTERNAL_URL);
 if(!["postgres:","postgresql:"].includes(u.protocol)||u.username!==OWNER||!u.password||u.hostname!==RENDER_DB_HOST||
    (u.port&&u.port!=="5432")||u.pathname!=="/"+DATABASE||u.search||u.hash)throw Error();
 const {default:postgres}=await import("postgres");
 const sql=postgres({host:RENDER_DB_HOST,database:DATABASE,username:OWNER,password:decodeURIComponent(u.password),
  port:5432,ssl:"require",prepare:false,max:1,connect_timeout:10,onnotice(){}});
 try{
  await sql.begin(async tx=>{
   const [r]=await tx.unsafe("select current_database() as db, current_user as owner, pg_get_userbyid(relowner) as table_owner from pg_class where oid='clan_empire.inventory_items'::regclass");
   if(r.db!==DATABASE||r.owner!==OWNER||r.table_owner!==OWNER)throw Error();
   const [prior]=await tx.unsafe("select to_regprocedure('clan_empire.sell_bag_item_v1(uuid,uuid)') is not null as installed");
   if(!prior.installed)await tx.unsafe(source.replace(/^begin;$/m,"").replace(/^commit;$/m,"")).simple();
   const [check]=await tx.unsafe(`select has_function_privilege('render_alpha_inventory','clan_empire.sell_bag_item_v1(uuid,uuid)','EXECUTE') as allowed,
    exists(select 1 from pg_policies where schemaname='clan_empire' and tablename='inventory_items' and policyname='active_inventory_only' and permissive='RESTRICTIVE') as filtered`);
   if(!check.allowed||!check.filtered)throw Error();
  });
  console.log("BAG_SALE_READY");
 }finally{await sql.end({timeout:5});}
}
install().catch(()=>{console.error("BAG_SALE_INSTALL_FAILED");process.exitCode=1;});
