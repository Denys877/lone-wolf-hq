import assert from "node:assert/strict";
import {createPostgresDriver} from "./postgres-driver.mjs";
import {ROLE_SQL} from "./runtime.mjs";
import {PURCHASE_SQL} from "./shop-purchase-adapter.mjs";
const opts={host:"127.0.0.1",port:Number(process.env.PG_TEST_PORT),database:"empire_ci",user:"clan_empire_login",password:"ci-driver-only",localTest:true};
const disabled=createPostgresDriver(opts);
const enabled=createPostgresDriver({...opts,enableShop:true});
try{
 assert.equal(disabled.shopQuery,undefined);
 await assert.rejects(enabled.shopQuery("select * from clan_empire.wallets"),/unexpected_shop_sql/);
 await assert.rejects(enabled.query(PURCHASE_SQL,[]),/unexpected_sql/);
 assert.equal((await enabled.shopQuery(ROLE_SQL)).rows[0].role,"clan_empire_shop_runtime");
 assert.equal((await enabled.query(ROLE_SQL)).rows[0].role,"clan_empire_runtime");
 console.log("PASS isolated shop driver roles and SQL allowlists");
}finally{await disabled.close();await enabled.close();}
