// Disposable CI PostgreSQL only. No hosted database.
import postgres from "postgres";
import assert from "node:assert/strict";
import {createShopStore,SHOP_SQL} from "./shop-store.mjs";
import {INVENTORY_SQL} from "./inventory-store.mjs";
const port=Number(process.env.PG_TEST_PORT);
if(!Number.isInteger(port)||port<1||port>65535)throw Error("invalid_ci_port");
const sql=postgres({host:"127.0.0.1",port,database:"empire_ci",username:"postgres",password:"local-test-only",ssl:false,max:8,prepare:false});
const allowed=new Set([INVENTORY_SQL.account,...Object.values(SHOP_SQL)]);
let fail=false;
const store=createShopStore({transaction:fn=>sql.begin(tx=>fn(async(statement,params)=>{
 if(!allowed.has(statement))throw Error("unexpected_sql");
 if(fail&&statement===SHOP_SQL.record)throw Error("forced_shop_failure");
 return Array.from(await tx.unsafe(statement,params,{prepare:false}));
}))},()=>1);
const identity={provider:"telegram",subject:"987654398"};
const request=n=>"00000000-0000-4000-8000-"+String(n).padStart(12,"0");
try{
 const [{id}]=await sql`select clan_empire.register_verified_identity('telegram',${identity.subject},'CI shop buyer','black') as id`;
 await sql`select clan_empire.apply_wallet_event(${id},'ci-shop-funding',500,0)`;
 const snapshot=async()=>{const [r]=await sql`select gold,(select count(*) from clan_empire.inventory_items where account_id=${id}) as items,(select count(*) from clan_empire.shop_receipts where account_id=${id}) as receipts,(select count(*) from clan_empire.wallet_events where account_id=${id}) as events from clan_empire.wallets where account_id=${id}`;return r;};
 const results=await Promise.all(Array.from({length:8},()=>store.purchase(identity,"weapon_common",request(1))));
 assert.ok(results.every(r=>r.itemId===results[0].itemId&&r.goldAfter===400));
 const before=await snapshot();assert.equal(Number(before.gold),400);assert.equal(Number(before.items),1);assert.equal(Number(before.receipts),1);
 await assert.rejects(store.purchase(identity,"armor_common",request(1)),/request_conflict/);
 fail=true;await assert.rejects(store.purchase(identity,"weapon_common",request(2)),/forced_shop_failure/);assert.deepEqual(await snapshot(),before);fail=false;
 await assert.rejects(store.purchase(identity,"weapon_legendary",request(2)),/item_unavailable/);
 const competing=await Promise.allSettled(Array.from({length:5},(_,i)=>store.purchase(identity,"weapon_common",request(10+i))));
 assert.equal(competing.filter(r=>r.status==="fulfilled").length,4);
 assert.equal(competing.find(r=>r.status==="rejected").reason.message,"insufficient_gold");
 const empty=await snapshot();assert.equal(Number(empty.gold),0);assert.equal(Number(empty.items),5);
 await sql`select clan_empire.apply_wallet_event(${id},'ci-shop-refill',100,0)`;
 await sql`insert into clan_empire.inventory_items(account_id,template_id,slot) select ${id},'weapon_common','weapon' from generate_series(1,15)`;
 const full=await snapshot();await assert.rejects(store.purchase(identity,"weapon_common",request(30)),/bag_full/);assert.deepEqual(await snapshot(),full);
 console.log("Shop concurrency, insufficient funds, capacity and rollback passed");
}finally{await sql.end({timeout:5});}
