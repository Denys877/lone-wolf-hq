import {FIRE,mountFire} from "./camp-fire.mjs";
import {WIND,mountWind} from "./camp-wind.mjs";
import {SKY,mountMoon} from "./camp-moon.mjs";
import {PITS,RAISE} from "./camp-pits.mjs";
import {BAG,SCENE,WOLF,campFrame,mountSides,stageOf} from "./camp-scene.mjs";
import {HEADED,campBag,campCrest,campLayers,campSeat,campWolf,campVisibleGear} from "./wolf-gear.mjs";
// The camp of another wolf as a visitor sees it: the painting of its lair, its
// own fire pit and the wolf in the things it wears (without a helmet or shield in the camp). Nothing here can be tapped.
export function mountYard({doc,root}){
 const win=doc.defaultView,make=(cls,to,tag="div")=>{const n=doc.createElement(tag);n.className=cls;to.append(n);return n;};
 const track=make("camp-track",root),back=make("camp-back",track),sides=mountSides({doc,track,back}),air=make("camp-wind",track,"canvas"),under=make("camp-pitground",track),pit=make("camp-pit",track),canvas=make("camp-flame",track,"canvas"),still=make("camp-pitflame",track);
 make("camp-fire",track,"span");
 // The same moon as at home, only to look at: its button and card stay out of the page.
 const moon=mountMoon({doc,track,card:doc.createElement("section"),spot:doc.createElement("button")});
 const seat=make("camp-seat",track),figure=make("camp-wolf",track),guard=make("camp-shield",track),bag=make("camp-pack",track),fire=mountFire({canvas,doc}),wind=mountWind({canvas:air,doc});
 air.width=1024;air.height=528;canvas.width=384;canvas.height=448;root.setAttribute("aria-hidden","true");
 const put=(n,[l,t,r,b])=>{for(const [k,v,of] of [["left",l,SCENE.width],["top",t,SCENE.height],["width",r-l,SCENE.width],["height",b-t,SCENE.height]])n.style[k]=v/of*100+"%";};
 for(const [n,a] of [[seat,WOLF],[figure,WOLF],[guard,WOLF],[bag,BAG]])put(n,[a.left,a.top,a.left+a.width,a.top+a.height]);
 put(under,FIRE.box);put(air,WIND.box);for(const n of track.querySelectorAll(".camp-sky,.camp-moon"))put(n,SKY.box);
 // Pictures arrive in their own order; only those still wanted are kept.
 function fill(to,paths){
  const parts=paths.filter(Boolean).map(p=>typeof p==="string"?{path:p}:p),key=parts.map(p=>p.path+Object.values(p.at??{})+(p.cut??"")).join();if(to.dataset.path===key)return;
  to.dataset.path=key;to.replaceChildren(...parts.map(({path,at,cut=""})=>{const img=doc.createElement("img");img.alt="";img.draggable=false;Object.assign(img.style,at,{clipPath:cut});img.src=new URL(path,import.meta.url).href;return img;}));
 }
 // The wind bends the painting itself, so it waits for the one on the screen.
 function blow(stage){
  const img=back.querySelector("img"),go=()=>{if(back.contains(img)){wind.picture("s",img);moon.picture(stage);}};
  wind.picture("s",null);moon.picture(null);if(img.complete&&img.naturalWidth)go();else img.onload=go;
 }
 function layout(){
  if(root.hidden||!root.clientWidth)return;
  const f=campFrame(root.clientWidth,root.clientHeight),px=n=>n.toFixed(1)+"px";
  track.style.width=px(SCENE.width*f.scale);track.style.height=px(SCENE.height*f.scale);track.style.left=px(f.left);track.style.top=px(f.top);
  sides.frame(f);moon.frame(f);
 }
 const watch=win.ResizeObserver?new win.ResizeObserver(layout):null;let on=false;
 return Object.freeze({
  // yard is absent until the server has answered: then only the wolf and its lair are known.
  show({form,den,yard,now=Date.now()}){
   const place=stageOf(den),{art}=PITS[yard?.pit??"common"],[l,t,r,b]=FIRE.box;
   root.hidden=false;if(!on){on=true;watch?.observe(root);}
   const scene="./assets/scenes/camp-"+place+".webp";if(back.dataset.path!==scene){fill(back,[scene]);blow(place);}sides.at(place);fill(bag,[campBag]);
   const worn=campVisibleGear(yard?.worn.map(i=>({...i,equipped:true}))),sheets=yard?campLayers(worn).filter(x=>x.name):[],crest=yard?campCrest(form,worn):{};
   fill(seat,yard?[campSeat(form,worn)]:[]);
   fill(figure,[crest.lining,...sheets.map(x=>({path:campWolf(form,x.name),cut:HEADED.includes(x.slot)?crest.cut:""})),crest.helmet]);fill(guard,[crest.shield]);
   track.classList.toggle("camp-ownpit",!!art);fire.alone(!!art);
   for(const n of [canvas,still])put(n,art?[l,t-RAISE,r,b-RAISE]:FIRE.box);
   if(art){
    put(pit,art);fill(pit,["./assets/scenes/pit/"+yard.pit+"-lit.webp"]);
    under.style.backgroundPosition=(place+1)*25+"% 0";
    for(const n of [under,still])n.style.backgroundImage||='url("'+new URL("./assets/scenes/fire.webp",import.meta.url).href+'")';
   }else fill(pit,[]);
   fire.show(place);wind.show(place);moon.show(now,"en");layout();
  },
  hide(){if(on){on=false;watch?.disconnect();fire.hide();wind.hide();moon.hide();}root.hidden=true;},layout
 });
}
