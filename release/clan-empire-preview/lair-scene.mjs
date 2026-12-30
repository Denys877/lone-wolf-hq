// The lair as a painted clearing with a picture for every building. Pure: the
// same levels always give the same markup, and only numbers from the validated
// snapshot reach it. Sizes are pixels of the painting, see SIZES.md.
// SCENE is what one screen shows; SIDE is the free land on each side of it, seen by swiping.
export const SCENE={width:1045,height:1560};
export const SIDE=700;
// Middle and bottom edge of each building on its patch of ground.
export const PLACES=Object.freeze({den:[525,570],sawmill:[167,858],store:[855,1030],barracks:[255,1215],market:[1255,1190]});
export const WARD=[862,655];
// The palisade closes the only way in, across the whole foot of the painting and both sides; towers rise with level three.
export const WALL=[522.5,1540];
// Width and height of every picture.
export const ART=Object.freeze({den0:[300,294],den1:[420,325],den2:[520,406],den3:[560,529],saw1:[230,183],saw2:[290,226],saw3:[330,302],
 store1:[207,190],store2:[290,237],store3:[330,325],bar0:[340,187],bar1:[350,201],bar2:[360,269],bar3:[370,373],down0:[150,180],ward:[210,200],wall1:[2445,330],wall2:[2445,330],
 market1:[300,228],market2:[390,188],market3:[410,196],market4:[420,286],market5:[450,296],
 wind:[94,160],granite:[154,162],snarl:[144,156],sage:[103,158]});
// Hired commanders: the scout and the healer by the fire, the fighters on the way to the gate.
export const LEADERS=Object.freeze({wind:[392,822],sage:[652,822],snarl:[455,1035],granite:[655,1045]});
const third=l=>l<3?1:l<5?2:3;
// The den keeps the look it has in the camp and on the world map.
export const artOf=(id,level)=>id==="barracks"?"bar"+(level?third(level):0):!level?null:
 id==="den"?"den"+(level<2?0:level<4?1:level<10?2:3):id==="market"?"market"+level:(id==="sawmill"?"saw":"store")+third(level);
const picture=(name,x,bottom)=>{
 const [w,h]=ART[name],folder=/^(den|down)/.test(name)?"map":"hall";
 return `<image href="./assets/${folder}/${name}.webp" x="${x-w/2}" y="${bottom-h}" width="${w}" height="${h}"/>`;
};
// ready: warriors at home; they stand beside the barracks.
// leaders: hired commanders who are not on a raid.
export function sceneMarkup(levels,ready=0,leaders=[],ward=false){
 let s=`<image href="./assets/hall/ground.webp" x="${-SIDE}" width="${SCENE.width+2*SIDE}" height="${SCENE.height}"/>`;
 const camp=()=>Object.entries(LEADERS).filter(([id])=>leaders.includes(id)).map(([id,[x,y]])=>`<ellipse cx="${x}" cy="${y-4}" rx="${ART[id][0]*.45}" ry="9" fill="#000" opacity=".4"/>`+picture(id,x,y)).join("");
 if(ward)s+=picture("ward",...WARD);
 for(const [id,[x,y]] of Object.entries(PLACES)){if(id==="barracks")s+=camp();const name=artOf(id,levels[id]);if(name)s+=picture(name,x,y);}
 // So does a market, on the free land to the right.
 if(levels.market===0)s+=`<g opacity=".3">${picture("market1",...PLACES.market)}</g>`;
 const fence=()=>picture("wall"+(levels.wall<3?1:2),...WALL);
 if(levels.barracks&&ready>0)s+=picture("down0",690,1215);
 // A palisade not built yet shows as a pale outline.
 if(levels.wall!==undefined)s+=levels.wall?fence():`<g opacity=".3">${fence()}</g>`;
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-SIDE} 0 ${SCENE.width+2*SIDE} ${SCENE.height}" aria-hidden="true" focusable="false">${s}</svg>`;
}
// Parsed once per picture: redraws every few seconds reuse the same node.
const drawn=new WeakMap();
export function sceneNode(root,levels,ready,leaders,ward){
 const key=sceneMarkup(levels,ready,leaders,ward),saved=drawn.get(root);
 if(saved?.key===key)return saved.node;
 const doc=root.ownerDocument,parsed=new doc.defaultView.DOMParser().parseFromString(key,"image/svg+xml");
 const node=doc.importNode(parsed.documentElement,true);
 drawn.set(root,{key,node});
 return node;
}
