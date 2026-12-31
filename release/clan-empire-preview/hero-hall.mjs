import {glowOf} from "./forge-world.mjs";
import {HIDEABLE,hiddenGear,hideGear,wolfLayers,portraitWolf} from "./wolf-gear.mjs";
// The hall of the leader: the hero screen with the wolf alive on its pedestal. The
// pictures stay the ones of the portrait; the graphics chip bends each of them a little,
// so the chest breathes, the head turns, the cloak and the sword arm move on their own.
// Without that chip, or for those who asked for calm, the same wolf simply stands there.
const words={
 ru:["Вожак","Экипировка","Характеристики","Общая сила","Сила экипировки","Примерка","Надеть","Закончить"],
 uk:["Ватажок","Спорядження","Характеристики","Загальна сила","Сила спорядження","Примірка","Одягнути","Закінчити"],
 en:["Leader","Equipment","Stats","Total power","Equipment power","Trying on","Equip","Finish"],
 ar:["القائد","العتاد","الصفات","القوة الكلية","قوة العتاد","تجربة","ارتداء","إنهاء"],
 zh:["首领","装备","属性","总战力","装备战力","试穿","装备","结束"],
 fr:["Chef","Équipement","Attributs","Puissance totale","Puissance d’équipement","Essai","Équiper","Terminer"]
};
// Whether the helmet and the shield are seen on the wolf, here and in the camp.
const eyes={ru:["Показывать шлем","Показывать щит"],uk:["Показувати шолом","Показувати щит"],en:["Show the helmet","Show the shield"],ar:["إظهار الخوذة","إظهار الدرع"],zh:["显示头盔","显示盾牌"],fr:["Montrer le casque","Montrer le bouclier"]};
export const eyeWords=language=>eyes[language]??eyes.ru;
export const TABS=Object.freeze(["leader","gear","stats"]);
export const hallWords=language=>words[language]??words.ru;
const sum=o=>["strength","defense","endurance"].reduce((n,k)=>n+(Number.isSafeInteger(o?.[k])?o[k]:0),0);
// A mythic thing always shines; the others only when upgraded far.
const lightOf=i=>Math.max(glowOf(i?.upgrade),i?.rarity==="mythic"?1:0);
export const hallPower=inventory=>({all:sum(inventory?.stats),gear:sum(inventory?.bonuses)});
// Where the eyes are, in the pixels of the portrait.
export const eyesOf=form=>form==="silver"?[256,75,287,79]:form==="shadow"?[260,84,290,90]:[255,74,286,79];
// The hall is 1024 x 1536, the portrait 512 x 768; the wolf stands in the middle of the pedestal.
export const HALL=Object.freeze({w:1024,h:1536,top:120,tall:1290,wolf:Object.freeze({k:1.392,x:176,y:284})});
// Which part of the hall a stage of this size shows: the pedestal always stays in sight.
export function frameOf(width,height){
 const k=Math.max(width/HALL.w,height/HALL.tall),h=height/k;
 return {k,x:(HALL.w-width/k)/2,y:Math.max(0,Math.min(HALL.h-h,HALL.top+HALL.tall-h))};
}
// A blink every few seconds: how far the lids are closed at this moment.
export function lids(t){const turn=t%11.3,near=[2.1,6.4,6.75,9.8].map(at=>Math.abs(turn-at));return Math.max(0,1-Math.min(...near)/.1);}
const vertex="attribute vec2 a;varying vec2 p;uniform vec4 box;uniform vec4 view;uniform float up;void main(){p=a*box.zw-vec2(0.,up);vec2 w=box.xy+a*view.xy;gl_Position=vec4(w.x*2.-1.,1.-w.y*2.,0.,1.);}";
const hall=`precision highp float;varying vec2 p;uniform sampler2D s;uniform float t;uniform vec2 from;
float r(vec2 v){return fract(sin(dot(v,vec2(12.9898,78.233)))*43758.5453);}
float n(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(r(i),r(i+vec2(1,0)),f.x),mix(r(i+vec2(0,1)),r(i+1.),f.x),f.y);}
void main(){vec2 q=from+p,o=vec2(0);float l=0.;
 for(int i=0;i<6;i++){vec2 c=i==0?vec2(46,712):i==1?vec2(145,754):i==2?vec2(879,754):i==3?vec2(979,714):i==4?vec2(288,900):vec2(738,900);
  float I=float(i);vec2 d=q-c;float up=clamp((40.-d.y)/90.,0.,1.),w=smoothstep(1.,.35,length(d/vec2(34.,66.)));
  o.x+=w*up*(7.*sin(d.y*.07+t*9.+I*2.)+4.*sin(d.y*.15+t*15.+I));o.y+=w*up*5.*sin(t*7.+I*3.);
  l+=exp(-dot(d,d)/42000.)*(n(vec2(t*5.,I*9.))-.45)*.55;}
 vec3 c=texture2D(s,(q+o)/vec2(1024.,1536.)).rgb*(1.+l);
 float m=n(q*.006+vec2(t*.09,t*-.04))*n(q*.013+vec2(t*-.07,3.));
 c+=vec3(.30,.27,.36)*m*.34*smoothstep(560.,1180.,q.y);
 c*=1.-.62*smoothstep(1.,.1,length((q-vec2(512.,1322.))/vec2(300.,44.)));
 gl_FragColor=vec4(c,1.);}`;
