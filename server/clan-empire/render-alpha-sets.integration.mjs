// The pieces of the sets on the real gateway and a disposable local database: nothing is paid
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
import {NO_ITEM,isForgeReceipt,makeTime,recipeOf} from "../../release/clan-empire-preview/forge-world.mjs";
import {ALL_ITEMS} from "../../release/clan-empire-preview/set-world.mjs";
const port=Number(process.env.PG_TEST_PORT);
if(process.env.GITHUB_ACTIONS!=="true"||!Number.isInteger(port)||port<1||port>65535)throw Error("disposable_ci_only");
const connect=(username,password,max=4)=>postgres({host:"127.0.0.1",port,database:"empire_alpha_test",username,password,ssl:false,max,prepare:false,onnotice(){}});
const origin="https://fixture.onrender.com",hash=s=>createHash("sha256").update(s).digest("hex"),HOUR=3600000;
const owner=connect("empire_alpha_owner","local-owner-only"),password=randomBytes(32).toString("hex");let runtime,server;
try{
 await provisionRenderAlpha({sql:owner,runtimePassword:password,confirmed:true});
 for(const m of MIGRATIONS.slice(0,-4))if((await owner.unsafe(`select ${m.installed} as ok`))[0].ok!==true){const text=await loadMigration(m);await owner.begin(async tx=>{await tx.unsafe(text).simple();await m.move?.(tx);});}
 runtime=connect("render_alpha_login",password);
 const driver=createRenderAlphaDriver({sql:runtime,loginRole:"render_alpha_login",database:"empire_alpha_test"}),p=n=>probes["create"+n+"Probe"](runtime),yes=async()=>true;
 const handle=createClosedAlpha({enabled:true,botToken:"fixture",origin,...driver,rateSecret:"x".repeat(64),rateLimit:yes,extended:true,random:()=>.9,allowSubject:s=>["84000","84001"].includes(s),
  salesAvailable:yes,battlesAvailable:p("Battle"),wildsAvailable:p("Wild"),lairsAvailable:p("Lair"),mapAvailable:p("Map"),strikesAvailable:p("Strike"),forgeAvailable:p("Forge"),setsAvailable:p("Sets"),yardsAvailable:yes,pricesAvailable:yes});
 server=createRenderAlphaServer({enabled:true,origin,handle,deriveRateKey:()=>"fixture"});server.listen(0,"127.0.0.1");await once(server,"listening");
 const ids=[],tokens=[],now=Date.now();
 for(let i=0;i<2;i++){
  const [{id}]=await owner.unsafe("select clan_empire.register_verified_identity('telegram',$1,$2,'black') as id",[String(84000+i),"Wolf "+i]);ids.push(id);tokens.push(randomBytes(32).toString("base64url"));
  await owner.unsafe("update clan_empire.characters set lair_state=$2::text::jsonb,total_xp=100000000 where account_id=$1",[id,JSON.stringify(newLair(now))]);
  await owner.unsafe("insert into clan_empire.wallets(account_id,gold,crystals) values($1,200000,5) on conflict(account_id) do update set gold=200000,crystals=5",[id]);
  await owner.unsafe("insert into clan_empire.material_stock(account_id,material_id,quantity) values($1,'ore',10000),($1,'essence',500),($1,'bone',2000),($1,'hide',2000),($1,'fang',400),($1,'trophy',30),($1,'shard',200)",[id]);
  await owner.unsafe("insert into clan_empire.telegram_sessions(token_hash,proof_hash,subject,issued_at,expires_at) select $1,$2,$3,t,t+interval '8 hours' from (select clock_timestamp() as t) n",[hash(tokens[i]),hash("p"+i),String(84000+i)]);
 }
 const thing=async(i,templateId,upgrade=0,equipped=false)=>(await owner.unsafe("insert into clan_empire.inventory_items(account_id,template_id,slot,equipped,upgrade_rank) values($1,$2,split_part($2,'_',1),$3,$4) returning id",[ids[i],templateId,equipped,upgrade]))[0].id;
 const call=async(i,path,body={})=>{const r=await fetch("http://127.0.0.1:"+server.address().port+"/v1/"+path,{method:"POST",headers:{origin,"Content-Type":"application/json"},body:JSON.stringify({...body,proof:tokens[i]})}),d=await r.json();return r.ok?Object.values(d)[0]:{error:d.error};};
 const act=async(i,action,itemId,requestId=randomUUID())=>{const r=await call(i,"forge/act",{action,itemId,requestId});if(!r.error)assert.ok(isForgeReceipt(r,{action,itemId}),JSON.stringify(r));return r;};
 const view=async i=>parseSnapshotV2({snapshot:await call(i,"snapshot/read-v2")}),find=async(i,id)=>(await view(i)).inventory.items.find(x=>x.id===id);
 const ready=id=>owner.unsafe("update clan_empire.inventory_items set forge_until=1 where id=$1",[id]);
 const sword=await thing(0,"weapon_legendary",3,true),before=await view(0),columns=async()=>JSON.stringify(await owner.unsafe("select id,account_id,template_id,slot,equipped,upgrade_rank,sold_at from clan_empire.inventory_items order by id"));
 const rows=await columns();assert.equal(before.forge.sets,undefined);assert.equal((await act(0,"make:weapon_fenrir",NO_ITEM)).error,"upgrade_unavailable");
 assert.deepEqual(await applyAlphaUpgrade(owner),["sets","npc","remedies","curve"]);assert.deepEqual(await applyAlphaUpgrade(owner),[]);assert.equal(await probes.auditRenderRuntime(runtime,{requireTls:false}),true);
 const first=await view(0);assert.equal(await columns(),rows);assert.deepEqual(first.forge,{sets:true});assert.deepEqual(first.inventory,before.inventory);assert.deepEqual(first.wallet,before.wallet);
 // Every kind of the rules is in the database with the same numbers.
 const kinds=new Map((await owner.unsafe("select * from clan_empire.item_templates")).map(t=>[t.id,t]));assert.equal(kinds.size,ALL_ITEMS.length);
 for(const i of ALL_ITEMS){const t=kinds.get(i.id);assert.deepEqual([t.slot,t.rarity,t.min_level,t.strength,t.defense,t.endurance],[i.slot,i.rarity,i.minLevel,i.bonuses.strength??0,i.bonuses.defense??0,i.bonuses.endurance??0],i.id);}
 console.log("PASS hidden before the migration; no thing of a player changed; 93 kinds are the same in the rules and the database.");
 // One payment, one piece, for one request and for two devices.
 const id=randomUUID(),both=await Promise.all([act(0,"make:weapon_fenrir",NO_ITEM,id),act(0,"make:weapon_fenrir",NO_ITEM,id),act(0,"make:shield_lord",NO_ITEM)]);
 const done=both.filter(r=>!r.error);assert.equal(done.length>0,true,JSON.stringify(both));const a=await view(0),made=a.inventory.items.filter(i=>i.id!==sword);assert.equal(made.length,1);assert.equal(a.forge.item,made[0].id);assert.equal(a.forge.make,true);
 for(const [k,n] of Object.entries(recipeOf(made[0].templateId)))assert.equal(first.materials[k]-a.materials[k],n,k);
 assert.ok(Math.abs(a.forge.until-a.character.serverTime-makeTime(made[0].templateId))<60000);
 const piece=made[0].id;
 for(const action of ["equip","sell"])assert.equal((await call(0,"inventory/change",{itemId:piece,action})).error,"unknown_item",action);
 for(const action of ["break:0","upgrade:0","collect"])assert.equal((await act(0,action,piece)).error,"upgrade_unavailable",action);
 await assert.rejects(owner.unsafe("update clan_empire.inventory_items set equipped=true where id=$1",[piece]),/made_item_waits/);
 await ready(piece);assert.equal((await act(0,"collect",piece)).upgrade,0);assert.deepEqual((await view(0)).forge,{sets:true});
 await call(0,"inventory/change",{itemId:piece,action:"equip"});assert.equal((await find(0,piece)).equipped,true);
 console.log("PASS a piece is paid and made once, waits on the anvil and is worn after that.");
 // Mythic: only out of a spare unlocked piece of a legendary set, +10 or more, for the same place.
 const {slot}=await find(0,piece),plain=await thing(0,slot+"_legendary",10),low=await thing(0,"helmet_lord",9),helmet=await thing(0,"helmet_lord",12);
 for(const [what,item] of [[slot+"_emperor",plain],["helmet_emperor",low],["boots_emperor",helmet],["helmet_emperor",NO_ITEM],["helmet_fenrir",helmet],["helmet_marked",NO_ITEM],[slot+"_emperor",piece]])assert.equal((await act(0,"make:"+what,item)).error,"upgrade_unavailable",what);
 await call(0,"lair/act",{command:"lock:"+helmet.slice(0,8)+":on",requestId:randomUUID()});assert.equal((await act(0,"make:helmet_emperor",helmet)).error,"upgrade_unavailable","locked");await call(0,"lair/act",{command:"lock:"+helmet.slice(0,8)+":off",requestId:randomUUID()});
 const b=await view(0),twice=await Promise.all([act(0,"make:helmet_emperor",helmet),act(0,"make:helmet_emperor",helmet)]);assert.equal(twice.filter(r=>r.error==="upgrade_unavailable").length,1);
 const c=await view(0);for(const [k,n] of Object.entries(recipeOf("helmet_emperor")))assert.equal(b.materials[k]-c.materials[k],n,k);assert.equal(c.inventory.items.length,b.inventory.items.length);
 await ready(helmet);assert.equal((await act(0,"collect",helmet)).upgrade,12);const crown=await find(0,helmet);assert.deepEqual([crown.templateId,crown.rarity,crown.upgrade],["helmet_emperor","mythic",12]);
 await call(0,"inventory/change",{itemId:helmet,action:"equip"});assert.equal((await find(0,helmet)).equipped,true);
 // Too poor, too young and a full bag: nothing is taken.
 await owner.unsafe("update clan_empire.material_stock set quantity=1 where account_id=$1 and material_id='ore'",[ids[0]]);const poor=(await view(0)).materials;assert.equal((await act(0,"make:ring_moon",NO_ITEM)).error,"insufficient_materials");assert.deepEqual((await view(0)).materials,poor);
 await owner.unsafe("update clan_empire.characters set total_xp=0 where account_id=$1",[ids[1]]);assert.equal((await act(1,"make:ring_moon",NO_ITEM)).error,"upgrade_unavailable");await owner.unsafe("update clan_empire.characters set total_xp=100000000 where account_id=$1",[ids[1]]);
 for(let i=0;i<20;i++)await thing(1,"ring_common");assert.equal((await act(1,"make:ring_moon",NO_ITEM)).error,"upgrade_unavailable");
 console.log("PASS a mythic piece grows only out of the right one, keeps its upgrades, and a refused order takes nothing.");
 // The shop sells no pieces of sets; the backpack does, and the mythic price is known.
 for(const templateId of ["ring_moon","ring_emperor"]){const r=await call(1,"shop/purchase",{templateId,requestId:randomUUID()});assert.ok(r.error,templateId);}
 await owner.unsafe("update clan_empire.inventory_items set sold_at=now() where account_id=$1",[ids[1]]);
 const spare=await thing(1,"ring_emperor",10),gold=(await view(1)).wallet.gold;await call(1,"inventory/change",{itemId:spare,action:"sell"});assert.equal((await view(1)).wallet.gold-gold,4500);
 // Sold and broken things take no room in the bag.
 for(let i=0;i<21;i++){const x=await thing(1,"ring_common");await owner.unsafe("update clan_empire.inventory_items set sold_at=now() where id=$1",[x]);}
 const bought=await call(1,"shop/purchase",{templateId:"ring_common",requestId:randomUUID()});assert.ok(bought.itemId,JSON.stringify(bought));
 // Others see the set.
 const [me]=await owner.unsafe("select clan_empire.player_key_v1($1) as key",[ids[0]]),[{yard}]=await owner.unsafe("select clan_empire.read_yard_v1($1,'84001',$2) as yard",[hash(tokens[1]),me.key]);
 assert.ok(yard.worn.some(w=>w.slot==="helmet"&&w.rarity==="emperor"),JSON.stringify(yard.worn));
 for(const role of ["clan_empire_runtime","clan_empire_snapshot_v2_runtime","render_alpha_hunt","render_alpha_inventory"])await assert.rejects(runtime.begin(async tx=>{await tx.unsafe("set local role "+role);await tx.unsafe("select clan_empire.forge_make_v1(gen_random_uuid(),gen_random_uuid(),null,'ring_moon','{}','{}')");}),{code:"42501"});
 await assert.rejects(runtime.begin(async tx=>{await tx.unsafe("set local role render_alpha_craft");await tx.unsafe("select set_config('clan_empire.alpha_account',$1,true),set_config('clan_empire.alpha_subject','84000',true)",[ids[0]]);await tx.unsafe("select clan_empire.forge_make_v1($1,gen_random_uuid(),null,'ring_moon','{}','{}')",[ids[1]]);}),/account_scope_denied/);
 assert.equal(await probes.auditRenderRuntime(runtime,{requireTls:false}),true);
 console.log("PASS the shop, the sale, the room in the bag, the look for others and the rights.");
}finally{
 if(server)await new Promise(r=>{server.close(r);server.closeAllConnections();});
 await runtime?.end({timeout:5});await owner.end({timeout:5});
}
