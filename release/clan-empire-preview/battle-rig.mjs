// One painting becomes a living figure: a fine grid is stretched over it and the
// legs, head, tail and chest of the grid move. The bending is drawn by WebGL into
// a hidden canvas; without WebGL the same figure is drawn stiff.
const NX=18,NY=22,PAD=.4;
const mix=(a,b,k)=>a+(b-a)*k;
const step=(a,b,x)=>{const k=Math.min(1,Math.max(0,(x-a)/(b-a)));return k*k*(3-2*k);};
// Where a point of the painting goes in this pose. All units are heights of the
// painting: x runs from 0 to its width/height, y from 0 (ears) to 1 (ground).
export function bend(rig,pose,x,y){
 const ratio=rig.w/rig.h,hip=rig.legs[0]?.[1]??.6;
 let px=x,py=y;
 if(pose.legs&&rig.legs.length){
  let best=null,near=9;
  for(let i=0;i<rig.legs.length;i++){const d=Math.abs(x-rig.legs[i][0]*ratio);if(d<near){near=d;best=i;}}
  const [lx,ly]=rig.legs[best],wide=rig.wide??1,w=step(ly-.02,ly+.16,y)*(1-step(.09*wide,.17*wide,near)),a=(pose.legs[best]??0)*w;
  if(a){const dx=x-lx*ratio,dy=y-ly;px=lx*ratio+dx*Math.cos(a)-dy*Math.sin(a);py=ly+dx*Math.sin(a)+dy*Math.cos(a);}
 }
 if(rig.tail&&pose.tail){
  const [tx,ty,tr]=rig.tail,dx=x-tx*ratio,dy=y-ty,w=1-step(tr*ratio*.5,tr*ratio*1.5,Math.hypot(dx,dy));
  px+=-dy*.2*pose.tail*w+pose.tail*w*.05;py+=dx*.6*pose.tail*w;
 }
 if(pose.head||pose.headX){
  const [hx,hy,hr]=rig.head,[nx,ny]=rig.neck,w=1-step(hr*ratio*.8,hr*ratio*1.7,Math.hypot(x-hx*ratio,y-hy)),a=(pose.head??0)*w,dx=px-nx*ratio,dy=py-ny;
  px+=dx*Math.cos(a)-dy*Math.sin(a)-dx+(pose.headX??0)*w;py+=dx*Math.sin(a)+dy*Math.cos(a)-dy;
 }
 const up=1-step(hip-.08,1,y);
 if(pose.lean){const cx=ratio/2,a=pose.lean*up,dx=px-cx,dy=py-1;px=cx+dx*Math.cos(a)-dy*Math.sin(a);py=1+dx*Math.sin(a)+dy*Math.cos(a);}
 if(pose.crouch)py+=pose.crouch*up;
 if(pose.breath){py-=pose.breath*step(1,.25,y)*.5;px+=(x-ratio/2)*pose.breath*.35*step(hip+.1,hip-.2,y);}
 return [px,py];
}
const vertex="attribute vec2 p;attribute vec2 u;varying vec2 v;void main(){v=u;gl_Position=vec4(p,0.,1.);}";
const fragment="precision mediump float;varying vec2 v;uniform sampler2D t;uniform vec4 f;uniform float a;void main(){vec4 c=texture2D(t,v);c.rgb=mix(c.rgb,f.rgb*c.a,f.a);gl_FragColor=c*a;}";
export function createRigs(doc){
 const canvas=doc.createElement("canvas");let gl=null,program,place={};
 const index=[];for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const a=j*(NX+1)+i,b=a+NX+1;index.push(a,a+1,b,a+1,b+1,b);}
 const data=new Float32Array((NX+1)*(NY+1)*4);
 function setup(){
  gl=canvas.getContext("webgl",{alpha:true,premultipliedAlpha:true,antialias:true,depth:false});
  if(!gl)return;
  const make=(type,text)=>{const s=gl.createShader(type);gl.shaderSource(s,text);gl.compileShader(s);return s;};
  program=gl.createProgram();gl.attachShader(program,make(gl.VERTEX_SHADER,vertex));gl.attachShader(program,make(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl=null;return;}
  gl.useProgram(program);for(const n of ["t","f","a"])place[n]=gl.getUniformLocation(program,n);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(index),gl.STATIC_DRAW);
  const p=gl.getAttribLocation(program,"p"),u=gl.getAttribLocation(program,"u");
  gl.enableVertexAttribArray(p);gl.enableVertexAttribArray(u);gl.vertexAttribPointer(p,2,gl.FLOAT,false,16,0);gl.vertexAttribPointer(u,2,gl.FLOAT,false,16,8);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
 }
 let age=0;
 canvas.addEventListener?.("webglcontextlost",e=>{e.preventDefault();gl=null;});
 canvas.addEventListener?.("webglcontextrestored",()=>{age++;setup();});
 setup();
 // source: an image or a canvas; rig: {w,h,head,neck,legs,tail}, or null for a stiff piece.
 function create(source,rig){return {source,rig,w:rig?.w??source.width,h:rig?.h??source.height,texture:null,age:-1};}
 function upload(f){
  f.texture=gl.createTexture();f.age=age;gl.bindTexture(gl.TEXTURE_2D,f.texture);
  for(const [k,v] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,f.source);
 }
 // Draws the figure standing on (0,0) of ctx, "size" units high; px: device pixels per unit.
 function draw(ctx,f,pose,size,px,{alpha=1,flash=null}={}){
  const ratio=f.w/f.h,w=size*ratio;
  if(!gl){ctx.globalAlpha*=alpha;ctx.drawImage(f.source,-w/2,-size,w,size);ctx.globalAlpha/=alpha||1;return;}
  if(!f.texture||f.age!==age)upload(f);
  const W=Math.ceil(size*(ratio+2*PAD)*px),H=Math.ceil(size*(1+PAD+.06)*px);
  if(canvas.width<W||canvas.height<H){canvas.width=Math.max(canvas.width,W);canvas.height=Math.max(canvas.height,H);}
  gl.viewport(0,canvas.height-H,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  let n=0;
  for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++){
   const u=i/NX,v=j/NY,[x,y]=f.rig?bend(f.rig,pose,u*ratio,v):[u*ratio,v];
   data[n++]=(x+PAD)/(ratio+2*PAD)*2-1;data[n++]=1-(y+PAD)/(1+PAD+.06)*2;data[n++]=u;data[n++]=v;
  }
  gl.bindTexture(gl.TEXTURE_2D,f.texture);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);
  gl.uniform4f(place.f,...(flash??[0,0,0,0]));gl.uniform1f(place.a,alpha);
  gl.drawElements(gl.TRIANGLES,index.length,gl.UNSIGNED_SHORT,0);
  ctx.drawImage(canvas,0,0,W,H,-w/2-size*PAD,-size*(1+PAD),W/px,H/px);
 }
 return Object.freeze({create,draw,drop(f){if(f?.texture&&gl)gl.deleteTexture(f.texture);if(f)f.texture=null;},get living(){return !!gl;}});
}
export {mix,step};
