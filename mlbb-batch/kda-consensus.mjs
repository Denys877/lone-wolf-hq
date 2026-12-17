// Conservative consensus for multiple independently preprocessed OCR readings.
export function kdaConsensus(readings) {
 if(!Array.isArray(readings)||readings.length<2)return null;
 const parsed=readings.map(s=>typeof s==="string"?s.replace(/\s/g,""):"");
 if(!parsed.every(s=>/^\d{1,3}\/\d{1,3}\/\d{1,3}$/.test(s)))return null;
 if(!parsed.every(s=>s===parsed[0]))return null;
 const [kills,deaths,assists]=parsed[0].split("/").map(Number);
 return {kills,deaths,assists};
}
