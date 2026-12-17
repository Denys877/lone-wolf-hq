import {validateHistory,proposedPoints} from "./history-validation.mjs";
// Input must originate from a trusted server OCR adapter, not an HTTP client.
export function assessHistory(extracted, identity, now=new Date()) {
 const normalize=s=>typeof s==="string"?s.normalize("NFC").trim(): "";
 const expected=normalize(identity?.nickname);
 const actual=normalize(extracted?.nickname);
 const reasons=[];
 if(!expected||!actual||expected!==actual) reasons.push("nickname_unverified");
 if(extracted?.complete!==true) reasons.push("incomplete_image");
 if(extracted?.ambiguous!==false) reasons.push("ambiguous_extraction");
 let rows=[];
 try {rows=validateHistory(extracted?.rows,now);} catch {reasons.push("invalid_rows");}
 // OCR alone is not proof of account ownership or screenshot authenticity.
 return {rows,proposed_points:rows.reduce((n,r)=>n+proposedPoints(r),0),review_required:true,eligible_for_further_verification:reasons.length===0,reasons};
}
