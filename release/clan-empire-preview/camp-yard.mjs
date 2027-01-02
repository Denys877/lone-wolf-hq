import {mountFire} from "./camp-fire.mjs";
import {mountWind} from "./camp-wind.mjs";
import {mountMoon} from "./camp-moon.mjs";
import {mountSides} from "./camp-scene.mjs";
import {airOf,campPads,followView,homeOf,scenePath,stageOf,windSize} from "./camp-views.mjs";
import {HEADED,campBag,campCrest,campLayers,campSeat,campWolf,campVisibleGear} from "./wolf-gear.mjs";
// The camp of another wolf as a visitor sees it: the painting of its lair, its
// own fire pit and the wolf in the things it wears (without a helmet or shield in the camp). Nothing here can be tapped.
export function mountYard({doc,root}){
 const win=doc.defaultView,make=(cls,to,tag="div")=>{const n=doc.createElement(tag);n.className=cls;to.append(n);return n;};
 const track=make("camp-track",root),back=make("camp-back",track),eye=followView({doc,root,stage:()=>stageOf(last?.den??0),home:()=>homeOf(last?.den??0),turn}),sides=mountSides({doc,track,back,view:eye.view}),under=make("camp-pitground",track),pit=make("camp-pit",track),still=make("camp-pitflame",track);
 make("camp-fire",track,"span");
 // The same moon as at home, only to look at: its button and card stay out of the page.
 const moon=mountMoon({doc,track,card:doc.createElement("section"),spot:doc.createElement("button"),sky:eye.view.sky});
 const home=make("camp-home",track),seat=make("camp-seat",track),figure=make("camp-wolf",track),guard=make("camp-shield",track),bag=make("camp-pack",track),winds=new Map(),fires=new Map();
 let last=null,wind=air(),canvas=null,fire=null;burn();
 root.setAttribute("aria-hidden","true");
 function put(n,[l,t,r,b]){const {width:w,height:h}=eye.view;for(const [k,v,of] of [["left",l,w],["top",t,h],["width",r-l,w],["height",b-t,h]])n.style[k]=v/of*100+"%";}
 function air(){
  const {id,wind:own}=eye.view;
  if(!winds.has(id)){const n=doc.createElement("canvas"),[l,t,r,b]=own.box;n.className="camp-wind";[n.width,n.height]=windSize(eye.view,win);pit.after(n);put(n,own.box);winds.set(id,mountWind({canvas:n,doc,wind:own}));}
  return winds.get(id);
 }
 function burn(){
  const own=eye.view.fire,known=fires.get(own.sheet);if(known&&known.n===canvas)return;
  fire?.hide();canvas?.remove();canvas=known?.n??Object.assign(make("camp-flame",track,"canvas"),{width:384,height:448});still.before(canvas);
  fire=known?.fire??mountFire({canvas,doc,fire:own});fires.set(own.sheet,{n:canvas,fire});
 }
 function settle(){
  const {view}=eye;track.classList.toggle("camp-day",view.day);sides.look(view);moon.over(view.sky);
  for(const n of [seat,figure,guard])put(n,view.wolf);
  put(bag,view.bag);put(home,view.home.box);put(under,view.fire.box);for(const n of moon.sheets)put(n,view.sky.box);
  for(const n of [under,still])n.style.backgroundSize=view.fire.cells*100+"% 100%";
 }
 function turn(img,stage,house){
  wind.picture("s",null);wind.hide();wind=air();burn();delete back.dataset.path;back.replaceChildren();settle();
  fill(home,[]);if(house){home.dataset.path=house.path;home.append(house.img);}
  if(img){back.dataset.path=scenePath(eye.view.scene(stage));back.append(img);wind.picture("s",img);moon.picture(stage);sides.at(stage);}
  if(last&&!root.hidden)draw(last);
 }
 settle();
 // Pictures arrive in their own order; only those still wanted are kept.
 function fill(to,paths){
  const parts=paths.filter(Boolean).map(p=>typeof p==="string"?{path:p}:p),key=parts.map(p=>p.path+Object.values(p.at??{})+(p.cut??"")).join();if(to.dataset.path===key)return;
  to.dataset.path=key;to.replaceChildren(...parts.map(({path,at,cut=""})=>{const img=doc.createElement("img");img.alt="";img.draggable=false;Object.assign(img.style,at,{clipPath:cut});img.src=new URL(path,import.meta.url).href;return img;}));
 }
 // The wind bends the painting itself, so it waits for the one on the screen.
 function blow(stage){
  const img=back.querySelector("img"),breeze=wind,go=()=>{if(back.contains(img)){breeze.picture("s",img);moon.picture(stage);}};
  wind.picture("s",null);moon.picture(null);if(img.complete&&img.naturalWidth)go();else img.onload=go;
 }
 function layout(){
  if(root.hidden||!root.clientWidth)return;
  eye.look();
  const {view}=eye,f=view.frame(root.clientWidth,root.clientHeight,campPads(root)),px=n=>n.toFixed(1)+"px";
  track.style.width=px(view.width*f.scale);track.style.height=px(view.height*f.scale);track.style.left=px(f.left);track.style.top=px(f.top);
  sides.frame(f);moon.frame(f);
 }
 const watch=win.ResizeObserver?new win.ResizeObserver(layout):null;let on=false;
 // yard is absent until the server has answered: then only the wolf and its lair are known.
 function draw({form,den,yard,now}){
  const {view}=eye,place=stageOf(den),house=homeOf(den),art=view.pits[yard?.pit],[l,t,r,b]=view.fire.box,rise=art?view.raise:0;
  const scene=scenePath(view.scene(place));if(back.dataset.path!==scene){fill(back,[scene]);blow(place);}fill(home,house?[scenePath(view.home.picture(house))]:[]);sides.at(place);fill(bag,[campBag]);
  const worn=campVisibleGear(yard?.worn.map(i=>({...i,equipped:true}))),sheets=yard?campLayers(worn).filter(x=>x.name):[],crest=yard?campCrest(form,worn):{};
  fill(seat,yard&&view.seat?[campSeat(form,worn)]:[]);
  fill(figure,[crest.lining,...sheets.map(x=>({path:campWolf(form,x.name),cut:HEADED.includes(x.slot)?crest.cut:""})),crest.helmet]);fill(guard,[crest.shield]);
  track.classList.toggle("camp-ownpit",!!art);fire.alone(!!art);
  for(const n of [canvas,still])put(n,[l,t-rise,r,b-rise]);
  if(art){
   put(pit,art);fill(pit,["./assets/scenes/pit/"+yard.pit+"-lit.webp"]);
   under.style.backgroundPosition=view.cell(place)/(view.fire.cells-1)*100+"% 0";
   for(const n of [under,still])n.style.backgroundImage='url("'+new URL(scenePath(view.fire.sheet),import.meta.url).href+'")';
  }else fill(pit,[]);
  fire.show(view.cell(place));wind.show(airOf(house,place));moon.show(now,"en");layout();
 }
 return Object.freeze({
  show({form,den,yard,now=Date.now()}){
   const fresh=!on;last={form,den,yard,now};root.hidden=false;if(!on){on=true;watch?.observe(root);}
   if(fresh)eye.look(true);
   draw(last);
  },
  hide(){if(on){on=false;watch?.disconnect();fire.hide();wind.hide();moon.hide();}root.hidden=true;},layout
 });
}
