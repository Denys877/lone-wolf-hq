// The lair as a drawn night scene. Pure: the same levels always give the same
// picture. Only numbers from the validated snapshot reach the markup.
export const SCENE={width:390,height:630};
const W=SCENE.width,H=SCENE.height;
let seed=11;
const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const P=(d,f,x='')=>`<path d="${d}" fill="${f}" ${x}/>`,R=(x,y,w,h,f,e='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${e}/>`,C=(x,y,r,f,e='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`,E=(x,y,a,b,f,e='')=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${e}/>`;
const L=(a,b,c,d,s,w=1,e='')=>`<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${s}" stroke-width="${w}" ${e}/>`;
function pine(x,y,h,c,hi){const w=h*.42;let s=R(x-h*.03,y-h*.12,h*.06,h*.14,'#1a130d');for(let i=0;i<4;i++){const t=y-h*.1-i*h*.21,ww=w*(1-i*.21),hh=h*.36;s+=P(`M${x} ${t-hh}L${x+ww/2} ${t}Q${x} ${t-hh*.14} ${x-ww/2} ${t}Z`,c);if(hi)s+=P(`M${x} ${t-hh}L${x-ww/2} ${t}Q${x-ww*.2} ${t-hh*.1} ${x-ww*.08} ${t-hh*.1}Z`,hi);}return s;}
const glow=(x,y,r,o=.6)=>C(x,y,r,'url(#lair-fire)',`opacity="${o}"`);
const shadow=(x,y,a)=>E(x,y,a,a*.2,'#000','opacity=".45"');
function fire(x,y,s=1){return glow(x,y-6*s,44*s,.75)+L(x-9*s,y+2,x+9*s,y-2,'#3a2414',4*s)+L(x-9*s,y-2,x+9*s,y+2,'#4a2f19',4*s)+P(`M${x-7*s} ${y-1}Q${x-9*s} ${y-10*s} ${x-2*s} ${y-16*s}Q${x-1*s} ${y-22*s} ${x+2*s} ${y-26*s}Q${x+3*s} ${y-17*s} ${x+7*s} ${y-12*s}Q${x+9*s} ${y-5*s} ${x+6*s} ${y-1}Z`,'#e8792b')+P(`M${x-3.5*s} ${y-1}Q${x-4*s} ${y-8*s} ${x+1*s} ${y-15*s}Q${x+6*s} ${y-6*s} ${x+3.5*s} ${y-1}Z`,'#ffd36b');}
// Log house: gable front (left) and a long side (right)
function house(x,y,w,h,d,o={}){const {wall='#5b3f27',side='#3f2b1b',roof='#2d2a27',roofHi='#4a433a',win=1,stone=0}=o,g=h*.75;let s=shadow(x+(w+d)/2,y+2,(w+d)*.62);
 s+=P(`M${x+w} ${y}L${x+w+d} ${y-d*.16}V${y-h-d*.16}L${x+w} ${y-h}Z`,side)+P(`M${x} ${y}V${y-h}L${x+w/2} ${y-h-g}L${x+w} ${y-h}V${y}Z`,wall);
 for(let i=1;i<h/6;i++)s+=L(x,y-i*6,x+w,y-i*6,'#00000055',1.2)+L(x+w,y-i*6,x+w+d,y-i*6-d*.16,'#00000055',1.2);
 if(stone)s+=P(`M${x} ${y}V${y-10}H${x+w}L${x+w+d} ${y-10-d*.16}V${y-d*.16}L${x+w} ${y}Z`,'#55524c')+[...Array(Math.floor((w+d)/9))].map((_,i)=>L(x+4+i*9,y-(i*9>w?(i*9-w)*.16:0),x+4+i*9,y-9-(i*9>w?(i*9-w)*.16:0),'#33312d',1)).join('');
 s+=P(`M${x+w/2} ${y-h-g-4}L${x+w/2+d} ${y-h-g-4-d*.16}L${x+w+d+6} ${y-h+3-d*.16}L${x+w+6} ${y-h+4}Z`,roof)+P(`M${x+w/2} ${y-h-g-4}L${x+w/2+d} ${y-h-g-4-d*.16}L${x+w/2+d+3} ${y-h-g-d*.16}L${x+w/2+3} ${y-h-g}Z`,roofHi);
 for(let i=1;i<5;i++){const t=i/5,ax=x+w/2+(w/2+6)*t,ay=y-h-g-4+(g+8)*t;s+=L(ax,ay,ax+d,ay-d*.16,'#00000050',1.3);}
 s+=P(`M${x-6} ${y-h+4}L${x+w/2} ${y-h-g-5}L${x+w+6} ${y-h+4}L${x+w+1} ${y-h+5}L${x+w/2} ${y-h-g+4}L${x-1} ${y-h+5}Z`,roofHi);
 const dw=w*.28;s+=glow(x+w/2,y-8,w*.7,.4)+P(`M${x+w/2-dw/2} ${y}V${y-h*.6}Q${x+w/2} ${y-h*.85} ${x+w/2+dw/2} ${y-h*.6}V${y}Z`,'#1a100a')+P(`M${x+w/2-dw/2+2} ${y}V${y-h*.56}Q${x+w/2} ${y-h*.76} ${x+w/2+dw/2-2} ${y-h*.56}V${y}Z`,'#d98a35','opacity=".75"');
 for(let i=0;i<win;i++){const wx=x+w+d*(i+.5)/win-4,wy=y-h*.45-(wx-x-w)*.16;s+=glow(wx+4,wy,15,.5)+P(`M${wx} ${wy+5}V${wy-5}L${wx+8} ${wy-6.3}V${wy+3.7}Z`,'#ffc866');}
 return s;}
const logs=(x,y,n)=>{let s=shadow(x+n*4.5,y+1,n*6);for(let r=0;r<n;r++)for(let i=0;i<n-r;i++){const cx=x+i*9+r*4.5,cy=y-4-r*7.6;s+=R(cx,cy-4.2,20,8.4,'#6a4527')+C(cx,cy,4.4,'#b98a55')+C(cx,cy,2.2,'none','stroke="#7d5530" stroke-width="1"');}return s;};
const banner=(x,y,h,k=1)=>L(x,y,x,y-h,'#2a1c11',3)+P(`M${x+1} ${y-h+2}h${15*k}v${24*k}l${-7.5*k} ${-6*k}l${-7.5*k} ${6*k}Z`,'#7d211b','stroke="#c9a562" stroke-width="1"')+`<g transform="translate(${x+8.5*k} ${y-h+11*k}) scale(${.42*k})">${wolf('#e5c582')}</g>`;
const wolf=f=>P('M-13 -14L-6 -7Q0 -10 6 -7L13 -14L12 0Q9 7 4 10L0 15L-4 10Q-9 7 -12 0Z',f)+P('M-7 -1L-2 2L-6 3ZM7 -1L2 2L6 3Z','#3a0f0c');
const crate=(x,y,s=12)=>R(x,y-s,s,s,'#6b4a2c','stroke="#2e1e12" stroke-width="1.2"')+L(x+1,y-1,x+s-1,y-s+1,'#2e1e12',1.4)+P(`M${x+s} ${y}l5 -2v${-s}l-5 2Z`,'#432c1a')+P(`M${x} ${y-s}l5 -2h${s}l-5 2Z`,'#8a643f');
const barrel=(x,y)=>P(`M${x} ${y}q-3 -8 0 -16h11q3 8 0 16Z`,'#5e3d22')+L(x-1,y-4,x+12,y-4,'#8f8a80',1.3)+L(x-1,y-12,x+12,y-12,'#8f8a80',1.3)+E(x+5.5,y-16,5.5,1.8,'#8a643f');
function den(l){if(!l)return plot(195,262);const x=195,y=262,k=.78+Math.min(l,5)*.055+Math.max(0,l-5)*.012;let s=`<g transform="translate(${x} ${y}) scale(${k}) translate(${-x} ${-y})">`+shadow(x,y+3,95);
 if(l>=10)s+=R(x-22,y-168,44,74,'#5a5751')+[0,1,2,3].map(i=>R(x-25+i*14,y-177,8,10,'#66635c')).join('')+R(x-25,y-168,50,5,'#66635c')+[-10,10].map(a=>glow(x+a,y-143,12,.6)+R(x+a-3,y-149,6,11,'#ffc866')).join('')+banner(x,y-168,40,1.1);
 s+=P(`M${x-92} ${y}L${x-84} ${y-34}L${x-62} ${y-52}L${x-55} ${y-84}L${x-26} ${y-100}L${x-8} ${y-122}L${x+22} ${y-106}L${x+48} ${y-88}L${x+60} ${y-56}L${x+84} ${y-38}L${x+92} ${y}Z`,'url(#lair-rock)');
 s+=P(`M${x-8} ${y-122}L${x+22} ${y-106}L${x+48} ${y-88}L${x+60} ${y-56}L${x+84} ${y-38}L${x+92} ${y}L${x+48} ${y}L${x+38} ${y-52}L${x+14} ${y-82}Z`,'#1e1f22','opacity=".75"')+P(`M${x-8} ${y-122}L${x-26} ${y-100}L${x-55} ${y-84}L${x-30} ${y-86}L${x-10} ${y-106}Z`,'#8d9096','opacity=".5"')+P(`M${x-84} ${y-34}L${x-62} ${y-52}L${x-40} ${y-48}L${x-60} ${y-36}Z`,'#80838a','opacity=".45"');
 s+=P(`M${x-34} ${y}Q${x-38} ${y-52} ${x} ${y-62}Q${x+38} ${y-52} ${x+34} ${y}Z`,'#0b0806')+P(`M${x-28} ${y}Q${x-31} ${y-44} ${x} ${y-54}Q${x+31} ${y-44} ${x+28} ${y}Z`,'url(#lair-cave)');
 // fangs of the wolf-mouth entrance
 s+=[-18,-6,6,18].map(a=>P(`M${x+a-4} ${y-58+Math.abs(a)*.42}h8l-4 ${12+(Math.abs(a)>10?4:0)}Z`,'#d9ccb2')).join('');
 if(l>=2)s+=[-46,46].map(a=>glow(x+a,y-40,26,.8)+L(x+a,y,x+a,y-32,'#2a1c11',4)+P(`M${x+a-5} ${y-32}q-2 -9 5 -16q7 7 5 16Z`,'#f09a3a')).join('');
 if(l>=3)s+=`<g transform="translate(${x} ${y-84}) scale(1.35)">${wolf('#c9a562')}</g>`;
 if(l>=4)s+=[-1,1].map(q=>P(`M${x+q*64} ${y}v-66h${q*16}v66Z`,'#4c4a47')+P(`M${x+q*60} ${y-66}h${q*24}l${-q*12} -20Z`,'#2d2a27')+R(x+q*72-3,y-52,6,10,'#ffc866')).join('');
 if(l>=5)s+=banner(x-78,y-60,44,1.25)+banner(x+70,y-60,44,1.25)+P(`M${x-15} ${y-103}l-3 -14l9 6l9 -12l9 12l9 -6l-3 14Z`,'#e5c582');
 // Six to ten: palisade, braziers, stone walls, corner towers, the keep.
 for(const q of l>=6?[-1,1]:[]){
  const at=n=>x+q*n;
  if(l<8)for(let i=0;i<5;i++)s+=P(`M${at(96+i*9)-4} ${y+2}v${-34+i%2*3}l4 -8l4 8v${34-i%2*3}Z`,i%2?'#4a301c':'#5b3c23');
  else{const a=Math.min(at(90),at(140));s+=R(a,y-38,50,40,'#4c4a47')+[0,1,2,3].map(i=>R(a+1+i*13,y-46,8,9,'#57544f')).join('')+[12,24].map((v,i)=>L(a,y-v,a+50,y-v,'#33312d',1.2)+L(a+14+i*12,y-v,a+14+i*12,y-v-12,'#33312d',1.2)).join('');}
  if(l>=7)s+=glow(at(112),y+2,24,.8)+P(`M${at(112)-7} ${y+4}h14l-3 8h-8Z`,'#2a2b2e')+P(`M${at(112)-5} ${y+4}q-2 -9 5 -16q7 7 5 16Z`,'#f09a3a');
  if(l>=9)s+=R(at(140)-11,y-84,22,86,'#55524c')+R(at(140)-14,y-92,28,9,'#605d56')+P(`M${at(140)-15} ${y-92}h30l-15 -26Z`,'#5a1f1a')+glow(at(140),y-64,14,.6)+R(at(140)-3,y-70,6,11,'#ffc866');
 }
 return s+'</g>';}
function sawmill(l){if(!l)return plot(84,384);const x=24,y=384;let s='';const w=30+l*2,h=20+l*2,d=34+l*5;s+=house(x,y,w,h,d,{win:l>=4?2:1,stone:l>=4});
 const bx=x+w+d+4,by=y+6;if(l>=3)s+=`<g transform="translate(${x+w+d*.75} ${y-3})">${C(0,0,17,'#4a3018')}${C(0,0,13,'#1a2226')}${[...Array(8)].map((_,i)=>L(0,0,16*Math.cos(i*.785),16*Math.sin(i*.785),'#7d5530',3)).join('')}${C(0,0,3,'#c9a562')}</g>`;
 s+=logs(bx-6,by+18,l>=4?4:l>=2?3:2);s+=L(x+4,by+20,x+38,by+20,'#5a3b22',5)+L(x+8,by+20,x+8,by+30,'#3a2414',3)+L(x+34,by+20,x+34,by+30,'#3a2414',3)+C(x+21,by+15,10,'#aeb4b8')+C(x+21,by+15,10,'none','stroke="#e8ecee" stroke-width="2" stroke-dasharray="2.5 2.2"')+C(x+21,by+15,2,'#333')+R(x+8,by+16,26,4,'#5a3b22');return s;}
function store(l){if(!l)return plot(310,384);const x=262,y=384;let s=house(x,y,34+l*2,22+l*2.5,36+l*4,{wall:'#4e463b',side:'#38322a',roof:'#3b2418',roofHi:'#5e3d28',win:l>=3?2:1,stone:l>=2});
 s+=crate(x-6,y+18)+(l>=2?crate(x+13,y+20,14)+barrel(x+40,y+18):'')+(l>=3?crate(x-3,y+6,10)+barrel(x+56,y+15):'')+(l>=4?crate(x+76,y+12,15)+crate(x+78,y-3,11):'');return s;}
function barracks(l,ready){const x=150,y=516;if(!l)return plot(195,494);let s=house(x-l*3,y,40+l*2,24+l*2,44+l*4,{wall:'#503022',side:'#372017',roof:'#26282c',roofHi:'#474b52',win:l>=3?3:2,stone:l>=2})+banner(x-16-l*3,y+4,62,1.15);
 if(l>=3)s+=banner(x+94+l*6,y+4,50,1);
 for(let i=0;i<ready;i++){const wx=96+i*13,wy=546+(i%2)*5;s+=shadow(wx,wy+1,7)+P(`M${wx-6} ${wy}l1 -14q5 -5 10 0l1 14Z`,i%2?'#3a3d43':'#4a2a20')+`<g transform="translate(${wx} ${wy-19}) scale(.42)">${wolf('#a9a59c')}</g>`+L(wx+7,wy+1,wx+7,wy-28,'#7d5530',1.6)+P(`M${wx+4.5} ${wy-27}l2.5 -8l2.5 8Z`,'#d5dade');}
 s+=C(288,541,8,'#8c2a20')+C(288,541,5,'#d9ccb2')+C(288,541,2.3,'#8c2a20')+L(288,549,288,556,'#3a2414',3);return s;}
function plot(x,y){
 let s=E(x,y,50,14,'#17130d','stroke="#c9a562" stroke-width="1.6" stroke-dasharray="6 5"');
 for(const a of [-40,-14,14,40])s+=L(x+a,y-(Math.abs(a)>30?2:12),x+a,y-(Math.abs(a)>30?16:26),'#5a3b22',3);
 return s+C(x,y-8,13,'#201a11','stroke="#c9a562" stroke-width="1.6"')+L(x-7,y-8,x+7,y-8,'#e5c582',2.4)+L(x,y-15,x,y-1,'#e5c582',2.4);
}
// Commanders wait by the campfire, each in a cloak of their own.
const cloaks={wind:["#4f7ea6","#cfd9e2",158,386],granite:["#6f6c63","#8f8a80",236,386],snarl:["#93291e","#6d4a3a",170,408],sage:["#58793a","#e4e0d4",224,408]};
function leader(id){
 const [cloak,fur,x,y]=cloaks[id];
 return shadow(x,y+1,10)+P(`M${x-9} ${y}l2 -20q7 -7 14 0l2 20Z`,cloak,'stroke="#c9a562" stroke-width="1"')+P(`M${x-2} ${y}v-17h4v17Z`,'#1a130d','opacity=".5"')+C(x,y-17,1.8,'#e5c582')+`<g transform="translate(${x} ${y-27}) scale(.6)">${wolf(fur)}</g>`;
}
// ready: warriors at home, drawn as up to six figures.
export function sceneMarkup(levels,ready=0,leaders=[]){
 seed=11;
 let s=`<defs><linearGradient id="lair-sky" x2="0" y2="1"><stop stop-color="#0b1018"/><stop offset=".55" stop-color="#1d2b3a"/><stop offset="1" stop-color="#34424a"/></linearGradient><linearGradient id="lair-gr" x2="0" y2="1"><stop stop-color="#222b22"/><stop offset=".5" stop-color="#1b2119"/><stop offset="1" stop-color="#0f110d"/></linearGradient><linearGradient id="lair-rock" x2="1" y2="1"><stop stop-color="#6d7076"/><stop offset=".6" stop-color="#3e4044"/><stop offset="1" stop-color="#222326"/></linearGradient><radialGradient id="lair-cave" cy=".9" r=".9"><stop stop-color="#ffb84e"/><stop offset=".4" stop-color="#a34f18"/><stop offset="1" stop-color="#1a0c05"/></radialGradient><radialGradient id="lair-fire"><stop stop-color="#ffb44a" stop-opacity=".75"/><stop offset=".5" stop-color="#e8792b" stop-opacity=".22"/><stop offset="1" stop-color="#e8792b" stop-opacity="0"/></radialGradient><radialGradient id="lair-mn"><stop stop-color="#dfe8f0" stop-opacity=".5"/><stop offset="1" stop-color="#dfe8f0" stop-opacity="0"/></radialGradient></defs>`;
 s+=R(0,0,W,H,'url(#lair-sky)');for(let i=0;i<45;i++)s+=C(rnd()*W,rnd()*130,rnd()*1.1+.3,'#fff',`opacity="${.3+rnd()*.6}"`);
 s+=C(312,62,75,'url(#lair-mn)')+C(312,62,25,'#e9e4d2')+C(304,56,5,'#cfc8b2')+C(320,69,4,'#cfc8b2')+C(317,52,2.5,'#cfc8b2');
 s+=P('M0 175L45 110L80 145L130 78L175 135L215 100L262 150L305 108L350 150L390 118V260H0Z','#1a2530')+P('M130 78L112 101L128 97L137 104L148 100Z','#6c7c8a','opacity=".6"');
 for(let i=0;i<30;i++)s+=pine(i*14-6+rnd()*8,205+rnd()*14,62+rnd()*36,'#121c1e');for(let i=0;i<17;i++)s+=pine(i*25-5+rnd()*12,232+rnd()*12,72+rnd()*34,'#17241f','#22342b');
 s+=P(`M0 236Q100 218 195 226T390 232V${H}H0Z`,'url(#lair-gr)');
 for(let i=0;i<110;i++){const x=rnd()*W,y=262+rnd()*320;s+=P(`M${x} ${y}l-2 -6l3 4l2 -6l1 8Z`,'#33402a',`opacity="${.35+rnd()*.5}"`);}
 s+=P('M178 262Q190 330 150 370Q120 398 84 404L88 418Q150 410 182 384Q196 420 186 470L214 470Q216 410 208 384Q250 408 304 414L306 400Q250 392 224 360Q206 330 214 262Z','#4a3c2a','opacity=".75"');
 s+=den(levels.den)+pine(14,318,92,'#16231c','#263a2c')+pine(376,314,98,'#16231c','#263a2c')+sawmill(levels.sawmill)+store(levels.store)+fire(196,378,1.05)+leaders.filter(id=>Object.hasOwn(cloaks,id)).map(leader).join("")+barracks(levels.barracks,ready);
 s+=pine(28,560,112,'#101812','#1c2a1e')+pine(-4,590,130,'#0d140f','#18241a')+pine(366,566,116,'#101812','#1c2a1e')+pine(396,592,130,'#0d140f','#18241a');
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false">${s}</svg>`;
}
// Parsed once per picture: redraws every few seconds reuse the same node.
const drawn=new WeakMap();
export function sceneNode(root,levels,ready,leaders=[]){
 const key=JSON.stringify([levels,ready,leaders]),saved=drawn.get(root);
 if(saved?.key===key)return saved.node;
 const doc=root.ownerDocument,parsed=new doc.defaultView.DOMParser().parseFromString(sceneMarkup(levels,ready,leaders),"image/svg+xml");
 const node=doc.importNode(parsed.documentElement,true);
 drawn.set(root,{key,node});
 return node;
}
