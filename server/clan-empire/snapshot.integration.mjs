// Disposable loopback database only. Force a purchase after reading the old wallet.
import postgres from "postgres";
import {randomUUID,randomInt} from "node:crypto";
import assert from "node:assert/strict";
import {createRemoteState} from "../../release/clan-empire-preview/remote-state.mjs";
const port=Number(process.env.PG_TEST_PORT);
if(!Number.isInteger(port)||port<1||port>65535)throw Error("invalid_ci_port");
const options={host:"127.0.0.1",port,database:"empire_ci",username:"postgres",password:"local-test-only",ssl:false,max:1,prepare:false};
const a=postgres(options),b=postgres(options);
try{
 const subject=String(randomInt(10000000000,90000000000));
 const [{id}]=await a`select clan_empire.register_verified_identity('telegram',${subject},'CI race','black') as id`;
 await a`select clan_empire.apply_wallet_event(${id},'ci:interleave',100,0)`;
 const snapshots=[];
 let first=true;
 const remote=createRemoteState({
  character:{read:async()=>(await a`select clan_empire.read_verified_character('telegram',${subject}) as c`)[0].c},
  wallet:{read:async()=>{
   const [r]=await a`select clan_empire.read_verified_wallet('telegram',${subject}) as wallet`;
   if(first){
    first=false;
    await b`select clan_empire.purchase_shop_item('telegram',${subject},'weapon_common',${randomUUID()})`;

   }
   return r.wallet;
  }},
  inventory:{list:async()=>{return a`select id from clan_empire.inventory_items where account_id=${id}`;}},
  onChange:s=>snapshots.push([s.wallet.gold,s.inventory.length])
 });
 await remote.refresh();await remote.refresh();

 assert.deepEqual(snapshots,[[0,1],[0,1]]);
 console.log("Concurrent purchase between reads never published the stale wallet");
 // Design proof only, not a new API: a single read-only PostgreSQL
 // snapshot sees the same committed version across separate statements.
 await a`select clan_empire.apply_wallet_event(${id},'ci:atomic-snapshot',100,0)`;
 const readWallet=async db=>Number((await db`select gold from clan_empire.wallets where account_id=${id}`)[0].gold);
 const readBag=async db=>Array.from(await db`select id,equipped from clan_empire.inventory_items where account_id=${id} order by id`);
 const prior=await readBag(a);
 const consistent=await a.begin("isolation level repeatable read read only",async tx=>{
  const gold=await readWallet(tx);
  assert.equal(gold,100);
  await b`select clan_empire.purchase_shop_item('telegram',${subject},'weapon_common',${randomUUID()})`;
  assert.equal(await readWallet(b),0);
  assert.equal((await readBag(b)).length,2);
  return {gold,items:await readBag(tx)};
 });
 assert.deepEqual(consistent,{gold:100,items:prior});
 assert.equal(await readWallet(a),0);
 const newest=await readBag(a);
 assert.equal(newest.length,2);
 // Equipment changes do not affect the wallet. A read-only snapshot still
 // sees the old inventory until the next transaction, independent of gold.
 const item=newest[0].id;
 const oldEquipment=await a.begin("isolation level repeatable read read only",async tx=>{
  const before=await readBag(tx);
  await b`update clan_empire.inventory_items set equipped=true where id=${item} and account_id=${id}`;
  assert.equal((await readBag(b)).find(i=>i.id===item).equipped,true);
  assert.equal(await readWallet(tx),0);
  assert.deepEqual(await readBag(tx),before);
  return before;
 });
 assert.equal(oldEquipment.find(i=>i.id===item).equipped,false);
 assert.equal((await readBag(a)).find(i=>i.id===item).equipped,true);
 console.log("Read-only REPEATABLE READ prototype preserved purchase and same-balance equipment snapshots");
}finally{await a.end();await b.end();}
