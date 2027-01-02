// The yard of the hall as one painting with a picture for every building. Pure: the
// same levels always give the same markup, and only numbers from the validated
// snapshot reach it. Sizes are pixels of the painting, see SIZES.md.
// WORLD is the whole yard; SCENE is what an upright phone shows of it, the rest comes by swiping.
export const WORLD=Object.freeze({width:3138,height:1560});
export const SCENE=Object.freeze({width:1380,height:1560});
// The hall, the fountain and the gate stand on this line; the yard opens with both the club and the barracks in sight.
export const CENTRE=1537,OPEN=1517;
// Left, top, width and height of every picture of the yard, in wood and in stone.
export const ART=Object.freeze({
 "hall-wood":[1215,270,648,380],"hall-stone":[1210,273,657,377],"club-wood":[834,335,346,291],"club-stone":[831,336,362,290],
 "ward-wood":[1858,326,286,305],"ward-stone":[1854,324,292,312],"saw-wood":[2154,351,265,228],"saw-stone":[2163,355,264,222],
 "range-wood":[860,631,498,380],"range-stone":[860,631,502,384],"well-wood":[1377,632,317,224],"well-stone":[1376,631,320,228],
 "bar-wood":[1744,634,466,379],"bar-stone":[1740,625,470,382],"fence-wood":[0,1123,3138,302],"fence-stone":[0,1123,3138,302]});
// Middle and bottom edge of what grows in size on its patch of ground.
export const PLACES=Object.freeze({den:[CENTRE,645],sawmill:[2285,565],barracks:[1976,990],store:[650,606],market:[2649,1190]});
export const SIZE=Object.freeze({store1:[207,190],store2:[358,228],store3:[330,325],
 market1:[300,234],market2:[390,188],market3:[410,196],market4:[420,287],market5:[450,296],
 down0:[105,126],wind:[70,118],granite:[112,118],snarl:[109,118],sage:[78,118]});
// Hired commanders wait below the fountain, the warriors on the way to the barracks.
export const LEADERS=Object.freeze({wind:[1440,905],sage:[1620,905],granite:[1496,1010],snarl:[1606,1022]});
const WARRIORS=[1715,988];
// What a finger presses: left, top, width, height. Nothing here covers anything else.
export const HITS=Object.freeze({
 store:[450,300,350,375],club:[856,335,360,320],den:[1290,290,500,365],ward:[1832,330,290,305],sawmill:[2170,345,460,267],
 range:[862,655,496,355],barracks:[1730,655,480,355],wall:[1320,1216,500,254],market:[2424,940,450,330],
 "plot-west":[880,1025,540,190],"plot-east":[1700,1025,505,190],
 "plot-left-1":[136,392,278,176],"plot-left-2":[306,675,310,176],"plot-left-3":[91,833,214,176],"plot-left-4":[324,1020,384,176],
 "plot-right-1":[2527,614,258,176],"plot-right-2":[2693,426,282,176],"plot-right-3":[2785,764,288,176]});