// kind: 0 body or armour, 1 weapon, 2 gloves, 3 shield, 4 what only follows the body.
const wolf=`precision highp float;varying vec2 p;uniform sampler2D s;uniform float t,kind,shine,lid,cloak,up;uniform vec4 eyes,aura;
vec2 turn(vec2 v,vec2 c,float a){v-=c;return vec2(-v.y,v.x)*a;}
void main(){vec2 d=vec2(0);
 float b=sin(t*1.45),st=sin(t*.31),ready=smoothstep(.55,1.,sin(t*.43+1.)),h=clamp((702.-p.y)/702.,0.,1.);
 vec2 e=(p-vec2(270.,215.))/vec2(110.,100.);float w=exp(-dot(e,e));
 d+=vec2((p.x-268.)*.016*w,-2.1*w)*b;d.y+=(-1.3*b+3.2*ready)*smoothstep(360.,150.,p.y);
 d.x+=(5.*st+3.*ready)*pow(h,1.4);
 float head=smoothstep(146.,96.,p.y)*smoothstep(110.,165.,p.x);d+=head*turn(p,vec2(262.,132.),.030*sin(t*.52)+.018*sin(t*.87+1.));
 float ear=pow(max(0.,sin(t*.71)),40.)*sin(t*22.),far=pow(max(0.,sin(t*.53+2.)),40.)*sin(t*20.);
 vec2 l=(p-vec2(232.,16.))/20.,q2=(p-vec2(297.,18.))/18.;if(kind<.5)d.x+=3.4*ear*exp(-dot(l,l))+3.*far*exp(-dot(q2,q2));
 float arm=kind<.5?smoothstep(222.,176.,p.x)*smoothstep(346.,300.,p.y)*smoothstep(120.,170.,p.y):kind<1.5?1.:kind<2.5?smoothstep(246.,214.,p.x):0.;
 d+=arm*turn(p,vec2(178.,170.),.014*sin(t*.72)-.040*ready);
 if(kind>2.5&&kind<3.5||kind>1.5&&kind<2.5&&p.x>300.)d+=turn(p,vec2(330.,170.),.010*sin(t*.63+.8)+.022*ready);
 if(kind<.5){float c=cloak*smoothstep(346.,430.,p.x)*smoothstep(300.,640.,p.y)*smoothstep(712.,672.,p.y);
  d+=c*vec2(8.*sin(p.y*.017-t*1.35+p.x*.012)+4.*sin(p.y*.03-t*2.1),3.*sin(p.x*.05-t*1.6));
  vec2 g=(p-vec2(250.,575.))/vec2(26.,62.);d.x+=4.5*sin(t*1.15)*exp(-dot(g,g));}
 vec2 q=p-d,o1=vec2(0.,up),size=vec2(512.,768.+up);vec4 c=texture2D(s,(q+o1)/size);
 if(q.x<0.||q.y<-up||q.x>512.||q.y>768.)c=vec4(0);
 if(lid>0.)for(int i=0;i<2;i++){vec2 v=(q-(i==0?eyes.xy:eyes.zw))/vec2(i==0?8.5:7.,5.5);float a=length(v),k=v.y+1.-2.2*lid;
  if(a<1.2&&k<.3){vec4 f=texture2D(s,(q+o1-vec2(0.,9.))/size);c=mix(c,vec4(f.rgb*(k>0.?.35:.85),f.a),smoothstep(1.2,.8,a)*smoothstep(.3,.1,k));}}
 float hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b)),y=dot(c.rgb,vec3(.3,.6,.1));
 float run=fract(t/7.5)*1500.-250.,band=exp(-pow((q.x*.8+q.y-run)/22.,2.));
 if(kind>.5||cloak>.5)c.rgb+=c.rgb*band*.75*smoothstep(.22,.6,y)*step(128.,q.y+kind*200.);
 c.rgb+=c.rgb*shine*smoothstep(.3,.65,hi-lo)*smoothstep(.45,.85,hi)*(.45+.35*sin(t*1.9));
 c.rgb*=1.02+.04*sin(t*6.3)*sin(t*4.1);
 // The light around a thing upgraded far: its own outline, in the colour of its rarity.
 if(aura.a>0.){float o=0.;for(int i=0;i<8;i++){float g=float(i)*.785;vec2 v=vec2(cos(g),sin(g));o+=texture2D(s,(q+o1+v*5.)/size).a+.6*texture2D(s,(q+o1+v*11.)/size).a;}
  c.rgb+=aura.rgb*(1.-c.a)*min(1.,o/8.)*aura.a*(.8+.2*sin(t*2.3+q.y*.02));}
 gl_FragColor=min(c,vec4(max(c.a,0.)+aura.a*4.));}`;
