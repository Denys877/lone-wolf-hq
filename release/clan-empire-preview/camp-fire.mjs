// The camp fire moves: the flame cut out of the painting is bent by rising
// noise, over the ground painted behind it. Stones and logs stay as they are.
// Without WebGL, or when the player asks for less motion, the canvas stays
// empty and the painted fire below it is seen, exactly as before.
// scenes/fire.webp holds five cells: the flame, then the ground of each stage.
export const FIRE=Object.freeze({box:[464,848,656,1072],cells:5,frame:33});
const vertex="attribute vec2 a;varying vec2 p;void main(){p=vec2(a.x+1.,1.-a.y)*.5;gl_Position=vec4(a,0.,1.);}";
const fragment=`precision highp float;
varying vec2 p;uniform sampler2D s;uniform float t,g;
float h(vec2 v){v=fract(v*vec2(.1031,.1130));v+=dot(v,v.yx+33.33);return fract((v.x+v.y)*v.x*7.13);}
float n(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec4 cell(float i,vec2 q){return texture2D(s,vec2((i+clamp(q.x,.006,.994))/5.,clamp(q.y,.005,.995)));}
void main(){
 // up: 0 at the burning logs, 1 at the painted tip of the flame.
 float up=clamp((.86-p.y)/.46,0.,2.),k=smoothstep(0.,1.,up);
 vec2 q=p;
 float tall=1.+k*(.34*n(vec2(p.x*7.,t*2.1))+.16*n(vec2(t*1.3,4.))-.2);
 q.y=.86-(.86-p.y)/tall;
 if(p.y>.86)q.y=p.y;
 q.x+=k*(.15*(n(vec2(p.x*4.,p.y*5.+t*2.6))-.5)+.07*(n(vec2(p.x*11.+9.,p.y*11.+t*4.2))-.5)+.05*(n(vec2(t*.8,1.))-.5));
 q.y+=k*.09*(n(vec2(p.x*9.+3.,p.y*8.+t*3.7))-.5);
 vec4 f=cell(0.,q);
 // The tongues tear off towards the top.
 float torn=n(vec2(p.x*12.,p.y*9.+t*4.6));
 f.a*=mix(1.,smoothstep(.12,.42,torn),smoothstep(.45,1.15,up));
 f.rgb*=.94+.2*n(vec2(p.x*5.,p.y*5.+t*3.4));
 vec3 c=mix(cell(1.+g,p).rgb,f.rgb,f.a);
 // Sparks: each rises, sways and dies, then starts again elsewhere.
 for(int i=0;i<6;i++){
  float b=float(i),life=t*(.34+.05*b)+b*.37,l=fract(life),r=h(vec2(b*7.+1.,floor(life)+2.));
  vec2 at=vec2(.48+(r-.5)*.34+.05*sin(l*9.+b*2.)*l,.66-l*.6);
  float d=length((p-at)*vec2(192.,224.));
  c+=vec3(1.,.55,.16)*smoothstep(2.1,.3,d)*smoothstep(0.,.12,l)*(1.-l)*step(.35,r);
 }
 vec2 e=smoothstep(vec2(0.),vec2(.06),p)*smoothstep(vec2(0.),vec2(.06),1.-p);
 float a=e.x*e.y*smoothstep(.95,.86,p.y);
 gl_FragColor=vec4(c*a,a);
}`;
export function mountFire({canvas,doc}){
 const win=doc.defaultView,still=win.matchMedia?.("(prefers-reduced-motion: reduce)");
 let gl=null,frame=0,last=0,on=false,stage=0,ready=false,put=null,seen=true;
 function build(){
  ready=false;
  gl=canvas.getContext?.("webgl",{alpha:true,antialias:false,depth:false,premultipliedAlpha:true,powerPreference:"low-power"})??null;
  if(!gl||gl.isContextLost())return;
  const program=gl.createProgram();
  for(const [kind,text] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){const x=gl.createShader(kind);gl.shaderSource(x,text);gl.compileShader(x);gl.attachShader(program,x);}
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const a=gl.getAttribLocation(program,"a");gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  const time=gl.getUniformLocation(program,"t"),ground=gl.getUniformLocation(program,"g"),here=gl;
  put=seconds=>{gl.uniform1f(time,seconds);gl.uniform1f(ground,stage);gl.drawArrays(gl.TRIANGLES,0,3);};
  const img=doc.createElement("img");
  img.onload=()=>{
   if(gl!==here||gl.isContextLost())return;
   gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
   gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
   for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
   ready=true;run();
  };
  img.src=new URL("./assets/scenes/fire.webp",import.meta.url).href;
 }
 // About 30 pictures a second: enough for a fire and easy on the battery. The
 // noise repeats nowhere within ten minutes, then time starts again.
 function step(now){
  frame=win.requestAnimationFrame(step);
  if(now-last<FIRE.frame-4)return;
  last=now;put(now/1000%600);
 }
 const halt=()=>{if(frame)win.cancelAnimationFrame(frame);frame=0;};
 function run(){
  const go=on&&ready&&!still?.matches;
  canvas.hidden=!go;
  if(!go||!seen)halt();else if(!frame)frame=win.requestAnimationFrame(step);
 }
 canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();ready=false;run();});
 canvas.addEventListener("webglcontextrestored",build);
 still?.addEventListener?.("change",run);
 canvas.hidden=true;
 // Another section covers the camp: nothing is drawn until it is seen again.
 // The parent is watched, because the canvas itself is hidden without WebGL.
 if(win.IntersectionObserver)new win.IntersectionObserver(l=>{seen=l.at(-1).isIntersecting;run();}).observe(canvas.parentNode);
 return Object.freeze({show(place){stage=place;on=true;if(!gl)build();run();},hide(){on=false;run();}});
}
