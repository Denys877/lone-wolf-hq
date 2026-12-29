// The palace in the middle of the map: palace.glb itself, drawn on the phone.
// The camera of the map never turns, so the model is drawn once for a zoom, with
// real shadows, and the finished picture is kept. Nothing is left on the graphics
// chip in between, and a phone without WebGL 2 keeps palace.webp, the same model.
import {PALACE} from "./map-world.mjs";
const TILT=35*Math.PI/180,SUN=[-.62,.55,.56],SKY=16;
export const LEVELS=Object.freeze([.8,1.6,3.2]);
// The header of the file and its bounding box over all parts.
export function readModel(buffer){
 const v=new DataView(buffer);if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2)throw Error("bad_model");
 const n=v.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,n))),node=j.nodes[0],s=node.scale[0],bin=28+n;
 const parts=j.meshes[node.mesh].primitives.map(p=>{
  const a=j.accessors[p.attributes.POSITION],i=j.accessors[p.indices],m=j.materials[p.material].pbrMetallicRoughness,view=k=>{const w=j.bufferViews[k];return new Uint8Array(buffer,bin+w.byteOffset,w.byteLength);};
  return {min:a.min,max:a.max,data:view(a.bufferView),index:view(i.bufferView),count:i.count,wide:i.componentType===5125,kind:p.material,color:m.baseColorFactor.slice(0,3),metal:m.metallicFactor,rough:m.roughnessFactor};
 });
 const edge=(key,f)=>[0,1,2].map(k=>node.translation[k]+s*Math.max(-1,f(...parts.map(p=>p[key][k]))/32767));
 // The highest point carries the flag.
 const gold=parts.reduce((a,b)=>a.max[1]>b.max[1]?a:b),q=new DataView(gold.data.buffer,gold.data.byteOffset,gold.data.byteLength);let tip=[0,-1,0];
 for(let i=0;i<q.byteLength;i+=12)if(q.getInt16(i+2,true)/32767>tip[1])tip=[0,2,4].map(k=>q.getInt16(i+k,true)/32767);
 return {parts,scale:s,shift:node.translation,tip:tip.map((v,k)=>node.translation[k]+v*s),box:{min:edge("min",Math.min),max:edge("max",Math.max)}};
}
// One scale for all three sides: the box fills the cells and is never stretched.
// front, top: how far the picture reaches below and above the middle of the ground.
export function fitModel({box,tip},wide,deep){
 const [w,h,d]=[0,1,2].map(k=>box.max[k]-box.min[k]),k=Math.min(wide/w,deep/d);
 return {k,width:w*k,depth:d*k,front:d*k/2*Math.sin(TILT),top:d*k/2*Math.sin(TILT)+h*k*Math.cos(TILT),
  tip:{x:(tip[0]-(box.min[0]+box.max[0])/2)*k,y:((tip[2]-(box.min[2]+box.max[2])/2)*Math.sin(TILT)-tip[1]*Math.cos(TILT))*k}};
}
const vert=`#version 300 es
in vec3 p;in vec3 n;uniform vec3 mid,size,r,u,f,c;uniform vec4 box;out vec3 P,N;
void main(){P=mid+p*size;N=n;vec3 q=P-c;gl_Position=vec4(dot(r,q)*box.x,dot(u,q)*box.y+box.w,-dot(f,q)*box.z,1);}`;
const frag=`#version 300 es
precision highp float;precision highp sampler2DShadow;precision highp sampler2DArrayShadow;
in vec3 P,N;out vec4 o;uniform vec3 col,sun,eye,c,sr,su;uniform vec2 mat,rad;uniform bool ground;uniform int kind;
uniform sampler2DShadow map;uniform sampler2DArrayShadow sky;uniform vec3 dr[${SKY}],du[${SKY}],df[${SKY}];
vec3 env(vec3 d){float t=d.y*.5+.5;return mix(vec3(.10,.085,.07),mix(vec3(.62,.52,.42),vec3(.30,.38,.52),smoothstep(.5,1.,t)),smoothstep(.38,.56,t));}
float hash(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return noise(p)*.5+noise(p*2.1)*.27+noise(p*4.3)*.15+noise(p*8.7)*.08;}
// Courses of blocks: how deep the joint is, and a number of its own for every block.
vec2 blocks(vec2 q,vec2 s){q/=s;float y=floor(q.y);q.x+=mod(y,2.)*.5+hash(vec3(y,3,7))*.2;vec2 f=fract(q),e=min(f,1.-f)*s;return vec2(smoothstep(.0,.13,min(e.x,e.y)),hash(vec3(floor(q.x),y,5)));}
void main(){
 vec3 n=normalize(N);if(ground)n=vec3(0,1,0);else if(dot(n,eye)<0.)n=-n;
 vec3 q=P-c+n*.12;float s=0.;vec3 a=vec3(dot(sr,q)/rad.x,dot(su,q)/rad.x,-dot(sun,q)/rad.x)*.5+.5;
 for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)s+=texture(map,vec3(a.xy+vec2(x,y)/3000.,a.z-.0012));s/=9.;
 float open=0.,all=0.;q=P-c+n*.4;
 for(int i=0;i<${SKY};i++){float w=max(0.,dot(n,df[i]));vec3 b=vec3(dot(dr[i],q),dot(du[i],q),-dot(df[i],q))/rad.x*.5+.5;open+=w*texture(sky,vec4(b.xy,float(i),b.z-.004));all+=w;}
 open/=max(all,.001);
 if(ground){vec2 e=abs(P.xz-c.xz)/rad.y;float d=max((1.-s)*.6,(1.-open)*.8)*(1.-smoothstep(.98,1.16,max(e.x,e.y*1.35)));o=vec4(vec3(.012,.02,.03)*d,d);return;}

 vec3 col=col,glow=vec3(0);vec2 mat=mat;float soft=fbm(P*.55),fine=fbm(P*2.6),up=max(n.y,0.);
 vec2 wall=abs(n.y)>.7?P.xz:abs(n.x)>abs(n.z)?P.zy:P.xy;
 if(kind<2){ // stone and marble: grey blocks, worn, damp and mossy near the ground
  vec2 b=blocks(wall,abs(n.y)>.7?vec2(2.2,1.6):vec2(2.1,1.05));
  col=(kind==0?vec3(.150,.132,.150):vec3(.270,.250,.268))*(.72+.5*b.y*(kind==0?1.:.45)+.55*(fine-.5))*mix(kind==0?.42:.7,1.,b.x);
  col*=.62+.62*soft;col=mix(col,vec3(.045,.060,.028),smoothstep(.5,.8,soft+(3.-P.y)*.09)*(.35+.65*up)*.8);mat=vec2(0,.82);
 }else if(kind==2){col=vec3(.50,.27,.055)*(.55+.8*fine);mat=vec2(.85,.38);}
 else if(kind==3){float run=fbm(vec3(P.x*1.6,P.y*.18,P.z*1.6));col=mix(vec3(.016,.075,.088),vec3(.05,.15,.14),smoothstep(.35,.7,run))*(.6+.8*fine);mat=vec2(.25,.55);}
 else if(kind==4){bool door=abs(P.x)<4.&&P.y<14.;float on=door?.8:hash(floor(vec3(P.x*.25+40.,P.y*.17,P.z*.08+40.)));col=vec3(.01);glow=vec3(1.,.30,.045)*(on>.34?.62*(.5+.7*on):.035)*(.55+.9*fine);mat=vec2(0,.4);}
 else if(kind==5){vec2 b=blocks(P.xz,vec2(1.05,.8));col=vec3(.050,.050,.092)*(.6+.8*b.y)*mix(.4,1.,b.x)*(.6+.8*soft);mat=vec2(.05,.6);}
 else if(kind==7){col=vec3(.008,.040,.060)*(.6+1.*soft);glow=vec3(.012,.055,.075)*smoothstep(.52,.66,fbm(vec3(P.x*1.3,0,P.z*3.2)));mat=vec2(.35,.16);n=normalize(n+vec3(noise(P*2.3)-.5,0,noise(P*2.3+9.)-.5)*.25*up);}
 else if(kind==8){if(P.y<.12)discard;col=mix(vec3(.010,.040,.030),vec3(.045,.095,.040),fbm(P*3.4))*(.5+1.1*fine);n=normalize(n+(vec3(noise(P*5.),noise(P*5.+7.),noise(P*5.+13.))-.5)*1.3);mat=vec2(0,.9);}
 else if(kind==9){vec2 b=blocks(P.xz,vec2(1.7,1.25));if(min(min(69.-abs(P.x),P.z-37.),68.-P.z)<fbm(P*.7)*3.-.6)discard;col=vec3(.135,.112,.108)*(.55+.8*b.y)*mix(.28,1.,b.x)*(.6+.8*soft);col=mix(col,vec3(.05,.075,.03),smoothstep(.5,.68,soft)*.7);mat=vec2(0,.85);}
 float l=max(0.,dot(n,sun))*s,m=mat.x,g=mat.y*mat.y;vec3 h=normalize(sun+eye),F=mix(vec3(.04),col,m);
 float nh=max(0.,dot(n,h)),k=g*g/(3.14*pow(nh*nh*(g*g-1.)+1.,2.));
 vec3 lit=col*(1.-m*.75)*(vec3(1.,.76,.55)*2.7*l+mix(vec3(.20,.14,.16),vec3(.36,.40,.66),n.y*.5+.5)*1.5*open*open)
  +F*(vec3(1.,.78,.5)*min(k,12.)*.5*l+env(reflect(-eye,n))*(1.-mat.y*.55)*open*(.2+m*.9));
 lit=lit*.62+glow;lit=(lit*(2.51*lit+.03))/(lit*(2.43*lit+.59)+.14);o=vec4(pow(lit,vec3(1./2.2)),1);
}`;
const unit=v=>{const l=Math.hypot(...v);return v.map(x=>x/l);},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const frame=f=>{const r=unit(cross([0,1,.001],f));return {f,r,u:cross(f,r)};};
// Returns a canvas with the palace, px pixels for one unit of the map, or null.
export function drawModel(doc,model,fit,px){
 const {box,scale,shift,parts}=model,edge=fit.width*.09,W=Math.ceil((fit.width+2*edge)*px),H=Math.ceil((fit.front+fit.top+1.4*edge)*px),canvas=doc.createElement("canvas"),n=Math.max(1,Math.ceil(W*H/1.3e6)),strip=Math.ceil(W/n);canvas.width=strip;canvas.height=H;
 const gl=canvas.getContext("webgl2",{antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:true});if(!gl)return {error:Error("no_webgl2")};
 const close=()=>gl.getExtension("WEBGL_lose_context")?.loseContext();
 try{
  const prog=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);gl.attachShader(prog,x);}
  gl.bindAttribLocation(prog,0,"p");gl.bindAttribLocation(prog,1,"n");gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog)||"no_program");
  gl.useProgram(prog);const at=n=>gl.getUniformLocation(prog,n),v3=(n,v)=>gl.uniform3fv(at(n),v.flat()),c=[0,1,2].map(k=>k===1?0:(box.min[k]+box.max[k])/2),R=Math.hypot(...[0,1,2].map(k=>(box.max[k]-box.min[k])/(k===1?1:2)))*1.02;
  const vao=(data,index)=>{const a=gl.createVertexArray();gl.bindVertexArray(a);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.SHORT,true,12,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.BYTE,true,12,8);if(index){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,index,gl.STATIC_DRAW);}return a;};
  const list=parts.map(p=>({...p,vao:vao(p.data,p.index)})),plane=vao(new Int16Array([-1,-1,1,-1,-1,1,1,1].flatMap((n,i)=>i%2?[]:[n*32767,0,[-1,-1,1,1][i/2]*32767,0,0,0])));
  const all=paint=>{v3("mid",shift);v3("size",[scale,scale,scale]);for(const p of list){if(paint(p)===false)continue;gl.bindVertexArray(p.vao);gl.drawElements(gl.TRIANGLES,p.count,p.wide?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,0);}};
  const look=(b,x,y,z,w=0)=>{v3("r",b.r);v3("u",b.u);v3("f",b.f);v3("c",c);gl.uniform4f(at("box"),x,y,z,w);};
  // The sun, and sixteen dim lights around the sky for the soft shade in every corner.
  const sun=frame(unit(SUN)),sky=Array.from({length:SKY},(_,i)=>{const y=.12+.86*(i+.5)/SKY,a=i*2.39996,q=Math.sqrt(1-y*y);return frame([q*Math.cos(a),y,q*Math.sin(a)]);});
  gl.enable(gl.DEPTH_TEST);const fbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
  const S=Math.min(2048,gl.getParameter(gl.MAX_TEXTURE_SIZE)),depth=(unitNo,kind,size,layers)=>{
   gl.activeTexture(gl.TEXTURE0+unitNo);gl.bindTexture(kind,gl.createTexture());if(layers)gl.texStorage3D(kind,1,gl.DEPTH_COMPONENT16,size,size,layers);else gl.texStorage2D(kind,1,gl.DEPTH_COMPONENT24,size,size);
   for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE]])gl.texParameteri(kind,k,v);
  };
  // While a map of shade is drawn, the picture shader must not read it.
  const blank=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,"#version 300 es\nvoid main(){}"]]){const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);gl.attachShader(blank,x);}
  gl.bindAttribLocation(blank,0,"p");gl.bindAttribLocation(blank,1,"n");gl.linkProgram(blank);
  const shade=(b,size,attach)=>{attach();gl.viewport(0,0,size,size);gl.clear(gl.DEPTH_BUFFER_BIT);const set=(n,v)=>gl.uniform3fv(gl.getUniformLocation(blank,n),v);set("mid",shift);set("size",[scale,scale,scale]);set("r",b.r);set("u",b.u);set("f",b.f);set("c",c);gl.uniform4f(gl.getUniformLocation(blank,"box"),1/R,1/R,1/R,0);for(const p of list){gl.bindVertexArray(p.vao);gl.drawElements(gl.TRIANGLES,p.count,p.wide?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,0);}};
  gl.useProgram(blank);depth(0,gl.TEXTURE_2D,S);const near=gl.getParameter(gl.TEXTURE_BINDING_2D);shade(sun,S,()=>gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,near,0));
  depth(1,gl.TEXTURE_2D_ARRAY,512,SKY);const far=gl.getParameter(gl.TEXTURE_BINDING_2D_ARRAY);sky.forEach((b,i)=>shade(b,512,()=>gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,far,0,i)));
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.useProgram(prog);gl.clearColor(0,0,0,0);
  const eye=frame([0,Math.sin(TILT),Math.cos(TILT)]),w=fit.width+2*edge,h=fit.front+fit.top+1.4*edge;look(eye,2*fit.k/w,2*fit.k/h,1/(2*R),2*(fit.front+.7*edge)/h-1);
  gl.uniform1i(at("map"),0);gl.uniform1i(at("sky"),1);gl.uniform2f(at("rad"),R,(box.max[0]-box.min[0])/2);v3("sun",sun.f);v3("sr",sun.r);v3("su",sun.u);v3("eye",eye.f);
  for(const [n,k] of [["dr","r"],["du","u"],["df","f"]])v3(n,sky.map(b=>b[k]));
  // A big picture is made in strips, so a phone never needs much memory at once.
  const o=doc.createElement("canvas");o.width=W;o.height=H;const pen=o.getContext("2d");
  for(let i=0;i<n;i++){
   gl.viewport(-i*strip,0,W,H);gl.disable(gl.BLEND);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1i(at("ground"),0);
   all(p=>{if(p.kind===6)return false;v3("col",p.color);gl.uniform1i(at("kind"),p.kind);gl.uniform2f(at("mat"),p.metal,p.rough);});
   gl.uniform1i(at("ground"),1);v3("mid",c);v3("size",[R*2,0,R*2]);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.bindVertexArray(plane);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
   if(gl.getError()||gl.isContextLost())throw Error("no_picture");
   pen.drawImage(canvas,i*strip,0);
  }
  close();
  return {o,x:-w/2,y:-fit.top-.7*edge,w,h};
 }catch(e){close();return {error:e};}
}

