import test from "node:test";import assert from "node:assert/strict";import {resetDemo,huntDemo,recoverDemo} from "./demo-hunt.mjs";
test("recovery after combat",()=>{const s=huntDemo(resetDemo(),0,()=>0.99,0).state;const n=recoverDemo(s,300000);assert.equal(n.energy,91);assert.equal(n.health,Math.min(100,s.health+5));assert.equal(recoverDemo(n,300000).energy,91);});
