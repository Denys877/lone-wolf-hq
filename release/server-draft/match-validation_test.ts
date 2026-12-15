import { validateMatch } from "./match-validation.ts";
const valid = {battle_id:"12345678901234567890",hero:"Julian",kills:10,deaths:2,assists:8,win:true,mvp:true};
Deno.test("valid match and exact ID",()=>{const r=validateMatch(valid);if(r.battle_id!==valid.battle_id||r.hero!=="Julian")throw Error("unexpected result");});
Deno.test("optional hero",()=>{if(validateMatch({...valid,hero:" "}).hero!=="UNKNOWN")throw Error("missing fallback");});
Deno.test("untrusted extra fields ignored",()=>{const r=validateMatch({...valid,points:9999,rank:"ALPHA",member_id:123});if(Object.keys(r).length!==7||"points" in r||"rank" in r||"member_id" in r)throw Error("unexpected fields");});
for(const [name,patch] of Object.entries({numeric_id:{battle_id:123},long_id:{battle_id:"1".repeat(31)},newline_id:{battle_id:"123\n"},negative:{kills:-1},fraction:{deaths:1.5},overflow:{assists:1000},string_stat:{kills:"10"},string_win:{win:"true"},missing_mvp:{mvp:undefined},long_hero:{hero:"x".repeat(81)},control_hero:{hero:"a\u0000b"}})){
 Deno.test("reject "+name,()=>{let rejected=false;try{validateMatch({...valid,...patch});}catch{rejected=true;}if(!rejected)throw Error("invalid input accepted");});
}
