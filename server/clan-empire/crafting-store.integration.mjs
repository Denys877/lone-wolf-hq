// Disposable CI PostgreSQL only.
import postgres from "postgres";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {createCraftingStore} from "./crafting-store.mjs";
import {createCraftingService} from "./crafting-service.mjs";
const port=Number(process.env.PG_TEST_PORT);
if(!Number.isInteger(port)||port<1||port>65535)throw Error("invalid_ci_port");
const sql=postgres({host:"127.0.0.1",port,database:"empire_ci",username:"postgres",password:"local-test-only",ssl:false,max:4,prepare:false});
const subject="987659999775";
const store=createCraftingStore({transaction:fn=>sql.begin(tx=>fn(async(statement,params)=>Array.from(await tx.unsafe(statement,params,{prepare:false}))))},{enableChronicle:true});
const craft=createCraftingService({verifySession:async proof=>({provider:"telegram",subject:proof}),store,newItemId:randomUUID});
try{
 const [{id}]=await sql`select clan_empire.register_verified_identity('telegram',${subject},'CI crafting user','black') as id`;
 await sql`insert into clan_empire.material_stock(account_id,material_id,quantity) values (${id},'bone',4),(${id},'hide',1)`;
 const req={proof:subject,requestId:"00000000-0000-4000-8000-000000000775",templateId:"weapon_common"};
 const results=await Promise.all(Array.from({length:8},()=>craft(req)));
 assert.ok(results.every(r=>r.item.id===results[0].item.id&&r.materials.bone===0&&r.materials.hide===0));
 await assert.rejects(craft({...req,requestId:randomUUID()}),/craft_unavailable/);
 const [items]=await sql`select count(*)::int as n from clan_empire.inventory_items where account_id=${id}`;
 assert.equal(items.n,1);
 const stock=await sql`select quantity from clan_empire.material_stock where account_id=${id}`;
 assert.ok(stock.every(r=>Number(r.quantity)===0));
 const [receipt]=await sql`select count(*)::int as n from clan_empire.craft_receipts where account_id=${id}`;
 assert.equal(receipt.n,1);
 const [event]=await sql`select count(*)::int as n from clan_empire.character_chronicle where account_id=${id} and event_type='craft'`;
 assert.equal(event.n,1);
 console.log("Crafting atomic debit, item persistence and replay passed");
}finally{await sql.end({timeout:5});}
