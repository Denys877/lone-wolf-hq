// Disposable CI only; never use hosted credentials.
import postgres from "postgres";
import assert from "node:assert/strict";
import {createInventoryStore,INVENTORY_SQL} from "./inventory-store.mjs";
const port=Number(process.env.PG_TEST_PORT);
if(!Number.isInteger(port)||port<1||port>65535)throw Error("invalid_ci_port");
const sql=postgres({host:"127.0.0.1",port,database:"empire_ci",username:"postgres",password:"local-test-only",ssl:false,max:2,prepare:false});
const allowed=new Set(Object.values(INVENTORY_SQL));
const driver={transaction:fn=>sql.begin(tx=>fn(async(statement,args)=>{
 if(!allowed.has(statement))throw Error("unexpected_sql");
 return Array.from(await tx.unsafe(statement,args,{prepare:false}));
}))};
const identity={provider:"telegram",subject:"987659999126"};
const makeStore=()=>createInventoryStore(driver,()=>{throw Error("unexpected_legacy_resolver");},{includeStats:true});
try{
 const [{id}]=await sql`select clan_empire.register_verified_identity('telegram',${identity.subject},'CI inventory stats','black') as id`;
 const [item]=await sql`insert into clan_empire.inventory_items(account_id,template_id,slot) values (${id},'weapon_common','weapon') returning id`;
 const [{id:other}]=await sql`select clan_empire.register_verified_identity('telegram','987659999127','CI inventory other','black') as id`;
 const [foreign]=await sql`insert into clan_empire.inventory_items(account_id,template_id,slot,equipped) values (${other},'weapon_common','weapon',true) returning id`;
 const before=await makeStore().list(identity);
 assert.equal(before.items.length,1);
 await assert.rejects(makeStore().change(identity,foreign.id,"unequip"),/unknown_item/);
 const [foreignRow]=await sql`select equipped from clan_empire.inventory_items where id=${foreign.id}`;
 assert.equal(foreignRow.equipped,true);
 const equipped=await makeStore().change(identity,item.id,"equip");
 assert.equal(equipped.stats.strength,before.stats.strength+3);
 assert.deepEqual((await makeStore().list(identity)).stats,equipped.stats);
 const removed=await makeStore().change(identity,item.id,"unequip");
 assert.deepEqual(removed.stats,before.stats);
 assert.deepEqual((await makeStore().list(identity)).stats,before.stats);
 console.log("Inventory equipment and stats persist across store instances");
}finally{await sql.end({timeout:5});}
