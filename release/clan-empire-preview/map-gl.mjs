import {PIECE} from "./map-land.mjs";
// An experiment: the pieces of the land are drawn by WebGL 2 on a canvas of their own, under the
// usual one. Everything else, touches included, stays with the 2D canvas. The game draws in 2D and
// never asks for this file unless the switch of the device says so. How to compare: docs/clan-empire/live-map-report.md.
export const LAYERS=40; // 576 x 576 x 4 bytes each, about 53 MB, never more.
const vertex=`#version 300 es
in vec4 at;in float layer;uniform vec2 size;out vec3 uv;
void main(){uv=vec3(at.zw,layer);gl_Position=vec4(at.x/size.x*2.-1.,1.-at.y/size.y*2.,0.,1.);}`;
const fragment=`#version 300 es
precision mediump float;precision mediump sampler2DArray;in vec3 uv;uniform sampler2DArray land;out vec4 color;
void main(){color=vec4(texture(land,uv).rgb,1.);}`;
// Which layer holds which piece. The one unused for the longest time gives its place away.
export function createShelf(most=LAYERS){
 const kept=new Map();let turn=0;
 return {
  next(){turn++;for(const o of [...kept.keys()])if(!o.width)kept.delete(o);},
  // {layer,fresh}: fresh pieces must be loaded. null: every layer is needed by this very picture.
  put(o){
   const e=kept.get(o);if(e){e.t=turn;return {layer:e.layer,fresh:false};}
   let layer=kept.size;
   if(kept.size>=most){const [old,x]=[...kept].reduce((a,b)=>b[1].t<a[1].t?b:a);if(x.t===turn)return null;kept.delete(old);layer=x.layer;}
   else{const busy=new Set([...kept.values()].map(x=>x.layer));layer=0;while(busy.has(layer))layer++;}
   kept.set(o,{layer,t:turn});return {layer,fresh:true};
  },
  clear(){kept.clear();},size:()=>kept.size
 };
}
export function createFloor({doc,under,lost,most=LAYERS}){
 const canvas=doc.createElement("canvas"),shelf=createShelf(most);canvas.className="world-floor";
 Object.assign(canvas.style,{position:"absolute",inset:"0",width:"100%",height:"100%",pointerEvents:"none"});
 const gl=canvas.getContext("webgl2",{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:"low-power"});
 if(!gl)throw Error("webgl2_unavailable");
 const shader=(type,text)=>{const s=gl.createShader(type);gl.shaderSource(s,text);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)&&!gl.isContextLost())throw Error("shader: "+gl.getShaderInfoLog(s));return s;};
 let program=null,buffer=null,texture=null,vao=null,size=null,dead=false,quads=0;const data=new Float32Array(128*30);
 function gone(e){e?.preventDefault?.();if(dead)return;finish();lost();}
 function finish(){dead=true;canvas.removeEventListener("webglcontextlost",gone);rest();canvas.width=canvas.height=0;canvas.remove();}
 function setup(){
  const v=shader(gl.VERTEX_SHADER,vertex),f=shader(gl.FRAGMENT_SHADER,fragment);program=gl.createProgram();
  gl.attachShader(program,v);gl.attachShader(program,f);gl.bindAttribLocation(program,0,"at");gl.bindAttribLocation(program,1,"layer");gl.linkProgram(program);gl.deleteShader(v);gl.deleteShader(f);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error("program");size=gl.getUniformLocation(program,"size");
  vao=gl.createVertexArray();gl.bindVertexArray(vao);buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,1,gl.FLOAT,false,20,16);
  while(gl.getError()&&!gl.isContextLost());
  texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D_ARRAY,texture);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,gl.RGBA8,PIECE,PIECE,most);
  for(const [k,x] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D_ARRAY,k,x);
  if(gl.getError())throw Error("no_memory");
 }
 // The map is left: the memory goes back, the canvas waits for the next visit.
 function rest(){
  shelf.clear();quads=0;if(!program&&!texture)return;
  gl.deleteTexture(texture);gl.deleteBuffer(buffer);gl.deleteVertexArray(vao);gl.deleteProgram(program);program=buffer=texture=vao=null;
 }
 function flush(){if(!quads)return;gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,quads*30);gl.drawArrays(gl.TRIANGLES,0,quads*6);quads=0;}
 // The few calls of the 2D canvas that the land needs, in pixels of the screen.
 const pen={
  save(){},restore(){},setTransform(){},
  drawImage(o,...a){
   if(!o.width)return;
   const [sx,sy,sw,sh,x,y,w,h]=a.length>4?a:[0,0,o.width,o.height,...a];
   let place=shelf.put(o);if(!place){flush();shelf.next();place=shelf.put(o);}
   if(place.fresh){flush();gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,place.layer,PIECE,PIECE,1,gl.RGBA,gl.UNSIGNED_BYTE,o);}
   if(quads===128)flush();
   const l=sx/PIECE,t=sy/PIECE,r=(sx+sw)/PIECE,b=(sy+sh)/PIECE,n=place.layer;
   data.set([x,y,l,t,n,x+w,y,r,t,n,x,y+h,l,b,n,x+w,y,r,t,n,x+w,y+h,r,b,n,x,y+h,l,b,n],quads++*30);
  }
 };
 canvas.addEventListener("webglcontextlost",gone);
 try{setup();}catch(e){finish();throw e;}
 under.before(canvas);
 return Object.freeze({
  begin(w,h,dpr){
   if(dead)return null;
   try{if(!program)setup();}catch{gone();return null;}
   const W=Math.trunc(w*dpr),H=Math.trunc(h*dpr);if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}
   shelf.next();gl.viewport(0,0,W,H);gl.clearColor(43/255,58/255,38/255,1);gl.clear(gl.COLOR_BUFFER_BIT);
   gl.useProgram(program);gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bindTexture(gl.TEXTURE_2D_ARRAY,texture);gl.uniform2f(size,W,H);
   return pen;
  },
  end:flush,rest,
  close(){if(dead)return;finish();gl.getExtension("WEBGL_lose_context")?.loseContext();}
 });
}
