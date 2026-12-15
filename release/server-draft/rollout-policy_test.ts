import {rolloutStatus} from "./rollout-policy.ts";
const cases: [unknown,unknown,number][] = [["disabled","ALPHA",503],["disabled","RECRUE",503],["alpha_only","ALPHA",200],["alpha_only","OFFICER",403],["alpha_only","ELITA",403],["alpha_only","VÉTÉRAN",403],["alpha_only","RECRUE",403],["enabled","RECRUE",200],["enabled","ALPHA",200],[null,"ALPHA",503],["invalid","ALPHA",503],["enabled",null,403]];
for(const [mode,rank,expected] of cases){
 Deno.test("rollout "+JSON.stringify([mode,rank]),()=>{
  const actual=rolloutStatus(mode,rank);
  if(actual!==expected)throw new Error("Expected "+expected+" got "+actual);
 });
}
