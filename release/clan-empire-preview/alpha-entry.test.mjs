import test from "node:test";
import assert from "node:assert/strict";
import {startAlpha} from "./alpha-entry.mjs";
test("alpha refuses disabled or non-test configuration before accessing DOM or network",async()=>{
 const testOrigin="https://muuljcthjwwcmahyryry.supabase.co/functions/v1/clan-empire-alpha";
 const forbidden=["https://ncbsueoengjrqeovushl.supabase.co/functions/v1/clan-empire-alpha","https://example.com",testOrigin+"/"];
 let calls=0;
 const fetchImpl=async()=>{calls++;throw Error("unexpected_network");};
 await assert.rejects(startAlpha({apiOrigin:testOrigin,fetchImpl}),/alpha_disabled/);
 for(const apiOrigin of forbidden)await assert.rejects(startAlpha({enabled:true,apiOrigin,fetchImpl}),/alpha_disabled/);
 assert.equal(calls,0);
});
