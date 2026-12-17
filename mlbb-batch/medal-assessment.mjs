// MVP decision from independent text and visual evidence.
// Unknown medals must not silently become non-MVP.
export function assessMedal({text,visualClass,confidence}={}) {
 if(typeof confidence!=="number"||!Number.isFinite(confidence)||confidence<0.95||confidence>1)return null;
 const token=typeof text==="string"?text.trim().toUpperCase():"";
 if(["mvp_win","mvp_loss"].includes(visualClass)&&token==="MVP")return true;
 if(["gold","silver","bronze"].includes(visualClass)&&token==="")return false;
 return null;
}
