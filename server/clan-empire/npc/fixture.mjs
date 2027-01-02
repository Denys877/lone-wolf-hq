// Only for tests: the whole server of the game on a disposable local database.
// Never accepts connection URLs.
import {createHash,randomBytes,randomUUID} from "node:crypto";
import postgres from "postgres";
import {provisionRenderAlpha} from "../render-alpha-provision.mjs";
import {MIGRATIONS,applyAlphaUpgrade,loadMigration} from "../render-alpha-upgrade.mjs";
import {createRenderAlphaDriver} from "../closed-alpha-driver.mjs";
import {createClosedAlpha} from "../closed-alpha.mjs";
import {createAccess} from "../access.mjs";
import {createMemoryRateLimiter} from "../memory-rate-limiter.mjs";
import * as runtimeParts from "../render-alpha-runtime.mjs";
import {createNpcs} from "./wire.mjs";
import {isNpcSubject} from "./settings.mjs";
export const origin="https://fixture.onrender.com",hash=s=>createHash("sha256").update(s).digest("hex"),OWNER_ID="83000";
export async function world({port,limit=50,before,skip=["npc"]}){
 if(process.env.GITHUB_ACTIONS!=="true"||!Number.isInteger(port)||port<1||port>65535)throw Error("disposable_ci_only");
 const connect=(username,password,max=4)=>postgres({host:"127.0.0.1",port,database:"empire_alpha_test",username,password,ssl:false,max,prepare:false,onnotice(){}});
 const owner=connect("empire_alpha_owner","local-owner-only"),password=randomBytes(32).toString("hex");
 await provisionRenderAlpha({sql:owner,runtimePassword:password,confirmed:true});
 for(const m of MIGRATIONS.filter(m=>!skip.includes(m.name)))if((await owner.unsafe(`select ${m.installed} as ok`))[0].ok!==true){const text=await loadMigration(m);await owner.begin(async tx=>{await tx.unsafe(text).simple();await m.move?.(tx);});}
 const runtime=connect("render_alpha_login",password),w={owner,runtime,tokens:new Map(),bells:[]},p=n=>runtimeParts["create"+n+"Probe"](runtime),yes=async()=>true;
 const driver=createRenderAlphaDriver({sql:runtime,loginRole:"render_alpha_login",database:"empire_alpha_test"});
 // A second server of the same game is only a second call of this function.
 w.server=(options={})=>{
  const npcAvailable=p("Npc"),npcs=createNpcs({roleQuery:options.roleQuery?.(driver.roleQuery)??driver.roleQuery,available:npcAvailable,admins:[OWNER_ID],origin});
  const access=createAccess({listed:()=>false,blocked:isNpcSubject,invite:"i".repeat(16),limit,roleQuery:driver.roleQuery,countPlayers:async()=>await npcs.people()});
  const handle=createClosedAlpha({npcs:npcs.hooks,enabled:true,botToken:"fixture",origin,...driver,rateSecret:"x".repeat(64),rateLimit:createMemoryRateLimiter({player:100000,global:1000000}),extended:true,invite:"i".repeat(16),
   post:async(...a)=>{w.bells.push(a);return true;},allowSubject:async s=>isNpcSubject(s)||access.allow(s),
   salesAvailable:yes,battlesAvailable:p("Battle"),bossesAvailable:p("Boss"),wildsAvailable:p("Wild"),lairsAvailable:p("Lair"),mapAvailable:p("Map"),strikesAvailable:p("Strike"),worldBossAvailable:p("WorldBoss"),clansAvailable:p("Clan"),
   clanWorkAvailable:p("ClanWork"),clanPerksAvailable:p("ClanPerk"),guardsAvailable:p("Guard"),marketAvailable:p("Market"),forgeAvailable:p("Forge"),setsAvailable:p("Sets"),fortsAvailable:p("Fort"),playersAvailable:p("Player"),
   invitesAvailable:p("Invite"),inviterAvailable:p("Inviter"),circlesAvailable:p("Circle"),heroAvailable:p("Hero"),fireAvailable:p("Fire"),questsAvailable:p("Quest"),yardsAvailable:p("Yard"),pricesAvailable:p("Price"),remediesAvailable:p("Remedy")});
  const ingress=runtimeParts.createRenderAlphaIngress({handle,botToken:"fixture",origin,allowSubject:access.allow,admit:access.admit,roleQuery:driver.roleQuery});
  const pack=npcs.begin(handle,{report:s=>{(w.reports??=[]).push(s);},...options.scheduler}),request=(path,body)=>new Request(origin+"/v1/"+path,{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify(body)});
  const call=async(token,path,body={})=>{const r=await ingress(request(path,{...body,proof:token}),{rateKey:"x"}),d=await r.json();return r.ok?Object.values(d)[0]:{error:d.error,status:r.status};};
  return {npcs,store:npcs.store,access,handle,ingress,pack,call,admin:(action,data={},token=w.tokens.get(OWNER_ID))=>call(token,"npc/admin",{action,data:JSON.stringify(data)})};
 };
 w.player=async(subject,name)=>{
  const [{id}]=await owner.unsafe("select clan_empire.register_verified_identity('telegram',$1,$2,'black') as id",[subject,name]),token=randomBytes(32).toString("base64url");
  await owner.unsafe("insert into clan_empire.telegram_sessions(token_hash,proof_hash,subject,issued_at,expires_at) select $1,$2,$3,t,t+interval '8 hours' from (select clock_timestamp() as t) n",[hash(token),hash("p"+subject+token),subject]);
  w.tokens.set(subject,token);return {id,token,subject,name};
 };
 w.upgrade=()=>applyAlphaUpgrade(owner);
 w.wolf=async slug=>(await owner.unsafe("select n.*,c.nickname,c.lair_state as state,c.total_xp::int as xp,c.energy,w.gold::int,w.crystals::int from clan_empire.npc_profiles n join clan_empire.characters c using(account_id) left join clan_empire.wallets w using(account_id) where slug=$1",[slug]))[0];
 w.lair=async(id,change)=>{const [r]=await owner.unsafe("select lair_state as s from clan_empire.characters where account_id=$1",[id]),copy=structuredClone(r.s),s=change(copy)??copy;await owner.unsafe("update clan_empire.characters set lair_state=$2::text::jsonb where account_id=$1",[id,JSON.stringify(s)]);return s;};
 w.gold=(id,gold,crystals=5)=>owner.unsafe("insert into clan_empire.wallets(account_id,gold,crystals) values($1,$2,$3) on conflict(account_id) do update set gold=$2,crystals=$3",[id,gold,crystals]);
 w.stock=(id,all)=>Promise.all(Object.entries(all).map(([k,n])=>owner.unsafe("insert into clan_empire.material_stock(account_id,material_id,quantity) values($1,$2,$3) on conflict(account_id,material_id) do update set quantity=$3",[id,k,n])));
 w.wake=(...slugs)=>owner.unsafe("update clan_empire.npc_profiles set next_at=case when slug=any($1) then clock_timestamp()-interval '1 second' else clock_timestamp()+interval '1 day' end,lease=null,lease_until=null",[slugs]);
 w.logs=async slug=>owner.unsafe("select l.kind,l.action,l.note,l.dry from clan_empire.npc_action_logs l join clan_empire.npc_profiles n using(account_id) where n.slug=$1 order by l.id",[slug]);
 // Time passes for every lair, squad and wolf at once: all moments move into the past.
 w.pass=async ms=>{
  const back=v=>typeof v==="number"&&v>1.6e12?v-ms:Array.isArray(v)?v.map(back):v&&typeof v==="object"?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,back(x)])):v,cut=ms/1000;
  for(const r of await owner.unsafe("select account_id as id,lair_state as l,wild_state as w from clan_empire.characters"))await owner.unsafe("update clan_empire.characters set lair_state=$2::text::jsonb,wild_state=$3::text::jsonb,created_at=created_at-make_interval(secs=>$4),health_at=health_at-make_interval(secs=>$4),energy_at=energy_at-make_interval(secs=>$4) where account_id=$1",[r.id,r.l&&JSON.stringify(back(r.l)),r.w&&JSON.stringify(back(r.w)),cut]);
  await owner.unsafe("update clan_empire.inventory_items set forge_until=forge_until-$1 where forge_until is not null",[ms]);
  await owner.unsafe("update clan_empire.map_taken set until=until-$1",[ms]);
  await owner.unsafe("update clan_empire.npc_profiles set next_at=next_at-make_interval(secs=>$1),seen_at=seen_at-make_interval(secs=>$1),lease_until=lease_until-make_interval(secs=>$1),memo=case when memo ? 'seen' then jsonb_set(memo,'{seen}',to_jsonb((memo->>'seen')::bigint-$2::bigint)) else memo end",[cut,ms]);
  await owner.unsafe("update clan_empire.npc_memory set last_at=last_at-make_interval(secs=>$1)",[cut]);
  await owner.unsafe("update clan_empire.npc_attack_limits set at=at-make_interval(secs=>$1)",[cut]);
 };
 w.close=async()=>{await runtime.end({timeout:1});await owner.end({timeout:1});};
 await before?.(w);
 w.uuid=randomUUID;
 return w;
}
