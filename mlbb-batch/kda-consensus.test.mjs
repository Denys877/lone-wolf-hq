import test from "node:test";
import assert from "node:assert/strict";
import {kdaConsensus} from "./kda-consensus.mjs";
test("matching KDA",()=>assert.deepEqual(kdaConsensus(["19 / 8 / 9","19/8/9"]),{kills:19,deaths:8,assists:9}));
test("conflicting readings",()=>assert.equal(kdaConsensus(["1/8/9","1/8/99"]),null));
test("missing assist",()=>assert.equal(kdaConsensus(["9/1","9/1/11"]),null));
test("single reading",()=>assert.equal(kdaConsensus(["19/8/9"]),null));
test("invalid symbols",()=>assert.equal(kdaConsensus(["1/O/9","1/O/9"]),null));
