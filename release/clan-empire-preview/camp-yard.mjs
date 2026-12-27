import {FIRE,mountFire} from "./camp-fire.mjs";
import {PITS,RAISE} from "./camp-pits.mjs";
import {BAG,SCENE,WOLF,campFrame,stageOf} from "./camp-scene.mjs";
import {campBag,campLayers,campWolf} from "./wolf-gear.mjs";
// The camp of another wolf as a visitor sees it: the painting of its lair, its
// own fire pit and the wolf in the things it wears. Nothing here can be tapped.
export function mountYard({doc,root}){
 const win=doc.defaultView,make=(cls,to,tag="div")=>{const n=doc.createElement(tag);n.className=cls;to.append(n);return n;};
 const track=make("camp-track",root),back=make("camp-back",track),under=make("camp-pitground",track),pit=make("camp-pit",track),canvas=make("camp-flame",track,"canvas"),still=make("camp-pitflame",track);
 make("camp-fire",track,"span");
 const figure=make("camp-wolf",track),bag=make("camp-pack",track),sword=make("camp-pack",track),fire=mountFire({canvas,doc});
 canvas.width=384;canvas.height=448;root.setAttribute("aria-hidden","true");
 const put=(n,[l,t,r,b])=>{for(const [k,v,of] of [["left",l,SCENE.width],["top",t,SCENE.height],["width",r-l,SCENE.width],["height",b-t,SCENE.height]])n.style[k]=v/of*100+"%";};
 for(const [n,a] of [[figure,WOLF],[sword,WOLF],[bag,BAG]])put(n,[a.left,a.top,a.left+a.width,a.top+a.height]);
 put(under,FIRE.box);
 // Pictures arrive in their own order; only those still wanted are kept.
 function fill(to,paths){
  const key=paths.join();if(to.dataset.path===key)return;
  to.dataset.path=key;to.replaceChildren(...paths.map(path=>{const img=doc.createElement("img");img.alt="";img.draggable=false;img.src=new URL(path,import.meta.url).href;return img;}));
 }
 function layout(){
  if(root.hidden||!root.clientWidth)return;
  const f=campFrame(root.clientWidth,root.clientHeight),px=n=>n.toFixed(1)+"px";
  track.style.width=px(SCENE.width*f.scale);track.style.height=px(SCENE.height*f.scale);track.style.left=px(f.left);track.style.top=px(f.top);
  track.classList.toggle("camp-narrow",f.left>1);
 }
 const watch=win.ResizeObserver?new win.ResizeObserver(layout):null;let on=false;
 return Object.freeze({
  // yard is absent until the server has answered: then only the wolf and its lair are known.
  show({form,den,yard}){
   const place=stageOf(den),{art}=PITS[yard?.pit??"common"],[l,t,r,b]=FIRE.box;
   root.hidden=false;if(!on){on=true;watch?.observe(root);}
   fill(back,["./assets/scenes/camp-"+place+".webp"]);fill(bag,[campBag(place)]);
   const layers=yard?campLayers(yard.worn.map(i=>({...i,equipped:true}))):[],sheets=layers.filter(x=>x.name);
   fill(figure,sheets.filter(x=>x.slot!=="weapon").map(x=>campWolf(form,x.name)));fill(sword,sheets.filter(x=>x.slot==="weapon").map(x=>campWolf(form,x.name)));
   track.classList.toggle("camp-ownpit",!!art);fire.alone(!!art);
   for(const n of [canvas,still])put(n,art?[l,t-RAISE,r,b-RAISE]:FIRE.box);
   if(art){
    put(pit,art);fill(pit,["./assets/scenes/pit/"+yard.pit+"-lit.webp"]);
    under.style.backgroundPosition=(place+1)*25+"% 0";
    for(const n of [under,still])n.style.backgroundImage||='url("'+new URL("./assets/scenes/fire.webp",import.meta.url).href+'")';
   }else fill(pit,[]);
   fire.show(place);layout();
  },
  hide(){if(on){on=false;watch?.disconnect();fire.hide();}root.hidden=true;},layout
 });
}
