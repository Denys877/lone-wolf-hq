// Puts the battle stage into a card of the hunt. The stage itself is loaded with
// the first fight; until then, and wherever a canvas is missing, the old picture
// and the text stay as they were.
let stage=null,latest=null;
export const canBattle=doc=>!!(doc.defaultView?.HTMLCanvasElement&&doc.defaultView.requestAnimationFrame);
// While a turn is being acted out the buttons of the card wait, so that a second
// tap cannot send a second blow; those disabled for another reason stay so.
function hold(card,on){
 card.classList.toggle("battle-playing",on);
 for(const b of card.querySelectorAll("button:not(.battle-skip)")){
  if(on&&!b.disabled){b.disabled=true;b.dataset.wait="";}
  else if(!on&&b.dataset.wait!==undefined){delete b.dataset.wait;b.disabled=false;}
 }
}
// Call it when the card is complete: the stage becomes its first child.
export function addBattle(doc,card,scene,language){
 if(!canBattle(doc))return false;
 const box=doc.createElement("div"),now={},options={language,onPlaying(on){if(latest===now)hold(card,on);}};
 box.className="battle-box";latest=now;card.prepend(box);
 const mount=()=>{
  const shown=stage.mountBattle(box,scene,options);
  if(!shown){box.remove();return;}
  hold(card,shown.playing);
  if(shown.fresh||shown.playing)doc.defaultView.requestAnimationFrame(()=>{
   const r=box.getBoundingClientRect(),low=doc.defaultView.innerHeight*.35;
   if(r.height&&(r.top<48||r.top>low))box.scrollIntoView({block:"start",behavior:"smooth"});
  });
 };
 if(stage)mount();
 else import("./battle-stage.mjs").then(m=>{stage=m;if(latest===now)mount();},()=>box.remove());
 return true;
}
export const battleHero=(snapshot,hp,max,effects=[])=>({name:snapshot.character.nickname,level:snapshot.character.level,form:snapshot.character.form,items:snapshot.inventory?.items,hp,max,effects});
