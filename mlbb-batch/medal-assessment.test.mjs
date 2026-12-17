import test from "node:test";
import assert from "node:assert/strict";
import {assessMedal} from "./medal-assessment.mjs";
for(const visualClass of ["mvp_win","mvp_loss"])test(visualClass,()=>assert.equal(assessMedal({text:"MVP",visualClass,confidence:.98}),true));
for(const visualClass of ["gold","silver","bronze"])test(visualClass,()=>assert.equal(assessMedal({text:"",visualClass,confidence:.98}),false));
test("conflicting evidence",()=>assert.equal(assessMedal({text:"MVP",visualClass:"gold",confidence:.99}),null));
test("low confidence",()=>assert.equal(assessMedal({text:"MVP",visualClass:"mvp_win",confidence:.8}),null));
