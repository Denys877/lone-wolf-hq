// Disposable CI PostgreSQL only.
import postgres from "postgres";
import assert from "node:assert/strict";
import {createHuntStore,HUNT_SQL} from "./hunt-store.mjs";
import {createHuntService} from "./hunt-service.mjs";
const port=Number(process.env.PG_TEST_PORT);
if(!Number.isInteger(port)||port<1||port>65535)throw Error("invalid_ci_port");
const sql=postgres({host:"127.0.0.1",port,database:"empire_ci",username:"postgres",password:"local-test-only",ssl:false,max:4,prepare:false});
const allowed=new Set(Object.values(HUNT_SQL));
const subject="987659999124";
const store=createHuntStore({transaction:fn=>sql.begin(async tx=>{await tx.unsafe('set local role clan_empire_hunt_runtime');return fn(async(statement,params)=>{if(!allowed.has(statement))throw Error("unexpected_sql");return Array.from(await tx.unsafe(statement,params,{prepare:false}));});})});
const service=createHuntService({verifySession:async()=>({provider:"telegram",subject}),store,enableEquipment:true});
try{
 const [{id}]=await sql`select clan_empire.register_verified_identity('telegram',${subject},'CI equipped hunter','black') as id`;
 await sql`insert into clan_empire.inventory_items(account_id,template_id,slot,equipped) values (${id},'weapon_common','weapon',true),(${id},'weapon_common','weapon',false),(${id},'armor_common','armor',true)`;
 const [{id:other}]=await sql`select clan_empire.register_verified_identity('telegram','987659999125','CI other hunter','black') as id`;
 await sql`insert into clan_empire.inventory_items(account_id,template_id,slot,equipped) values (${other},'weapon_common','weapon',true)`;
 const bonuses=await store.transaction({provider:"telegram",subject},async tx=>{await tx.lockCharacter();return tx.readEquipmentBonuses();});
 assert.deepEqual(bonuses,{strength:3,defense:3,endurance:0});
 const req={proof:"synthetic",requestId:"00000000-0000-4000-8000-000000000001",enemyId:"forest_beast"};
 const first=await service(req);
 assert.equal(first.victory,true);
 await sql`update clan_empire.inventory_items set equipped=false where account_id=${id}`;
 assert.deepEqual(await service(req),first);
 const [row]=await sql`select total_xp from clan_empire.characters where account_id=${id}`;
 assert.equal(Number(row.total_xp),20);
 console.log("Equipped hunt persistence and immutable replay passed");
}finally{await sql.end({timeout:5});}
