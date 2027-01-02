import {mountMotion,noise} from "./camp-motion.mjs";
// The camp fire moves: the flame cut out of the painting is bent by rising
// noise, over the ground painted behind it. Stones and logs stay as they are.
// scenes/fire.webp holds five cells: the flame, then the ground of each stage;
// the sheet of the day holds three: the flame, the ground of the tall painting, of the wide one.
export const FIRE=Object.freeze({box:[464,848,656,1072],sheet:"fire",cells:5});
const fragment=cells=>noise+`uniform sampler2D s;
vec4 cell(float i,vec2 q){return texture2D(s,vec2((i+clamp(q.x,.006,.994))/${cells.toFixed(1)},clamp(q.y,.005,.995)));}
void main(){
 // up: 0 at the burning logs, 1 at the painted tip of the flame.
 float up=clamp((.86-p.y)/.46,0.,2.),k=smoothstep(0.,1.,up);
 vec2 q=p;
 float tall=mix(.22,1.,smoothstep(.12,1.,w))*(1.+k*(.34*n(vec2(p.x*7.,t*2.1))+.16*n(vec2(t*1.3,4.))-.2));
 q.y=.86-(.86-p.y)/tall;
 if(p.y>.86)q.y=p.y;
 q.x+=k*(.15*(n(vec2(p.x*4.,p.y*5.+t*2.6))-.5)+.07*(n(vec2(p.x*11.+9.,p.y*11.+t*4.2))-.5)+.05*(n(vec2(t*.8,1.))-.5));
 q.y+=k*.09*(n(vec2(p.x*9.+3.,p.y*8.+t*3.7))-.5);
 vec4 f=cell(0.,q);
 // The tongues tear off towards the top.
 float torn=n(vec2(p.x*12.,p.y*9.+t*4.6));
 f.a*=mix(1.,smoothstep(.12,.42,torn),smoothstep(.45,1.15,up));
 f.rgb*=.94+.2*n(vec2(p.x*5.,p.y*5.+t*3.4));
 f.a*=smoothstep(.06,.3,w);
 // With the fire down the ground under it is left to the picture of cold coals.
 // Light spreads from the flame outwards, so the edge of the canvas is never seen.
 float near=smoothstep(1.,.45,length((p-vec2(.47,.62))/vec2(.5,.56)));
 float lit=smoothstep(.02,.4,w)*mix(near,1.,smoothstep(.55,.95,w));
 // A bought pit lies under the canvas together with its own ground.
 lit*=1.-own;
 vec3 c=mix(cell(g,p).rgb*lit,f.rgb,f.a);
 float cover=lit+f.a*(1.-lit);
 // Thin smoke over the coals.
 float high=clamp((.86-p.y)/.82,0.,1.),bend=.46+.22*high*(n(vec2(p.y*2.5+t*.45,t*.12))-.4);
 float smoke=smoothstep(1.,0.,abs(p.x-bend)/(.04+.17*high))*(.35+.65*n(vec2(p.x*7.,p.y*6.+t*.8)))*smoothstep(0.,.14,high)*(1.-high)*.34*(1.-w);
 c=mix(c,vec3(.46,.45,.48),smoke);cover+=smoke*(1.-cover);
 // Sparks: each rises, sways and dies, then starts again elsewhere.
 for(int i=0;i<6;i++){
  float b=float(i),life=t*(.34+.05*b)+b*.37,l=fract(life),r=h(vec2(b*7.+1.,floor(life)+2.));
  vec2 at=vec2(.48+(r-.5)*.34+.05*sin(l*9.+b*2.)*l,.66-l*.6);
  float d=length((p-at)*vec2(192.,224.));
  c+=vec3(1.,.55,.16)*smoothstep(2.1,.3,d)*smoothstep(0.,.12,l)*(1.-l)*step(mix(.72,.35,w)-1.4*w*(1.-w),r);
 }
 vec2 e=smoothstep(vec2(0.),vec2(.06),p)*smoothstep(vec2(0.),vec2(.06),1.-p);
 float a=e.x*e.y*smoothstep(.95,.86,p.y);
 gl_FragColor=vec4(c*a,cover*a);
}`;
// show(n): n = the cell of the ground under the flame.
export const mountFire=({canvas,doc,fire=FIRE})=>mountMotion({canvas,doc,fragment:fragment(fire.cells),pictures:{s:"./assets/scenes/"+fire.sheet+".webp"}});
