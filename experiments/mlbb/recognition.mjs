// Recognition adapter: OCR engine is injected, not bundled.
// Never infer a player's KDA from a full scoreboard containing multiple players.
export function parseBattleText(raw){
 if(typeof raw!=="string"||raw.length>20000)throw Error("invalid_text");
 const text=raw.normalize("NFKC");
 const win=/\bvictory\b|победа|перемога/iu.test(text);
 const loss=/\bdefeat\b|поражение|поразка/iu.test(text);
 const kda=[...text.matchAll(/(?:^|[^\d/])(\d{1,3})\s*\/\s*(\d{1,3})\s*\/\s*(\d{1,3})(?![\d/])/g)].map(m=>({kills:Number(m[1]),deaths:Number(m[2]),assists:Number(m[3])}));
 const ids=[...new Set([...text.matchAll(/(?:battle\s*id|match\s*id|id\s*матча|id\s*матчу|боевой\s*id|бойовий\s*id)\s*[:#]?\s*(\d{10,30})(?!\d)/giu)].map(m=>m[1]))];
 return {win:win===loss?null:win,battle_id:ids.length===1?ids[0]:null,kda_candidates:kda,mvp_hint:null,requires_confirmation:true};
}
export async function recognizeEvidence(evidence,recognize){
 if(!evidence?.blob||typeof recognize!=="function")throw Error("ocr_unavailable");
 const result=await recognize(evidence.blob);
 return parseBattleText(result?.data?.text??result?.text??result);
}
