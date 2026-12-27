import {mountMotion,noise} from "./camp-motion.mjs";
// A light wind in the trees: the crowns of the painting itself sway a little.
// scenes/wind.webp tells how far each place may move, a cell for each stage:
// tops most, trunks hardly, buildings, banners, smoke and sky not at all.
export const TREES=Object.freeze({box:[0,152,1024,600]});
const fragment=noise+`uniform sampler2D s,w;
void main(){
 float k=texture2D(w,vec2((g+clamp(p.x,.002,.998))/4.,p.y)).r;
 if(k<.012){gl_FragColor=vec4(0.);return;}
 vec2 q=vec2(p.x*1024.,152.+p.y*448.);
 // A gust walks over the wood from left to right; leaves tremble on their own.
 float wide=q.x/260.-t*.32,gust=.35+.9*n(vec2(wide,3.));
 float sway=sin(t*1.15-q.x/150.)*.6+(n(vec2(q.x/120.+7.,t*.55))-.5)*1.5;
 vec2 leaf=vec2(n(vec2(q.x/26.-t*1.1,q.y/26.+t*.5)),n(vec2(q.x/26.+40.,q.y/26.-t*1.3)))-.5;
 vec2 move=vec2(sway*4.6,sway*-.7)*gust+leaf*vec2(5.,4.2)*(.45+gust*.7);
 vec3 c=texture2D(s,(q-move*k*min(on*.5,1.))/vec2(1024.,1536.)).rgb;
 float a=smoothstep(.012,.05,k);
 gl_FragColor=vec4(c*a,a);
}`;
export const mountTrees=({canvas,doc})=>mountMotion({canvas,doc,fragment,pictures:{s:null,w:"./assets/scenes/wind.webp"}});
