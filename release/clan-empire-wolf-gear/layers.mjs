// Inputs are cosmetic set IDs only. No changes to player state or item stats.
export const slots=['armor','helmet','gloves','boots','weapon','shield','amulet','ring','artifact'];
export const suit=id=>Object.fromEntries(slots.map(slot=>[slot,id]));
export function layers(manifest,pose,items,{form='marked',campHelmet=false,campShield=true}={}){
 const camp=pose==='camp',result=[];
 const set=slot=>{const s=manifest.sets.find(s=>s.id===items[slot]||s.gameId===items[slot]);return (form==='marked'?s:s?.forms[form])?.[pose]};
 const push=o=>{if(o)result.push(o)};
 const base=name=>push(manifest.bases?.[form]?.[pose]?.[name]??{path:'base/'+pose+'/'+name+'.webp',x:0,y:0});
 const a=set('armor'),g=set('gloves'),w=set('weapon'),b=set('boots'),h=(!camp||campHelmet)&&set('helmet');
 const closed=h&&['fenrir','north'].includes(items.helmet);
 if(camp)a?push(a.log):base('log-body');
 push(h?.lining);push(a?.bow);push(a?.trim);
 const suffix=camp?(b?'b':'')+(g?w?'h':'g':''):closed?'h':'';
 const key=key=>key+(suffix?'-'+suffix:'');
 if(a)push(a[key('armor')]);else base(key('body'));
 push(set('amulet')?.amulet);push(b?.boots);
 if(camp){
  if(w){
   if(a)push(a[g?'lap-g':'lap']);else base('lap-body'+(g?'-g':''));
   push(w.weapon);
   if(g){push(g['gloves-h']);if(a)push(a.top);else base('top-body')}
   else base('hand');
  }else push(g?.gloves);
 }else{
  push(g?.gloves);
  if(w)push(w[g?'weapon-g':'weapon']);else base(g?'hand-g':'hand');
 }
 push(a?.shoulder);
 push(h?.helmet);
 if(!camp||campShield)push(set('shield')?.shield);
 return result;
}
