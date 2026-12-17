// Compare normalized grayscale medal crops against labeled reference crops.
// Inputs must be equally sized, aligned pixel arrays, generated server-side.
export function classifyMedal(pixels, templates) {
 if(!(pixels instanceof Uint8Array)||pixels.length<64||!Array.isArray(templates))return null;
 const scores=new Map();
 for(const t of templates){
  if(!["mvp_win","mvp_loss","gold","silver","bronze"].includes(t.label)||!(t.pixels instanceof Uint8Array)||t.pixels.length!==pixels.length)continue;
  let error=0;
  for(let i=0;i<pixels.length;i++)error+=Math.abs(pixels[i]-t.pixels[i]);
  const score=1-error/(255*pixels.length);
  scores.set(t.label,Math.max(scores.get(t.label)??0,score));
 }
 const ranked=[...scores].sort((a,b)=>b[1]-a[1]);
 if(ranked.length<5||ranked[0][1]<.95||ranked[0][1]-ranked[1][1]<.04)return null;
 return {visualClass:ranked[0][0],similarity:ranked[0][1],margin:ranked[0][1]-ranked[1][1],review_required:true};
}