// Free ground for buildings to come: one on each side of the road to the gate, the rest outside the yard.
export const PLOTS=Object.freeze(Object.keys(HITS).filter(id=>id.startsWith("plot-")));
const third=l=>l<3?1:l<5?2:3;
// Each building turns to stone at a level of its own: the hall with its last age, as in the camp and on the map.
export const STONE=Object.freeze({den:10,sawmill:5,barracks:5,wall:3});
export const matter=(id,level)=>level>=STONE[id]?"stone":"wood";
// Until then it grows at the levels that always changed its look.
export const growth=(id,level)=>level>=STONE[id]?1:id==="den"?level<2?.74:level<4?.87:1:third(level)<2?.84:.92;
// The torches breathe: middle and width of each light, two by every door.
const TORCHES=Object.freeze({den:[[-53,-166],[72,-166]],barracks:[[-38,-91],[47,-91]],range:[[1039,935],[1177,935]],wall:[[1443,1290],[1695,1290]]});
export const lights=levels=>[...["den","barracks"].flatMap(id=>levels[id]?TORCHES[id].map(([x,y])=>{const k=growth(id,levels[id]);return [PLACES[id][0]+x*k,PLACES[id][1]+y*k,150];}):[]),...(levels.barracks?TORCHES.range:[]).map(p=>[...p,120]),...(levels.wall?TORCHES.wall:[]).map(p=>[...p,170])];
// Raiders at home practise on the range: where the feet are, which wolf of archers.webp, and the way of the arrow to the
// target in hundredths of his own picture. The one on the right is turned to the left.
const ARCHERS=[{foot:[985,848],k:0,to:[86,-20]},{foot:[1228,828],k:1,to:[52,-22],flip:true}];
export const archers=n=>ARCHERS.slice(0,n>=10?2:n>0?1:0).map(({foot:[x,y],flip,...a})=>({...a,flip:!!flip,at:[x-(flip?54:46.5),y-120,100.5,123]}));
const round=n=>Math.round(n*10)/10;
const put=(name,x,y,w,h)=>`<image href="./assets/${name==="down0"?"map":"hall"}/${name}.webp" x="${round(x)}" y="${round(y)}" width="${round(w)}" height="${round(h)}"/>`;
const stand=(name,[x,bottom])=>{const [w,h]=SIZE[name];return put(name,x-w/2,bottom-h,w,h);};
const built=(name,k=1,place)=>{const [x,y,w,h]=ART[name];return k===1?put(name,x,y,w,h):put(name,place[0]+(x-place[0])*k,place[1]+(y-place[1])*k,w*k,h*k);};
const pale=s=>`<g opacity=".3">${s}</g>`;
// By night every picture has a twin of the same size in hall/night, and warm light lies on
// the ground before the doors of what is built: middle, half width and half height.
const POOLS=Object.freeze({den:[1537,662,230,46],club:[985,628,110,26],ward:[1990,636,100,24],store:[650,600,150,24],barracks:[1976,996,150,30],range:[1108,1012,110,24],market:[2649,1182,150,26],wall:[1569,1428,230,44]});
function pools(levels,ward){
 const on={den:levels.den,club:levels.den,ward:levels.den&&ward,store:levels.store>2,barracks:levels.barracks,range:levels.barracks,market:levels.market===1,wall:levels.wall};
 return `<radialGradient id="lair-warm"><stop stop-color="#ff9446" stop-opacity=".46"/><stop offset=".45" stop-color="#f08a42" stop-opacity=".2"/><stop offset="1" stop-color="#e07a38" stop-opacity="0"/></radialGradient>`+Object.entries(POOLS).map(([id,[x,y,rx,ry]])=>{const k=growth(id,levels[id]);return on[id]?`<ellipse class="lair-pool" cx="${x}" cy="${y}" rx="${round(rx*k)}" ry="${round(ry*k)}" fill="url(#lair-warm)"/>`:"";}).join("");
}
const byNight=s=>s.replaceAll('"./assets/hall/','"./assets/hall/night/').replace('"./assets/map/','"./assets/hall/night/');
// ready: warriors at home; they stand beside the barracks.
// leaders: hired commanders who are not on a raid.
// time: "day" or "night", the same yard under two lights.
export function sceneMarkup(levels,ready=0,leaders=[],ward=false,time="day"){
 const yard=matter("den",levels.den),camp=matter("barracks",levels.barracks),grown=(id,art)=>built(art+"-"+matter(id,levels[id]),growth(id,levels[id]),PLACES[id]);
 let s=`<image href="./assets/hall/yard-${yard}.webp" width="${WORLD.width}" height="${WORLD.height}"/>`;
 if(time==="night")s+=pools(levels,ward);
 if(levels.den){
  if(levels.store)s+=stand("store"+third(levels.store),PLACES.store);
  s+=built("club-"+yard)+grown("den","hall");
  if(ward)s+=built("ward-"+camp);
  if(levels.sawmill)s+=grown("sawmill","saw");
  // The barracks and its range not built yet show as a pale outline; so do the market and the wall.
  const drill=built("range-"+camp)+(levels.barracks?grown("barracks","bar"):built("bar-wood"));
  s+=levels.barracks?drill:pale(drill);
 }
 s+=built("well-"+yard);
 for(const [id,[x,y]] of Object.entries(LEADERS))if(leaders.includes(id))s+=`<ellipse cx="${x}" cy="${y-3}" rx="${SIZE[id][0]*.45}" ry="7" fill="#000" opacity=".4"/>`+stand(id,[x,y]);
 if(levels.barracks&&ready>0)s+=stand("down0",WARRIORS);
 if(levels.market!==undefined)s+=levels.market?stand("market"+levels.market,PLACES.market):pale(stand("market1",PLACES.market));
 if(levels.wall!==undefined)s+=levels.wall?built("fence-"+matter("wall",levels.wall)):pale(built("fence-wood"));
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WORLD.width} ${WORLD.height}" aria-hidden="true" focusable="false">${time==="night"?byNight(s):s}</svg>`;
}
// Parsed once per picture: redraws every few seconds reuse the same node.
const drawn=new WeakMap();
export function sceneNode(root,levels,ready,leaders,ward,time){
 const key=sceneMarkup(levels,ready,leaders,ward,time),saved=drawn.get(root);
 if(saved?.key===key)return saved.node;
 const doc=root.ownerDocument,parsed=new doc.defaultView.DOMParser().parseFromString(key,"image/svg+xml");
 const node=doc.importNode(parsed.documentElement,true);
 drawn.set(root,{key,node});
 return node;
}
