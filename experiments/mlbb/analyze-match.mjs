import { highlightedRow } from "./layout.mjs";
import { scanScoreboard } from "./scan.mjs";
import { mvpCandidate } from "./mvp.mjs";

// Suggestions only; the user must confirm every field before submission.
export async function analyzeMatch(image,pixels,recognize,{detect=highlightedRow,scan=scanScoreboard,medal=mvpCandidate}={}){
 if(!image||!pixels||image.width!==pixels.width||image.height!==pixels.height||typeof recognize!=="function")throw Error("invalid_image");
 const candidate=detect(pixels);
 const empty={win:null,battle_id:null,kills:null,deaths:null,assists:null,mvp:null,row:null,requires_confirmation:true};
 if(!candidate||candidate.side!=="left"||!Number.isInteger(candidate.row)||candidate.row<0||candidate.row>4)return {...empty,reason:"row_unconfirmed"};
 const row=candidate.row;
 let result;
 try{result=await scan(image,row,recognize)}catch{return {...empty,row,reason:"ocr_failed"}}
 const m=medal(pixels,row);
 const integer=v=>Number.isInteger(v)&&v>=0&&v<=999?v:null;
 return {...empty,row,win:typeof result?.win==="boolean"?result.win:null,battle_id:typeof result?.battle_id==="string"&&/^\d{18}$/.test(result.battle_id)?result.battle_id:null,kills:integer(result?.kills),deaths:integer(result?.deaths),assists:integer(result?.assists),mvp:typeof m?.mvp==="boolean"?m.mvp:null};
}
