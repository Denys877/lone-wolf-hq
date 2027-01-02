// Moves a part of the camp painting with a WebGL shader on a canvas over it.
// Without WebGL, when the player asks for less motion, or until the pictures
// are ready, the canvas stays hidden and the painting below is seen as it is.
// The shader gets: t = time in seconds, g = stage of the camp, on = seconds
// since the movement began, w = strength from 0 to 1 (a fire burns down with it), own = 1 when the ground is not drawn, p = place in the canvas (0..1, downwards).
export const noise=`precision highp float;
varying vec2 p;uniform float t,g,on,w,own;
float h(vec2 v){v=fract(v*vec2(.1031,.1130));v+=dot(v,v.yx+33.33);return fract((v.x+v.y)*v.x*7.13);}
float n(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
`;
const vertex="attribute vec2 a;varying vec2 p;void main(){p=vec2(a.x+1.,1.-a.y)*.5;gl_Position=vec4(a,0.,1.);}";
const FRAME=33;
// pictures: {sampler name: address, or null for one given later by picture()}
export function mountMotion({canvas,doc,fragment,pictures}){
 const win=doc.defaultView,still=win.matchMedia?.("(prefers-reduced-motion: reduce)"),names=Object.keys(pictures),images={};
 let gl=null,asked=false,put=null,fill=null,frame=0,last=0,since=0,on=false,stage=0,seen=true,heat=1,bare=0,limit=4096;
 // A painting larger than an old video chip takes stays still.
 const ready=()=>!!put&&names.every(name=>images[name]&&!(images[name].naturalWidth>limit));
 function build(){
  put=fill=null;
  gl=canvas.getContext?.("webgl",{alpha:true,antialias:false,depth:false,premultipliedAlpha:true,powerPreference:"low-power"})??null;
  if(!gl||gl.isContextLost())return;
  limit=gl.getParameter?.(gl.MAX_TEXTURE_SIZE)||limit;
  const program=gl.createProgram();
  for(const [kind,text] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){const x=gl.createShader(kind);gl.shaderSource(x,text);gl.compileShader(x);gl.attachShader(program,x);}
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const a=gl.getAttribLocation(program,"a");gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  names.forEach((name,i)=>{
   gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.uniform1i(gl.getUniformLocation(program,name),i);
   for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  });
  fill=name=>{gl.activeTexture(gl.TEXTURE0+names.indexOf(name));gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,images[name]);};
  for(const name of names)if(images[name])fill(name);
  const [time,ground,age,warmth,clear]=["t","g","on","w","own"].map(name=>gl.getUniformLocation(program,name));
  put=(seconds,begun)=>{gl.uniform1f(time,seconds);gl.uniform1f(ground,stage);gl.uniform1f(age,begun);gl.uniform1f(warmth,heat);gl.uniform1f(clear,bare);gl.drawArrays(gl.TRIANGLES,0,3);};
 }
 function picture(name,img){images[name]=img;since=0;if(img)fill?.(name);run();}
 // About 30 pictures a second: enough for the eye and easy on the battery. The
 // noise does not repeat within ten minutes, then time starts again.
 function step(now){
  frame=win.requestAnimationFrame(step);
  if(now-last<FRAME-4)return;
  last=now;since||=now;put(now/1000%600,(now-since)/1000);
 }
 const halt=()=>{if(frame)win.cancelAnimationFrame(frame);frame=0;};
 function run(){
  const go=on&&ready()&&!still?.matches;
  canvas.hidden=!go;
  if(!go||!seen)halt();else if(!frame)frame=win.requestAnimationFrame(step);
 }
 canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();put=fill=null;run();});
 canvas.addEventListener("webglcontextrestored",()=>{build();run();});
 still?.addEventListener?.("change",run);
 canvas.hidden=true;
 // Another section covers the camp: nothing is drawn until it is seen again.
 // The parent is watched, because the canvas itself is hidden without WebGL.
 if(win.IntersectionObserver)new win.IntersectionObserver(l=>{seen=l.at(-1).isIntersecting;run();}).observe(canvas.parentNode);
 return Object.freeze({picture,warm(value){heat=value;},alone(value){bare=value?1:0;},hide(){on=false;since=0;run();},
  show(place){
   stage=place;on=true;
   if(!asked){
    asked=true;build();
    if(put)for(const name of names)if(pictures[name]){const img=doc.createElement("img");img.onload=()=>picture(name,img);img.src=new URL(pictures[name],import.meta.url).href;}
   }
   run();
  }});
}
