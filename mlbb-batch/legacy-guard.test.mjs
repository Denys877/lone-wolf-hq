import test from "node:test";
import assert from "node:assert/strict";
import {legacyCandidates} from "./legacy-guard.mjs";
const row={kills:17,deaths:1,assists:4,win:true,mvp:true};
test("legacy match with identical statistics is flagged",()=>assert.equal(legacyCandidates(row,[{...row,battle_id:"123"}]).length,1));
test("different MVP is not an exact legacy candidate",()=>assert.equal(legacyCandidates(row,[{...row,mvp:false}]).length,0));
test("different KDA is not an exact legacy candidate",()=>assert.equal(legacyCandidates(row,[{...row,kills:18}]).length,0));
test("multiple candidates remain ambiguous",()=>assert.equal(legacyCandidates(row,[{...row,battle_id:"123"},{...row,battle_id:"456"}]).length,2));
