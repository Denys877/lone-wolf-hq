import test from "node:test";
import assert from "node:assert/strict";
import {createWalletService} from "./wallet-service.mjs";
test("wallet uses verified identity and exposes only balances",async()=>{const read=createWalletService({verifySession:async()=>({provider:"telegram",subject:"123"}),store:{read:async i=>{assert.equal(i.subject,"123");return {gold:10,crystals:0,accountId:"private"};}}});assert.deepEqual(await read("proof"),{gold:10,crystals:0});});
test("invalid session cannot read wallet",async()=>{const read=createWalletService({verifySession:async()=>null,store:{read:async()=>{throw Error("unexpected");}}});await assert.rejects(read("bad"),/invalid_credentials/);});
test("negative balance rejected",async()=>{const read=createWalletService({verifySession:async()=>({provider:"telegram",subject:"123"}),store:{read:async()=>({gold:-1,crystals:0})}});await assert.rejects(read("proof"),/invalid_wallet/);});
