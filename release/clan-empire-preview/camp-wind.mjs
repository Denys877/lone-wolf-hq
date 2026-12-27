import {mountMotion,noise} from "./camp-motion.mjs";
// A light wind in the camp: the painting itself moves a little on a canvas over it.
// scenes/wind.webp tells how far each place may move, a cell for each stage:
// red = crowns of the trees, green = hanging banners (the beam holds the top),
// blue = smoke over the hut and the hall, pennants on the roofs of the later
// stages. The hall has both: its smoke goes round the pennant on the chimney.
// Buildings, posts, tent, sky and mountains do not move at all.
export const WIND=Object.freeze({box:[0,152,1024,680]});
const fragment=noise+`uniform sampler2D s,m;
void main(){
 vec3 k=texture2D(m,vec2((g+clamp(p.x,.001,.999))/4.,p.y)).rgb;
 float most=max(k.r,max(k.g,k.b));
 if(most<.012){gl_FragColor=vec4(0.);return;}
 vec2 q=vec2(p.x*1024.,152.+p.y*528.);
 float hall=step(1.5,g)*step(g,2.5)*(1.-step(487.,q.x)*step(352.,q.y)*step(q.y,392.)),smoke=max(step(g,1.5),hall)*k.b,pennant=k.b-smoke;
 // A gust walks over the camp from left to right; leaves tremble on their own.
 float gust=.35+.9*n(vec2(q.x/260.-t*.32,3.));
 float sway=sin(t*1.15-q.x/150.)*.6+(n(vec2(q.x/120.+7.,t*.55))-.5)*1.5;
 vec2 leaf=vec2(n(vec2(q.x/26.-t*1.1,q.y/26.+t*.5)),n(vec2(q.x/26.+40.,q.y/26.-t*1.3)))-.5;
 vec2 move=k.r*(vec2(sway*4.6,sway*-.7)*gust+leaf*vec2(5.,4.2)*(.45+gust*.7));
 // Cloth: waves run down from the beam, folds catch the light.
 float fold=q.y/30.-t*2.+q.x/64.;
 move+=k.g*vec2(sin(fold)*3.6+(n(vec2(q.x/400.,t*.5))-.4)*9.*gust,sin(fold*.8+1.)*1.4);
 // Pennants: waves run away from the pole.
 move+=pennant*vec2(sin(q.x/11.-t*4.)*.8,sin(q.x/9.-t*5.)*3.4);
 move.x+=smoke*sin(q.y/13.+t*1.7)*1.8;
 vec3 c=texture2D(s,(q-move*min(on*.5,1.))/vec2(1024.,1536.)).rgb;
 c*=1.+k.g*.14*cos(fold+q.x/19.)*min(on*.5,1.);
 // Smoke: soft puffs climb over the painted one.
 float puff=.7*n(vec2(q.x/11.+sin(q.y/24.+t*.7)*.8,q.y/17.+t*1.3))+.3*n(vec2(q.x/5.,q.y/7.+t*2.1));
 // The hall has no painted smoke, so its puffs are a little denser.
 c=mix(c,mix(vec3(.36,.46,.6),vec3(.44,.53,.65),hall),smoke*mix(smoothstep(.36,.8,puff)*.55,.14+smoothstep(.3,.75,puff)*.72,hall)*min(on*.5,1.));
 float a=smoothstep(.012,.05,most);
 gl_FragColor=vec4(c*a,a);
}`;
export const mountWind=({canvas,doc})=>mountMotion({canvas,doc,fragment,pictures:{s:null,m:"./assets/scenes/wind.webp"}});
