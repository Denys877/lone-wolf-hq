import {mountMotion,noise} from "./camp-motion.mjs";
// A light wind in the camp: the painting itself moves a little on a canvas over it.
// scenes/wind.webp tells how far each place may move, a cell for each stage:
// red = crowns of the trees, green = hanging banners (the beam holds the top),
// blue = smoke over the hut and the hall, pennants on the roofs of the later
// stages. The hall has both: its smoke goes round the pennant on the chimney.
// Buildings, posts, tent, sky and mountains do not move at all.
// box = the moving part of the painting, size = the whole painting, grid = how the
// cells lie in the sheet, flag = left, top and bottom of the pennant on the hall,
// haze = two colours of the smoke, thick = 1 where no smoke is painted at all.
export const WIND=Object.freeze({box:[0,152,1024,680],size:[1024,1536],sheet:"wind",grid:[4,1],flag:[487,352,392],haze:[[.36,.46,.6],[.44,.53,.65]],thick:0});
const f=n=>Number(n).toFixed(4),v=(...n)=>"vec"+n.length+"("+n.map(f).join()+")";
const fragment=({box:[l,top,r,b],size,grid,flag,haze,thick})=>noise+`uniform sampler2D s,m;
void main(){
 vec2 cells=${v(...grid)};
 vec3 k=texture2D(m,(vec2(mod(g+.5,cells.x)-.5,floor((g+.5)/cells.x))+clamp(p,.001,.999))/cells).rgb;
 float most=max(k.r,max(k.g,k.b));
 if(most<.012){gl_FragColor=vec4(0.);return;}
 vec2 q=${v(l,top)}+p*${v(r-l,b-top)};
 float hall=step(1.5,g)*step(g,2.5)*(1.-step(${f(flag[0])},q.x)*step(${f(flag[1])},q.y)*step(q.y,${f(flag[2])})),smoke=max(step(g,1.5),hall)*k.b,pennant=k.b-smoke;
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
 vec3 c=texture2D(s,(q-move*min(on*.5,1.))/${v(...size)}).rgb;
 c*=1.+k.g*.14*cos(fold+q.x/19.)*min(on*.5,1.);
 // Smoke: soft puffs climb over the painted one.
 float puff=.7*n(vec2(q.x/11.+sin(q.y/24.+t*.7)*.8,q.y/17.+t*1.3))+.3*n(vec2(q.x/5.,q.y/7.+t*2.1));
 // The hall has no painted smoke, so its puffs are a little denser.
 hall=max(hall,${f(thick)});
 c=mix(c,mix(${v(...haze[0])},${v(...haze[1])},hall),smoke*mix(smoothstep(.36,.8,puff)*.55,.14+smoothstep(.3,.75,puff)*.72,hall)*min(on*.5,1.));
 float a=smoothstep(.012,.05,most);
 gl_FragColor=vec4(c*a,a);
}`;
export const mountWind=({canvas,doc,wind=WIND})=>mountMotion({canvas,doc,fragment:fragment(wind),pictures:{s:null,m:"./assets/scenes/"+wind.sheet+".webp"}});
