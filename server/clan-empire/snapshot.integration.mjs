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
}finally{await a.end();await b.end();}