// The banner on the great dome: x, y is the foot of the pole, h its height. The
// cloth takes the colour of the clan that holds the palace, plain linen for nobody.
export function drawFlag(c,x,y,h,color,crest,stamp){
 const w=h*.98,t=h*.52,top=y-h*.96,wave=u=>Math.sin(u*7.2-stamp/310)*h*.045*Math.min(1,u*2.2)+u*u*h*.05;
 c.save();c.lineCap="round";c.strokeStyle="#1a1210";c.lineWidth=h*.05;c.beginPath();c.moveTo(x,y);c.lineTo(x,top-h*.03);c.stroke();c.strokeStyle="#c9974a";c.lineWidth=h*.022;c.stroke();
 const edge=(dy,back)=>{for(let i=0;i<=20;i++){const u=(back?20-i:i)/20;c.lineTo(x+u*w,top+wave(u)+dy);}};
 c.beginPath();edge(0);c.lineTo(x+w*.84,top+t/2+wave(.84));edge(t,true);c.closePath();c.fillStyle=color;c.fill();c.save();c.clip();
 // Folds run through the cloth: lit where it turns to the light, dark behind.
 const f=c.createLinearGradient(x,0,x+w,0);for(let i=0;i<=24;i++){const u=i/24,k=Math.cos(u*7.2-stamp/310)*Math.min(1,u*2.2+.25);f.addColorStop(u,k>0?`rgba(8,4,14,${(.55*k).toFixed(3)})`:`rgba(255,226,170,${(-.16*k).toFixed(3)})`);}
 c.fillStyle=f;c.fillRect(x,top-h*.2,w,t+h*.4);
 const g=c.createLinearGradient(0,top,0,top+t);g.addColorStop(0,"#ffffff12");g.addColorStop(1,"#0a061066");c.fillStyle=g;c.fillRect(x,top-h*.2,w,t+h*.4);
 c.restore();c.strokeStyle="#d9b061";c.lineWidth=h*.018;c.stroke();if(crest)crest(x+w*.42,top+t*.14+wave(.42),t*.7);
 c.fillStyle="#e2b04a";c.beginPath();c.arc(x,top-h*.05,h*.04,0,7);c.fill();c.restore();
}
// The pieces of the fence in fence.webp, 2.5 pixels for one unit of the map:
// left, top, width, height, half of the width and how far it reaches above the ground.
const PIECES={pier:[0,0,460,495,92,150],gate:[462,0,480,450,96,150],side:[944,0,170,490,34,122],rail:[0,499,420,245,84,72],post:[422,499,310,330,62,98]};
export function drawFence(c,sheet,{k,x,y,w}){
 const [sx,sy,sw,sh,half,up]=PIECES[k],s=w?w/136:1;c.drawImage(sheet,sx,sy,sw,sh,x-half*s,y-up,2*half*s,sh/2.5);
}
// Loaded once, the first time the middle of the map comes near the screen.
export function createPalace({doc,load,wake}){
 const win=doc.defaultView,made=[],still={x:-453.12,y:-381.33,w:906.24,h:566.2},tip={x:0,y:-266.5};let model=null,fit=null,asked=0,broken=false;
 const flat=load("palace");
 const fetchModel=()=>{
  if(model||broken||asked&&Date.now()-asked<8000)return;asked=Date.now();
  void win.fetch(new URL("./assets/map/palace.glb",import.meta.url).href).then(r=>{if(!r.ok)throw Error("no_model");return r.arrayBuffer();}).then(b=>{model=readModel(b);fit=fitModel(model,PALACE.wide*128,PALACE.deep*128);wake();}).catch(()=>{win.setTimeout(wake,8100);});
 };
 return {
  // px: screen pixels for one unit of the map; busy: a finger is moving the land.
  draw(c,p,px,busy){
   fetchModel();const want=Math.max(0,LEVELS.findIndex(l=>l>=px*.98)),k=px>LEVELS.at(-1)?LEVELS.length-1:want;
   if(model&&!broken&&!made[k]&&!busy){const r=drawModel(doc,model,fit,LEVELS[k]);if(r.error){broken=true;}else made[k]=r;}
   const q=made[k]??made.findLast?.(Boolean)??made.find(Boolean);
   if(q)c.drawImage(q.o,p.x+q.x,p.y+q.y,q.w,q.h);else if(flat.naturalWidth)c.drawImage(flat,p.x+still.x,p.y+still.y,still.w,still.h);else return false;
   return true;
  },
  flag(c,p,color,crest,stamp){const t=fit?.tip??tip;drawFlag(c,p.x+t.x,p.y+t.y+4,112,color,crest,stamp);}
 };
}