const kinds={armor:0,weapon:1,gloves:2,shield:3},shines={epic:.55,legendary:1,north:.55,shade:.8,fenrir:1,lord:1,emperor:1.25},auras={common:[.63,.63,.63],uncommon:[.27,.71,.29],rare:[.2,.53,.91],epic:[.6,.28,.85],legendary:[.91,.67,.2],moon:[.35,.8,.45],north:[.55,.82,1],shade:[.6,.28,.85],fenrir:[.95,.16,.12],lord:[.91,.67,.2],emperor:[1,.72,.2]};
function painter(canvas,win){
 const gl=canvas.getContext("webgl",{alpha:false,antialias:false,powerPreference:"low-power"});if(!gl)return null;
 const program=code=>{
  const g=gl.createProgram();
  for(const [type,text] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,code]]){const s=gl.createShader(type);gl.shaderSource(s,text);gl.compileShader(s);gl.attachShader(g,s);}
  gl.bindAttribLocation(g,0,"a");gl.linkProgram(g);if(!gl.getProgramParameter(g,gl.LINK_STATUS))return null;
  const at={};return {g,at:name=>at[name]??=gl.getUniformLocation(g,name)};
 };
 const back=program(hall),body=program(wolf);if(!back||!body)return null;
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
 const texture=img=>{
  const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  return x;
 };
 const draw=x=>{gl.bindTexture(gl.TEXTURE_2D,x);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);};
 return {texture,drop:x=>gl.deleteTexture(x),end:()=>gl.getExtension("WEBGL_lose_context")?.loseContext(),
  paint({ground,layers,eyes,t,f,w,h}){
   gl.viewport(0,0,canvas.width,canvas.height);gl.disable(gl.BLEND);
   gl.useProgram(back.g);gl.uniform4f(back.at("box"),0,0,w/f.k,h/f.k);gl.uniform4f(back.at("view"),1,1,0,0);gl.uniform2f(back.at("from"),f.x,f.y);gl.uniform1f(back.at("t"),t);draw(ground);
   const {k,x,y}=HALL.wolf,on=n=>n*f.k/w,down=n=>n*f.k/h;
   gl.enable(gl.BLEND);gl.useProgram(body.g);
   gl.uniform1f(body.at("t"),t);gl.uniform4f(body.at("eyes"),...eyes);
   for(const l of layers){
    // A hood or a tall crown rises above the portrait: its picture has a strip more at the top.
    gl.uniform1f(body.at("up"),l.up);gl.uniform4f(body.at("box"),on(x-f.x),down(y-l.up*k-f.y),512,768+l.up);gl.uniform4f(body.at("view"),on(512*k),down((768+l.up)*k),0,0);
    gl.uniform1f(body.at("kind"),l.kind);gl.uniform1f(body.at("shine"),l.shine);gl.uniform1f(body.at("cloak"),l.cloak);gl.uniform4f(body.at("aura"),...(auras[l.rarity]??auras.common),[0,.35,.6,.9][l.glow]);gl.uniform1f(body.at("lid"),l.face?lids(t):0);draw(l.x);}
  }};
}
// open(): whether the hero screen is the one on show. Everything is let go when it is not.
export function mountHall({doc,layout,panel,onLook=()=>{}}){
 const win=doc.defaultView,stage=doc.createElement("div"),tabs=doc.createElement("div"),power=doc.createElement("div"),strip=doc.createElement("div"),seen=doc.createElement("div");
 stage.className="hall-stage";stage.setAttribute("aria-hidden","true");tabs.className="hall-tabs";power.className="hall-power";strip.className="hall-trial";strip.hidden=true;layout.append(strip);
 layout.prepend(stage);layout.after(tabs,seen);seen.className="hall-seen";panel.querySelector("#level")?.after(power);doc.body.dataset.hall??="leader";
 const buttons=TABS.map(id=>{const b=doc.createElement("button");b.type="button";b.onclick=()=>show(id);tabs.append(b);return b;});
 const boxes=HIDEABLE.map(slot=>{const row=doc.createElement("label"),name=doc.createElement("span"),box=doc.createElement("input");box.type="checkbox";box.dataset.seen=slot;box.checked=!hiddenGear(win).includes(slot);box.onchange=()=>{hideGear(win,slot,!box.checked);onLook();};row.append(name,box);seen.append(row);return name;});
 const calm=win.matchMedia?.("(prefers-reduced-motion:reduce)");
 let look=null,live=null,closed=false,failed=false;
 function show(id){doc.body.dataset.hall=id;buttons.forEach((b,i)=>b.setAttribute("aria-pressed",String(TABS[i]===id)));}
 show(doc.body.dataset.hall);
 const picture=src=>new Promise((done,fail)=>{const i=new win.Image();i.decoding="async";i.onload=()=>done(i);i.onerror=fail;i.src=src;});
 function stop(){if(!live)return;const l=live;live=null;win.cancelAnimationFrame(l.frame);l.sight?.disconnect();l.paint?.end();l.canvas.remove();delete layout.dataset.alive;}
 async function dress(l){
  if(l.key===look.key)return;
  const key=l.key=look.key,{form,layers}=look;
  try{
   const all=await Promise.all([l.ground?null:picture("./assets/scenes/leader-hall.webp"),...layers.map(n=>picture(portraitWolf(form,n.name)))]);
   if(live!==l||l.key!==key)return;
   if(all[0])l.ground=l.paint.texture(all[0]);
   for(const o of l.layers)l.paint.drop(o.x);
   l.layers=layers.map((n,i)=>({x:l.paint.texture(all[i+1]),up:Math.max(0,all[i+1].height-768),kind:kinds[n.slot]??4,shine:(shines[n.name.match(/_([a-z]+)/)?.[1]]??0)+n.glow*.25,rarity:n.name.match(/_([a-z]+)/)?.[1],glow:n.glow,cloak:n.slot==="armor"&&!n.name.startsWith("body")?1:0,face:n.slot==="armor"&&!n.name.endsWith("-h")}));
   l.eyes=eyesOf(form);l.last=0;layout.dataset.alive="";if(!l.frame)step(l,win.performance.now());
  }catch{if(live===l){failed=true;stop();}}
 }
 // Thirty pictures a second; a phone that cannot keep up gets fewer, then a still one.
 function step(l,now){
  if(live!==l)return;
  l.frame=calm?.matches||l.still?0:win.requestAnimationFrame(at=>step(l,at));
  if(!l.seen||doc.hidden||l.last&&now-l.last<l.pace-4)return;
  const gap=l.last?now-l.last:l.pace;l.last=now;l.t+=Math.min(gap,100)/1000;
  l.slow=gap>l.pace*1.7&&gap<1000?l.slow+1:Math.max(0,l.slow-.5);
  if(l.slow>24){l.slow=0;if(l.pace<60)l.pace=66;else l.still=true;}
  const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
  // A stage under an enlarged interface covers more points of the screen than its own size says; 2048 points on a side are enough for any painting here.
  const zoom=stage.getBoundingClientRect().width/w||1,sharp=Math.min((win.devicePixelRatio||1)*zoom,l.pace<60?2:1.25,2048/Math.max(w,h)),W=Math.round(w*sharp),H=Math.round(h*sharp);
  if(l.canvas.width!==W||l.canvas.height!==H){l.canvas.width=W;l.canvas.height=H;}
  l.paint.paint({ground:l.ground,layers:l.layers,eyes:l.eyes,t:l.t,f:frameOf(w,h),w,h});
 }
 function sync(){
  if(closed)return;
  if(doc.body.dataset.view!=="hero"||!look){stop();return;}
  if(failed)return;
  if(!live){
   const canvas=doc.createElement("canvas"),paint=painter(canvas,win);
   if(!paint){failed=true;return;}
   const l=live={canvas,paint,key:"",layers:[],ground:null,eyes:null,frame:0,last:0,t:3,pace:33,slow:0,seen:true,still:false,sight:null};
   canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();if(live===l)stop();});
   if(win.IntersectionObserver){l.sight=new win.IntersectionObserver(list=>{l.seen=list.at(-1).isIntersecting;l.last=0;});l.sight.observe(stage);}
   stage.append(canvas);
  }
  void dress(live);
 }
 // A moving picture takes its new size with the next frame; a still one is drawn once more. The context stays the same.
 const resize=()=>{if(live&&!live.frame&&live.ground){live.last=0;step(live,win.performance.now());}};
 const watch=win.ResizeObserver?new win.ResizeObserver(resize):null;watch?.observe(stage);
 doc.addEventListener("clan-view",sync);if(!watch)win.addEventListener("resize",resize);
 return Object.freeze({
  show,
  render({snapshot,language,trial=null}){
   const w=hallWords(language),c=snapshot?.character,inventory=snapshot?.inventory;
   buttons.forEach((b,i)=>{b.textContent=w[i];});
   boxes.forEach((n,i)=>{n.textContent=eyeWords(language)[i];});
   strip.hidden=!trial;strip.replaceChildren();
   if(trial){
    const name=doc.createElement("span");name.textContent=w[5]+": "+trial.name;strip.append(name);
    for(const [text,run] of [[w[6],trial.wear],[w[7],trial.end]])if(run){const b=doc.createElement("button");b.type="button";b.textContent=text;b.onclick=run;strip.append(b);}
   }
   if(!c||!inventory){look=null;power.replaceChildren();sync();return;}
   const {all,gear}=hallPower(inventory);
   power.replaceChildren(...[[w[3],all],[w[4],gear]].map(([name,n])=>{const box=doc.createElement("div"),a=doc.createElement("span"),b=doc.createElement("b");box.className="stat";a.textContent=name;b.textContent=String(n);box.append(a,b);return box;}));
   const layers=wolfLayers(inventory.items).filter(l=>l.name).map(l=>({...l,glow:lightOf(inventory.items.find(i=>i.equipped&&i.slot===l.slot))}));
   look={form:c.form,layers,key:c.form+":"+layers.map(l=>l.name+l.glow).join()};sync();
  },
  close(){closed=true;stop();watch?.disconnect();doc.removeEventListener("clan-view",sync);win.removeEventListener("resize",resize);stage.remove();strip.remove();tabs.remove();seen.remove();power.remove();delete doc.body.dataset.hall;}
 });
}
