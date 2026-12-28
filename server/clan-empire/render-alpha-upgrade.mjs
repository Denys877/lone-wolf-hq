// Start command for the existing private Render alpha. With the one-time
// confirmation it first applies every missing owner migration in ONE
// transaction, then starts the normal game in a process that never sees the
// owner secret. Without the confirmation it only starts the game.
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {spawn} from "node:child_process";
import {fileURLToPath,pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {renderInstallConfig} from "./render-alpha-install.mjs";
import {DATABASE,OWNER,LOGIN} from "./render-alpha-provision.mjs";
import {giftOrder,giveGift} from "./render-alpha-gift.mjs";
import {auditRenderRuntime} from "./render-alpha-runtime.mjs";
export const CONFIRM="UPGRADE_EMPIRE_ALPHA_WITHOUT_BACKUP";
const fn=signature=>`to_regprocedure('clan_empire.${signature}') is not null`;
// Order matters; "installed" makes a repeated start harmless.
export const MIGRATIONS=[
 {name:"potions",file:"render-alpha-potions-upgrade.sql",digest:"39db769189c926fb1f36ac21a1997e628e726a14b56950134d11c88c823c0cb2",installed:"exists(select 1 from pg_catalog.pg_roles where rolname='render_alpha_potion')"},
 {name:"sale",file:"render-alpha-sale.sql",digest:"b980fbeff02b4ff31c96ad02833a7e33d71a6ce5437abe72f0de984d90ff3111",installed:fn("sell_bag_item_v1(uuid,uuid)")},
 {name:"battle",file:"render-alpha-battle.sql",digest:"ad00d8870bc215443d363d1cebf4b76167dae33945f76e7fe6cf707e6c92f5bf",installed:"exists(select 1 from pg_catalog.pg_attribute where attrelid='clan_empire.characters'::regclass and attname='active_hunt' and not attisdropped)"},
 {name:"bosses",file:"render-alpha-bosses.sql",digest:"aa5a002bdae8eb7f400d7c993769ae109d486531eb6f96afb6ecc63f77651652",installed:fn("read_hunt_wins_v1(text,text)")},
 {name:"wilds",file:"render-alpha-wilds.sql",digest:"652689d02a3affe7178b61ad5f189cd36a62deb1f42cbd6c5f92b77b6f185f8a",installed:fn("read_wild_state_v1(text,text)")},
 {name:"lair",file:"render-alpha-lair.sql",digest:"db3c90edf12541d3537169ecdf6f82a0377a01633b31b6ac385cd44b0b876b32",installed:fn("read_lair_state_v1(text,text)")},
 {name:"map",file:"render-alpha-map.sql",digest:"25c7645c3ad4f5da47bdc706f39dce0e8c4220e9cce675e8a276393a6a4cbf66",installed:fn("read_world_v1(text,text)")},
 {name:"strikes",file:"render-alpha-strikes.sql",digest:"4edec919330674c63a1ca216c7e05bdeae3cca8a32599d56264374b537e7bbbe",installed:fn("read_world_v2(text,text)")},
 {name:"world-boss",file:"render-alpha-world-boss.sql",digest:"2070757495c8595baaa3eebeb8c9e762aeacf9d146294efcf09caabfa34c6dc6",installed:fn("read_boss_v1(text,text)")},
 {name:"clans",file:"render-alpha-clans.sql",digest:"054383a7706f47cf7669116eaf3077b8fb4aa29159b71954d25d5688c63d72e9",installed:fn("read_banners_v1(text,text)")},
 {name:"friends",file:"render-alpha-friends.sql",digest:"4f93de20573de2ac7013048f5aad53a33d539d8d91658223f30209f4a066c973",installed:fn("read_players_v1(text,text,text)")},
 {name:"referrals",file:"render-alpha-referrals.sql",digest:"1a275487ed59091f07c6746052db4a0ccf28746a8ad0a268ef6c118b963ca906",installed:fn("read_pack_leaders_v1(text,text)")},
 {name:"inviter",file:"render-alpha-inviter.sql",digest:"7e876416fd65993f71e17ff96b8670672e3d847d7ae302a0b9b6ab7bb54988c8",installed:fn("answer_inviter_v1(text,text,text)")},
 {name:"hero",file:"render-alpha-hero.sql",digest:"939d24d331922d1016dcabcbf756d2b24b9796fff607f1173b2ef55d787b0655",installed:fn("change_hero_v1(uuid,text,text)")},
 {name:"memories",file:"render-alpha-memories.sql",digest:"8221ccd79f294863bc6acf8326ff6763535b65f1989fde1a1c5c87e9d1381850",installed:fn("read_fire_v1(text,text)")},
 {name:"looks",file:"render-alpha-looks.sql",digest:"a0304e839da3d0bcfd54d715a4208dda5089bff5afdac378cc37fc03ce25a997",installed:"exists(select 1 from pg_catalog.pg_constraint where conrelid='clan_empire.characters'::regclass and conname='characters_form_check' and pg_catalog.pg_get_constraintdef(oid) like '%shadow%')"},
 {name:"quests",file:"render-alpha-quests.sql",digest:"231f46f523f73592d6eb2a02fa5d1c83d0d396045f63b57b2ed52dadedc7a632",installed:fn("claim_quest_v1(uuid,text)")},
 {name:"yard",file:"render-alpha-yard.sql",digest:"6cb891b16ee967d4740b4708cad4cc1952e44cba5ff6ff3bf8ff7a90f657c9bf",installed:fn("read_yard_v1(text,text,text)")},
 {name:"prices",file:"render-alpha-prices.sql",digest:"84474d60393016ccc8fd9e6b09a78a395dbeb4222366df0af4445d19b76cb55d",installed:"(select prosrc like '%27000%' from pg_catalog.pg_proc where oid=to_regprocedure('clan_empire.debit_shop_gold(uuid,uuid,text)'))"},
 {name:"marked",file:"render-alpha-marked.sql",digest:"e0bfe1dab1f2c55c93d264c7b40f141fab171d2d03becedd00ea76345ea6664b",installed:"exists(select 1 from pg_catalog.pg_constraint where conrelid='clan_empire.characters'::regclass and conname='characters_form_check' and pg_catalog.pg_get_constraintdef(oid) like '%marked%')"},
 {name:"forts",file:"render-alpha-forts.sql",digest:"95c0e732e5e4a89414a61fb15fc14137b3ba8f593e77547b61554a703fb2b243",installed:fn("read_forts_v1(text,text)")}
];
export function upgradeConfig(env){
 if(env.ALPHA_UPGRADE_CONFIRM!==CONFIRM||Object.hasOwn(env,"ALPHA_PROVISION_CONFIRM")||Object.hasOwn(env,"ALPHA_POTIONS_UPGRADE_CONFIRM"))throw Error("missing_upgrade_confirmation");
 // Reuses the exact service, host, database, owner and TLS checks only.
 return renderInstallConfig({...env,ALPHA_PROVISION_CONFIRM:"INITIALIZE_EMPTY_EMPIRE_ALPHA_TEST"});
}
export function gameEnv(env){
 const clean={...env};
 for(const name of ["ALPHA_OWNER_INTERNAL_URL","ALPHA_UPGRADE_CONFIRM","ALPHA_DB_PRIVATE_ACK","ALPHA_GIFT"])delete clean[name];
 return clean;
}
export async function loadMigration({file,digest}){
 const source=(await readFile(new URL("./"+file,import.meta.url),"utf8")).trimEnd()+"\n";
 if(createHash("sha256").update(source).digest("hex")!==digest)throw Error("migration_digest_mismatch");
 if((source.match(/^begin;$/gm)??[]).length!==1||(source.match(/^commit;$/gm)??[]).length!==1)throw Error("migration_transaction_missing");
 return source.replace(/^begin;$/m,"").replace(/^commit;$/m,"");
}
// Rows and hashes of every table over the columns that existed at the start.
async function fingerprint(tx,columns){
 const result={};
 for(const {name,list} of columns){
  const [row]=await tx.unsafe(`select count(*)::int as n,md5(coalesce(string_agg(r,E'\\n' order by r),'')) as hash from (select (row(${list}))::text as r from clan_empire.${name}) t`);
  result[name]=row.n+":"+row.hash;
 }
 return result;
}
// Any error, including a single changed player value, rolls everything back.
export async function applyAlphaUpgrade(sql,{beforeCommit}={}){
 const sources=new Map();
 for(const m of MIGRATIONS)sources.set(m.name,await loadMigration(m));
 return sql.begin(async tx=>{
  const [id]=await tx.unsafe("select current_database() as db,session_user as login,current_user as role");
  if(id?.db!==DATABASE||id.login!==OWNER||id.role!==OWNER)throw Error("wrong_database_identity");
  await tx.unsafe("set local lock_timeout='15s'");
  const columns=await tx.unsafe("select c.relname as name,string_agg(quote_ident(a.attname),',' order by a.attnum) as list from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace join pg_catalog.pg_attribute a on a.attrelid=c.oid and a.attnum>0 and not a.attisdropped where n.nspname='clan_empire' and c.relkind='r' group by c.relname order by c.relname");
  // 29 tables of the first release, three more once clans exist, one for friends, two for invitations, two for the fire, one for the strongholds.
  if(![29,32,33,34,35,37,38].includes(columns.length)||columns.some(c=>!/^[a-z][a-z0-9_]*$/.test(c.name)))throw Error("unexpected_schema");
  // The previous server is still running: no player write may slip in between.
  await tx.unsafe("lock table "+columns.map(c=>"clan_empire."+c.name).join(",")+" in access exclusive mode");
  const before=await fingerprint(tx,columns),applied=[];
  for(const m of MIGRATIONS){
   const check=async()=>(await tx.unsafe(`select ${m.installed} as ok`))[0].ok===true;
   if(await check())continue;
   await tx.unsafe(sources.get(m.name)).simple();
   if(!await check())throw Error("migration_incomplete");
   applied.push(m.name);
  }
  const after=await fingerprint(tx,columns);
  if(JSON.stringify(after)!==JSON.stringify(before))throw Error("player_data_changed");
  await beforeCommit?.(tx,applied);
  return applied;
 });
}
async function upgrade(env){
 const c=upgradeConfig(env),gift=Object.hasOwn(env,"ALPHA_GIFT")?giftOrder(env.ALPHA_GIFT):null;
 const {default:postgres}=await import("postgres");
 const owner=postgres({...c.db,max:1});
 try{
  const applied=await applyAlphaUpgrade(owner);
  console.log("RENDER_ALPHA_UPGRADE_OK: applied "+(applied.join(", ")||"nothing new")+"; player rows unchanged.");
  if(gift)console.log("RENDER_ALPHA_GIFT_OK: "+await giveGift(owner,gift)+" "+gift.material+" x"+gift.amount+".");
 }finally{await owner.end({timeout:5});}
 const runtime=postgres({...c.db,username:LOGIN,password:c.runtimePassword,max:1});
 try{await auditRenderRuntime(runtime);}finally{await runtime.end({timeout:5});}
 console.log("Now delete ALPHA_OWNER_INTERNAL_URL, ALPHA_UPGRADE_CONFIRM, ALPHA_DB_PRIVATE_ACK and ALPHA_GIFT in Render Environment.");
}
async function run(){
 if(Object.hasOwn(process.env,"ALPHA_UPGRADE_CONFIRM"))await upgrade(process.env);
 const game=spawn(process.execPath,[fileURLToPath(new URL("./render-alpha-runtime.mjs",import.meta.url))],{stdio:"inherit",env:gameEnv(process.env)});
 for(const signal of ["SIGTERM","SIGINT"])process.on(signal,()=>game.kill(signal));
 game.once("error",()=>{console.error("RENDER_ALPHA_UPGRADE_FAILED: game_not_started");process.exit(1);});
 game.once("exit",code=>process.exit(code??1));
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 run().catch(error=>{
  const message=error?.message??"";
  // Never print driver errors: they can carry connection details.
  const safe=/^(wrong_render_service|invalid_port|missing_upgrade_confirmation|missing_install_confirmation|wrong_internal_database_url|wrong_database_identity|unexpected_schema|migration_[a-z_]+|player_data_changed|gift_[a-z_]+|runtime_audit_failed)$/.test(message)?message:/^[0-9A-Z]{5}$/.test(error?.code??"")?"database_"+error.code:"upgrade_refused";
  console.error("RENDER_ALPHA_UPGRADE_FAILED: "+safe);
  process.exitCode=1;
 });
}
