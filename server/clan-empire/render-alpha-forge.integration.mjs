// The forge on the real gateway and a disposable local database: nothing is paid
// twice, lost or created. Never accepts connection URLs.
import assert from "node:assert/strict";
import {createHash,randomBytes,randomUUID} from "node:crypto";
import {once} from "node:events";
import postgres from "postgres";
import {provisionRenderAlpha} from "./render-alpha-provision.mjs";
import {MIGRATIONS,applyAlphaUpgrade,loadMigration} from "./render-alpha-upgrade.mjs";
import {createRenderAlphaDriver} from "./closed-alpha-driver.mjs";
import {createClosedAlpha} from "./closed-alpha.mjs";
import {createRenderAlphaServer} from "./render-alpha.mjs";
import * as probes from "./render-alpha-runtime.mjs";
import {newLair} from "./lair/rules.mjs";
import {parseSnapshotV2} from "../../release/clan-empire-preview/snapshot-client.mjs";
import {breakOf,isForgeReceipt,statAt,stepOf} from "../../release/clan-empire-preview/forge-world.mjs";
const port=Number(process.env.PG_TEST_PORT);
if(process.env.GITHUB_ACTIONS!=="true"||!Number.isInteger(port)||port<1||port>65535)throw Error("disposable_ci_only");
const connect=(username,password,max=4)=>postgres({host:"127.0.0.1",port,database:"empire_alpha_test",username,password,ssl:false,max,prepare:false,onnotice(){}});
const origin="https://fixture.onrender.com",hash=s=>createHash("sha256").update(s).digest("hex"),HOUR=3600000;
const owner=connect("empire_alpha_owner","local-owner-only"),password=randomBytes(32).toString("hex");let runtime,server;
try{
 await provisionRenderAlpha({sql:owner,runtimePassword:password,confirmed:true});
 for(const m of MIGRATIONS.slice(0,-5))if((await owner.unsafe(`select ${m.installed} as ok`))[0].ok!==true){const text=await loadMigration(m);await owner.begin(async tx=>{await tx.unsafe(text).simple();await m.move?.(tx);});}
 runtime=connect("render_alpha_login",password);
 const driver=createRenderAlphaDriver({sql:runtime,loginRole:"render_alpha_login",database:"empire_alpha_test"}),p=n=>probes["create"+n+"Probe"](runtime),yes=async()=>true;
 const handle=createClosedAlpha({enabled:true,botToken:"fixture",origin,...driver,rateSecret:"x".repeat(64),rateLimit:yes,extended:true,random:()=>.9,allowSubject:s=>["83000","83001"].includes(s),
  salesAvailable:yes,battlesAvailable:p("Battle"),wildsAvailable:p("Wild"),lairsAvailable:p("Lair"),mapAvailable:p("Map"),strikesAvailable:p("Strike"),forgeAvailable:p("Forge")});
 server=createRenderAlphaServer({enabled:true,origin,handle,deriveRateKey:()=>"fixture"});server.listen(0,"127.0.0.1");await once(server,"listening");
 const ids=[],tokens=[],now=Date.now();
 for(let i=0;i<2;i++){
  const [{id}]=await owner.unsafe("select clan_empire.register_verified_identity('telegram',$1,$2,'black') as id",[String(83000+i),"Wolf "+i]);ids.push(id);tokens.push(randomBytes(32).toString("base64url"));
  await owner.unsafe("update clan_empire.characters set lair_state=$2::text::jsonb,total_xp=100000000 where account_id=$1",[id,JSON.stringify(newLair(now))]);
  await owner.unsafe("insert into clan_empire.wallets(account_id,gold,crystals) values($1,200000,5) on conflict(account_id) do update set gold=200000,crystals=5",[id]);
  await owner.unsafe("insert into clan_empire.material_stock(account_id,material_id,quantity) values($1,'ore',10000),($1,'essence',500),($1,'bone',40),($1,'hide',40),($1,'fang',40)",[id]);
  await owner.unsafe("insert into clan_empire.telegram_sessions(token_hash,proof_hash,subject,issued_at,expires_at) select $1,$2,$3,t,t+interval '8 hours' from (select clock_timestamp() as t) n",[hash(tokens[i]),hash("p"+i),String(83000+i)]);
 }
 const thing=async(i,templateId,upgrade=0,equipped=false)=>(await owner.unsafe("insert into clan_empire.inventory_items(account_id,template_id,slot,equipped,upgrade_rank) values($1,$2,split_part($2,'_',1),$3,$4) returning id",[ids[i],templateId,equipped,upgrade]))[0].id;
 const call=async(i,path,body={})=>{const r=await fetch("http://127.0.0.1:"+server.address().port+"/v1/"+path,{method:"POST",headers:{origin,"Content-Type":"application/json"},body:JSON.stringify({...body,proof:tokens[i]})}),d=await r.json();return r.ok?Object.values(d)[0]:{error:d.error};};
 const act=async(i,action,itemId,requestId=randomUUID())=>{const r=await call(i,"forge/act",{action,itemId,requestId});if(!r.error)assert.ok(isForgeReceipt(r,{action,itemId}),JSON.stringify(r));return r;};
 const view=async i=>parseSnapshotV2({snapshot:await call(i,"snapshot/read-v2")}),find=async(i,id)=>(await view(i)).inventory.items.find(x=>x.id===id);
 const ready=id=>owner.unsafe("update clan_empire.inventory_items set forge_until=1 where id=$1",[id]);
 const sword=await thing(0,"weapon_legendary",4,true),before=await view(0);
 // Before the migration nothing of the forge is shown or done.
 assert.equal(before.forge,undefined);assert.equal(before.materials.shard,undefined);assert.equal((await act(0,"upgrade:4",sword)).error,"upgrade_unavailable");
 assert.deepEqual(await applyAlphaUpgrade(owner),["forge","sets","npc","remedies","curve"]);assert.deepEqual(await applyAlphaUpgrade(owner),[]);assert.equal(await probes.auditRenderRuntime(runtime,{requireTls:false}),true);
 const first=await view(0);assert.deepEqual(first.forge,{});assert.equal(first.materials.shard,0);assert.deepEqual(first.inventory,before.inventory);assert.deepEqual(first.wallet,before.wallet);
 console.log("PASS hidden before the migration; the things, gold and army are the same after it.");
 // A quick step: at once, one payment for one request and for two devices with one picture.
 const id=randomUUID(),twice=await Promise.all([act(0,"upgrade:4",sword,id),act(0,"upgrade:4",sword,id)]);assert.deepEqual(twice[0],twice[1]);assert.equal(twice[0].upgrade,5);
 assert.equal((await view(0)).wallet.gold,200000-stepOf("weapon_legendary",4).gold);assert.equal((await act(0,"upgrade:4",sword)).error,"upgrade_unavailable","an old picture");
 assert.equal((await act(0,"upgrade:5",randomUUID(),id)).error,"request_conflict");assert.equal((await act(1,"upgrade:5",sword)).error,"upgrade_unavailable","a stranger");
 for(const a of ["upgrade","upgrade:16","break:-1","collect:1","steal:0"])assert.equal((await act(0,a,sword)).error,"invalid_request",a);
 // A long step: paid now, the thing keeps its numbers until it is taken.
 const a=await view(0),both=await Promise.all([act(0,"upgrade:5",sword),act(0,"upgrade:5",sword)]);assert.equal(both.filter(x=>x.error==="upgrade_unavailable").length,1);
 const step=stepOf("weapon_legendary",5),b=await view(0);assert.equal(a.wallet.gold-b.wallet.gold,step.gold);assert.equal(a.materials.ore-b.materials.ore,step.materials.ore);
 assert.equal(b.forge.item,sword);assert.ok(Math.abs(b.forge.until-b.character.serverTime-HOUR)<60000);assert.deepEqual(b.inventory.bonuses,a.inventory.bonuses);
 assert.equal((await act(0,"collect",sword)).error,"upgrade_unavailable","not ready");
 const ring=await thing(0,"ring_epic",5);assert.equal((await act(0,"upgrade:5",ring)).error,"upgrade_unavailable","one anvil");
 // Other things still get their quick steps, and the one on the anvil may be worn but not sold or broken.
 const helmet=await thing(0,"helmet_common");assert.equal((await act(0,"upgrade:0",helmet)).upgrade,1);
 await call(0,"inventory/change",{itemId:sword,action:"unequip"});assert.equal((await call(0,"inventory/change",{itemId:sword,action:"sell"})).error,"unknown_item");assert.equal((await act(0,"break:5",sword)).error,"upgrade_unavailable");
 await call(0,"inventory/change",{itemId:sword,action:"equip"});
 await ready(sword);const taken=await Promise.all([act(0,"collect",sword),act(0,"collect",sword)]);assert.equal(taken.filter(x=>x.upgrade===6).length,1);
 const c=await view(0);assert.deepEqual(c.forge,{});assert.equal(c.inventory.bonuses.strength,statAt(60,6));
 console.log("PASS quick and long steps: one payment, one anvil, taken once, an old picture and a stranger change nothing.");
 // To the very top; every later number is paid as the table says.
 for(let r=6;r<15;r++){const s=stepOf("weapon_legendary",r),x=await view(0),done=await act(0,"upgrade:"+r,sword);assert.equal(done.error,undefined,JSON.stringify(done));const y=await view(0);assert.equal(x.wallet.gold-y.wallet.gold,s.gold);for(const k of ["ore","essence"])assert.equal(x.materials[k]-y.materials[k],s.materials[k]??0);await ready(sword);assert.equal((await act(0,"collect",sword)).upgrade,r+1);}
 assert.equal((await act(0,"upgrade:15",sword)).error,"upgrade_unavailable");assert.equal((await view(0)).inventory.bonuses.strength,144);
 // Too poor: neither gold nor ore moves.
 await owner.unsafe("update clan_empire.material_stock set quantity=1 where account_id=$1 and material_id='ore'",[ids[0]]);const poor=await view(0);
 assert.equal((await act(0,"upgrade:5",ring)).error,"insufficient_materials");assert.deepEqual((await view(0)).wallet,poor.wallet);
 await owner.unsafe("update clan_empire.wallets set gold=1 where account_id=$1",[ids[0]]);assert.equal((await act(0,"upgrade:1",helmet)).error,"insufficient_gold");assert.equal((await find(0,helmet)).upgrade,1);
 // Breaking: once, never a worn or a locked thing.
 assert.equal((await act(0,"break:15",sword)).error,"upgrade_unavailable","worn");
 await call(0,"lair/act",{command:"lock:"+ring.slice(0,8)+":on",requestId:randomUUID()});assert.equal((await act(0,"break:5",ring)).error,"upgrade_unavailable","locked");
 await call(0,"lair/act",{command:"lock:"+ring.slice(0,8)+":off",requestId:randomUUID()});
 const d=await view(0),broken=await Promise.all([act(0,"break:5",ring),act(0,"break:5",ring)]);assert.equal(broken.filter(x=>x.error==="upgrade_unavailable").length,1);
 const e=await view(0),gives=breakOf("ring_epic",5);for(const [k,n] of Object.entries(gives))assert.equal(e.materials[k]-d.materials[k],n,k);assert.equal(e.materials.shard,12);assert.equal(e.wallet.gold,d.wallet.gold);assert.equal(e.inventory.items.length,d.inventory.items.length-1);
 console.log("PASS all steps up to +15, no payment without everything, breaking once and never a worn or locked thing.");
 // Craft and break in a circle only costs.
 const start=(await view(1)).materials,made=await call(1,"craft/create",{templateId:"weapon_common",requestId:randomUUID()});assert.ok(made.item,JSON.stringify(made));await act(1,"break:0",made.item.id);
 const end=(await view(1)).materials;assert.ok(end.bone<start.bone&&end.hide<=start.hide&&end.shard===1);
 // The function answers only to the forge and only for the locked player.
 for(const role of ["clan_empire_runtime","clan_empire_snapshot_v2_runtime","render_alpha_hunt","render_alpha_inventory"])await assert.rejects(runtime.begin(async tx=>{await tx.unsafe("set local role "+role);await tx.unsafe("select clan_empire.forge_save_v1(gen_random_uuid(),gen_random_uuid(),gen_random_uuid(),'{}','{}')");}),{code:"42501"});
 await assert.rejects(runtime.begin(async tx=>{await tx.unsafe("set local role render_alpha_craft");await tx.unsafe("select set_config('clan_empire.alpha_account',$1,true),set_config('clan_empire.alpha_subject','83000',true)",[ids[0]]);await tx.unsafe("select clan_empire.forge_save_v1($1,gen_random_uuid(),$2,'{}','{}')",[ids[1],sword]);}),/account_scope_denied/);
 assert.equal(await probes.auditRenderRuntime(runtime,{requireTls:false}),true);
 console.log("PASS a circle of craft and break brings no profit; the function is closed to every other role and player.");
}finally{
 if(server)await new Promise(r=>{server.close(r);server.closeAllConnections();});
 await runtime?.end({timeout:5});await owner.end({timeout:5});
}
