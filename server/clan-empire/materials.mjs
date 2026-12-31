export const MATERIALS=Object.freeze(["hide","bone","fang","ore","essence","meat","claw","trophy","shard"]);
const enemies=["forest_beast","wild_wolf","dark_hunter","pack_leader","ancient_predator"];
const drops=[{hide:1,bone:1},{hide:2,fang:1},{bone:2,ore:1},{fang:2,ore:2},{ore:3,essence:1}];
export function huntMaterials(result){
 const index=enemies.indexOf(result?.enemyId);
 if(index<0||typeof result.victory!=="boolean")throw Error("invalid_hunt_result");
 return result.victory?{...drops[index]}:{};
}
export function changeMaterials(stock,delta){
 if(!stock||!delta||typeof stock!=="object"||typeof delta!=="object"||Array.isArray(stock)||Array.isArray(delta))throw Error("invalid_material");
 const next={};
 for(const [id,n] of Object.entries(stock)){if(!MATERIALS.includes(id)||!Number.isSafeInteger(n)||n<0)throw Error("invalid_material");next[id]=n;}
 for(const [id,n] of Object.entries(delta)){const value=(next[id]??0)+n;if(!MATERIALS.includes(id)||!Number.isSafeInteger(n)||!Number.isSafeInteger(value)||value<0)throw Error("invalid_material");next[id]=value;}
 return next;
}
