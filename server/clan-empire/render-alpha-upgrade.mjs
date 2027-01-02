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
import {moveDistrict,restoreSmallMap} from "./lair/move-district.mjs";
import {auditRenderRuntime} from "./render-alpha-runtime.mjs";
export const CONFIRM="UPGRADE_EMPIRE_ALPHA_WITHOUT_BACKUP";
// The way back to the small map, for the owner and only if the big one must be undone.
export const UNDO="RETURN_EMPIRE_ALPHA_TO_SMALL_MAP";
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
 {name:"welcome",file:"render-alpha-welcome.sql",digest:"fd8abf96a88a29a8615bf9c5c3abb68e27f011663249c01a75edc4a1da7d39fd",installed:fn("claim_recorded_referral_v1(uuid,text,integer)")},
 {name:"raid-loot",file:"render-alpha-raid-loot.sql",digest:"796c92bb8675bd0e6dbb9ab75c34ec2a484b6acad71efe71c3d834fc6ad30f07",installed:fn("raid_debit_v1(uuid,uuid,bigint,bigint,bigint)")},
 {name:"circles",file:"render-alpha-circles.sql",digest:"8128f047e563915e2218ea3745f21479ab73f1186c285d33a9d7e7d69680f4f3",installed:fn("read_circles_v1(text,text)")},
 {name:"hero",file:"render-alpha-hero.sql",digest:"939d24d331922d1016dcabcbf756d2b24b9796fff607f1173b2ef55d787b0655",installed:fn("change_hero_v1(uuid,text,text)")},
 {name:"memories",file:"render-alpha-memories.sql",digest:"8221ccd79f294863bc6acf8326ff6763535b65f1989fde1a1c5c87e9d1381850",installed:fn("read_fire_v1(text,text)")},
 {name:"looks",file:"render-alpha-looks.sql",digest:"a0304e839da3d0bcfd54d715a4208dda5089bff5afdac378cc37fc03ce25a997",installed:"exists(select 1 from pg_catalog.pg_constraint where conrelid='clan_empire.characters'::regclass and conname='characters_form_check' and pg_catalog.pg_get_constraintdef(oid) like '%shadow%')"},
 {name:"quests",file:"render-alpha-quests.sql",digest:"231f46f523f73592d6eb2a02fa5d1c83d0d396045f63b57b2ed52dadedc7a632",installed:fn("claim_quest_v1(uuid,text)")},
 {name:"yard",file:"render-alpha-yard.sql",digest:"6cb891b16ee967d4740b4708cad4cc1952e44cba5ff6ff3bf8ff7a90f657c9bf",installed:fn("read_yard_v1(text,text,text)")},
 {name:"prices",file:"render-alpha-prices.sql",digest:"84474d60393016ccc8fd9e6b09a78a395dbeb4222366df0af4445d19b76cb55d",installed:"(select prosrc like '%27000%' from pg_catalog.pg_proc where oid=to_regprocedure('clan_empire.debit_shop_gold(uuid,uuid,text)'))"},
 {name:"marked",file:"render-alpha-marked.sql",digest:"e0bfe1dab1f2c55c93d264c7b40f141fab171d2d03becedd00ea76345ea6664b",installed:"exists(select 1 from pg_catalog.pg_constraint where conrelid='clan_empire.characters'::regclass and conname='characters_form_check' and pg_catalog.pg_get_constraintdef(oid) like '%marked%')"},
 {name:"forts",file:"render-alpha-forts.sql",digest:"95c0e732e5e4a89414a61fb15fc14137b3ba8f593e77547b61554a703fb2b243",installed:fn("read_forts_v1(text,text)")},
 {name:"district",file:"render-alpha-district.sql",digest:"0d3e62382ac199a0f45a4efd227dc30e70bd991aa73dc964afb885978dc959b4",installed:fn("read_district_v1(text,text,integer)"),move:moveDistrict,changes:{characters:["lair_state"],forts:["state"]}},
 {name:"clan-levels",file:"render-alpha-clan-levels.sql",digest:"df0d3e928d29b96acc528ee9e305ad5f0d113d96c9141a0be231974985e49662",installed:fn("clan_size_v1(integer)")},
 {name:"clan-work",file:"render-alpha-clan-work.sql",digest:"9e9977442c71c8024120958936ef056481ebce8e35bddec60a0b938315891a25",installed:fn("read_clan_work_v1(text,text)")},
 {name:"guards",file:"render-alpha-guards.sql",digest:"a6f3667cdb39308316f6624cedc2ab0a96a5cef9ef2610ff608374a2da25a1da",installed:fn("save_guarded_v1(uuid,uuid,jsonb)")},
 {name:"burning",file:"render-alpha-burning.sql",digest:"e2bf8fdc6fcf824f740bb2f99d5678f7a403240b63891a692000a337bf1724e7",installed:"(select prosrc like '%{map,fire}%' from pg_catalog.pg_proc where oid=to_regprocedure('clan_empire.read_district_v1(text,text,integer)'))"},
 {name:"clan-hosts",file:"render-alpha-clan-hosts.sql",digest:"1fc05a311492d1688eb5fb1ca1b081373477908688d11c7d0509823dfc0831c5",installed:"exists(select 1 from pg_catalog.pg_attribute where attrelid='clan_empire.clan_offers'::regclass and attname='inviter' and not attisdropped)"},
 {name:"market",file:"render-alpha-market.sql",digest:"d706a21f6064a492a479bef8eb1ed5d690d67a076a943431dec6e1db7db64ca8",installed:fn("read_market_v1(text,text)")},
 {name:"forge",file:"render-alpha-forge.sql",digest:"3ed0d585e30b1a3580965b4c603efca11db70665545241edaee4f84822152662",installed:fn("read_forge_v1(text,text)")},
 {name:"sets",file:"render-alpha-sets.sql",digest:"1d16110a743580a23443cf336eac5804ba63cc5d65a745863b5d432d1fa4ab83",installed:fn("read_forge_v2(text,text)")},
 {name:"npc",file:"render-alpha-npc.sql",digest:"0a75341c47492c7c099c095b6cce5c5c9384b4752d82a7d4833ea0629266ccc3",installed:fn("npc_edit_v1(integer,jsonb,text)")},
 {name:"remedies",file:"render-alpha-remedies.sql",digest:"a495edd13842926ff7f5f65b3d201551862be93d9bfffc7783e66900e3ee5ef6",installed:fn("settle_health_v1()")},
 {name:"curve",file:"render-alpha-curve.sql",digest:"9deea68f0ab8d028f3b2fdbbbb7d4d5e471543b48e654bf281b4a5cc1c405002",installed:"(select prosrc like '%v_easy%' from pg_catalog.pg_proc where oid=to_regprocedure('clan_empire.level_of_v1(bigint,integer,integer)'))",changes:{characters:["total_xp"]}}
];
// "changes" names the only columns a migration may rewrite: the district gives
// new cells, the curve counts the experience anew. Both prove by themselves that
// nothing else in them has changed; every other column is compared below.
export function upgradeConfig(env){
 if(![CONFIRM,UNDO].includes(env.ALPHA_UPGRADE_CONFIRM)||Object.hasOwn(env,"ALPHA_PROVISION_CONFIRM")||Object.hasOwn(env,"ALPHA_POTIONS_UPGRADE_CONFIRM"))throw Error("missing_upgrade_confirmation");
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
// A migration may add kinds of things to the rules; the former kinds are still compared.
const GROWS={item_templates:"id=slot||'_'||rarity"};
// Rows and hashes of every table over the columns that existed at the start.
async function fingerprint(tx,columns,skip={}){
 const result={};
 for(const {name,list:all} of columns){
  const list=all.split(",").filter(c=>!skip[name]?.includes(c)).join(",");
  const [row]=await tx.unsafe(`select count(*)::int as n,md5(coalesce(string_agg(r,E'\\n' order by r),'')) as hash from (select (row(${list}))::text as r from clan_empire.${name} where ${GROWS[name]??"true"}) t`);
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
  // 29 tables of the first release, three more once clans exist, one for friends, two for invitations, two for the fire, one for the strongholds, three for the district, three for the work of the clans, one for the market, five for the wolves of the server.
  if(![29,32,33,34,35,37,38,41,42,44,45,47,50].includes(columns.length)||columns.some(c=>!/^[a-z][a-z0-9_]*$/.test(c.name)))throw Error("unexpected_schema");
  // The previous server is still running: no player write may slip in between.
  await tx.unsafe("lock table "+columns.map(c=>"clan_empire."+c.name).join(",")+" in access exclusive mode");
  const skip={};
  for(const m of MIGRATIONS)if(m.changes&&(await tx.unsafe(`select ${m.installed} as ok`))[0].ok!==true)for(const [table,list] of Object.entries(m.changes))skip[table]=[...skip[table]??[],...list];
  const before=await fingerprint(tx,columns,skip),applied=[];
  for(const m of MIGRATIONS){
   const check=async()=>(await tx.unsafe(`select ${m.installed} as ok`))[0].ok===true;
   if(await check())continue;
   await tx.unsafe(sources.get(m.name)).simple();
   if(m.move)await m.move(tx);
   if(!await check())throw Error("migration_incomplete");
   applied.push(m.name);
  }
  const after=await fingerprint(tx,columns,skip);
  if(JSON.stringify(after)!==JSON.stringify(before))throw Error("player_data_changed");
  await beforeCommit?.(tx,applied);
  return applied;
 });
}
// Lairs return to their former cells and keep everything earned since; the
// functions of the small map come from the reviewed files that made them.
export async function undoDistrict(sql,{beforeCommit}={}){
 const former=[];
 for(const [name,wanted] of [["map",["lock_world_v1","read_world_v1"]],["strikes",["lock_world_v2","read_world_v2"]],["forts",["lock_forts_v1"]]]){
  const source=await loadMigration(MIGRATIONS.find(m=>m.name===name));
  for(const f of wanted){
   const [body,...more]=source.match(new RegExp("^create function clan_empire\\."+f+"\\([\\s\\S]*?^(?:end )?\\$\\$;$","gm"))??[];
   if(!body||more.length)throw Error("migration_incomplete");
   former.push(body.replace("create function","create or replace function"));
  }
 }
 return sql.begin(async tx=>{
  const [id]=await tx.unsafe("select current_database() as db,session_user as login,current_user as role");
  if(id?.db!==DATABASE||id.login!==OWNER||id.role!==OWNER)throw Error("wrong_database_identity");
  await tx.unsafe("set local lock_timeout='15s'");
  if((await tx.unsafe(`select ${fn("read_district_v1(text,text,integer)")} as ok`))[0].ok!==true)return 0;
  await tx.unsafe("lock table clan_empire.characters,clan_empire.forts,clan_empire.map_taken,clan_empire.map_before in access exclusive mode");
  await tx.unsafe("drop index clan_empire.characters_district_home_v1,clan_empire.characters_sector_v1");
  const moved=await restoreSmallMap(tx);
  await tx.unsafe("create unique index characters_map_home_v1 on clan_empire.characters ((lair_state#>>'{map,home}')) where lair_state#>>'{map,home}' is not null");
  for(const body of former)await tx.unsafe(body).simple();
  await tx.unsafe(`drop function clan_empire.read_district_v1(text,text,integer);drop function clan_empire.lock_forts_v2(uuid,boolean);drop function clan_empire.lock_target_v1(uuid,integer,integer);
   drop function clan_empire.take_place_v1(uuid,integer,text,bigint);drop function clan_empire.count_homes_v1(uuid,integer,integer);drop function clan_empire.lock_homes_v1(uuid,integer);drop function clan_empire.own_account_v1(uuid);`).simple();
  // The strongholds as render-alpha-forts.sql made them, without the column of the district.
  const [body]=(await loadMigration(MIGRATIONS.find(m=>m.name==="forts"))).match(/^create function clan_empire\.forts_world_v1\([\s\S]*?^\$\$;$/m)??[];
  if(!body)throw Error("migration_incomplete");
  await tx.unsafe(body.replace("create function","create or replace function")).simple();
  await tx.unsafe("alter table clan_empire.forts drop column district;drop table clan_empire.map_taken;drop table clan_empire.map_before;drop table clan_empire.districts").simple();
  await beforeCommit?.(tx);
  return moved;
 });
}
async function upgrade(env){
 const c=upgradeConfig(env),gift=Object.hasOwn(env,"ALPHA_GIFT")?giftOrder(env.ALPHA_GIFT):null;
 const {default:postgres}=await import("postgres");
 const owner=postgres({...c.db,max:1});
 try{
  if(env.ALPHA_UPGRADE_CONFIRM===UNDO){
   console.log("RENDER_ALPHA_UNDO_OK: "+await undoDistrict(owner)+" lairs are back on the small map. Now deploy the commit that ran before the district.");
   return false;
  }
  const applied=await applyAlphaUpgrade(owner);
  console.log("RENDER_ALPHA_UPGRADE_OK: applied "+(applied.join(", ")||"nothing new")+"; everything the players own is unchanged.");
  if(gift)console.log("RENDER_ALPHA_GIFT_OK: "+await giveGift(owner,gift)+" "+gift.material+" x"+gift.amount+".");
 }finally{await owner.end({timeout:5});}
 const runtime=postgres({...c.db,username:LOGIN,password:c.runtimePassword,max:1});
 try{await auditRenderRuntime(runtime);}finally{await runtime.end({timeout:5});}
 console.log("Now delete ALPHA_OWNER_INTERNAL_URL, ALPHA_UPGRADE_CONFIRM, ALPHA_DB_PRIVATE_ACK and ALPHA_GIFT in Render Environment.");
}
async function run(){
 if(Object.hasOwn(process.env,"ALPHA_UPGRADE_CONFIRM")&&await upgrade(process.env)===false)return;
 const game=spawn(process.execPath,[fileURLToPath(new URL("./render-alpha-runtime.mjs",import.meta.url))],{stdio:"inherit",env:gameEnv(process.env)});
 for(const signal of ["SIGTERM","SIGINT"])process.on(signal,()=>game.kill(signal));
 game.once("error",()=>{console.error("RENDER_ALPHA_UPGRADE_FAILED: game_not_started");process.exit(1);});
 game.once("exit",code=>process.exit(code??1));
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 run().catch(error=>{
  const message=error?.message??"";
  // Never print driver errors: they can carry connection details.
  const safe=/^(wrong_render_service|invalid_port|missing_upgrade_confirmation|missing_install_confirmation|wrong_internal_database_url|wrong_database_identity|unexpected_schema|migration_[a-z_]+|district_[a-z_]+|player_data_changed|gift_[a-z_]+|runtime_audit_failed)$/.test(message)?message:/^[0-9A-Z]{5}$/.test(error?.code??"")?"database_"+error.code:"upgrade_refused";
  console.error("RENDER_ALPHA_UPGRADE_FAILED: "+safe);
  process.exitCode=1;
 });
}
