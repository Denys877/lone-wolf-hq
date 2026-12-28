// Who fights and how it moves. The server says what happened; this file only
// says which picture shows it and which movement belongs to which habit.
import {rigs} from "./battle-rigs.mjs";
// size: height of the picture on a stage 400 units wide, a third of the owner's 1200:
// a wolf 400-430 there is 140 here. mood: pace of the idle.
const f=(size,mood,extra={})=>({size,mood,...extra});
const prey={pace:1.5,head:.07,tail:.5},dog={pace:1,head:.04,tail:.7},cat={pace:.8,head:.03,tail:1},bear={pace:.6,head:.05,tail:.1,sway:1},spirit={pace:.7,head:.04,tail:.9},folk={pace:.8,head:.03,tail:.8},tree={pace:.5,head:.03,tail:.6};
// faces: wolves and foxes never turn their back on the player while they fight.
const wolf=(size,extra)=>f(size,dog,{faces:1,...extra});
export const FOES=Object.freeze({
 hare:f(92,prey),red_fox:f(107,dog,{faces:1}),deer:f(164,prey),raccoon:f(84,prey),badger:f(82,bear),forest_wolf:wolf(140),wild_boar:f(112,bear),lynx:f(126,cat),elk:f(178,prey),brown_bear:f(146,bear),
 white_wolf:wolf(144),black_wolf:wolf(140),silver_fox:f(116,dog,{faces:1}),white_lynx:f(132,cat),tusked_boar:f(124,bear),old_bear:f(154,bear),giant_elk:f(186,prey),pack_alpha:wolf(158),
 ghost_wolf:f(156,spirit,{faces:1,glow:"#6cc4ff"}),bear_lord:f(168,bear,{glow:"#ffb45a"}),moon_fox:f(128,spirit,{faces:1,glow:"#a9c4ff"}),elder_beast:f(170,bear,{glow:"#7dff86"}),black_fang:wolf(151,{glow:"#a04dff"}),wolf_king:wolf(171,{glow:"#ffd27a"}),
 forest_beast:f(142,bear,{does:["swipe","charge"]}),wild_wolf:wolf(144,{does:["bite","flurry"]}),dark_hunter:f(186,folk,{does:["arrow","volley"]}),pack_leader:wolf(158,{does:["flurry","pounce"]}),ancient_predator:f(136,cat,{does:["pounce","shade"],glow:"#ffb45a"}),
 forest_guardian:f(220,tree,{boss:1,rooted:1,does:["roots","stomp"],glow:"#ffb04a"}),blood_fang:wolf(155,{boss:1,does:["gore","pounce"],glow:"#ff4a3a"}),cursed_werewolf:f(208,folk,{boss:1,does:["axes","crush"],glow:"#ff8a4a"}),ancient_alpha:wolf(177,{boss:1,does:["ghosts","charge"],glow:"#8fd2ff"}),dark_lord:f(212,folk,{boss:1,does:["hammer","charge"],glow:"#ff3b2a"}),
 unknown:wolf(140)
});
const lairs={forest_beast:"forest",wild_wolf:"snow",dark_hunter:"forest",pack_leader:"rocks",ancient_predator:"forest",forest_guardian:"guardian",blood_fang:"blood",cursed_werewolf:"graves",ancient_alpha:"cliff",dark_lord:"throne"};
// The clearing with the oak, the arch and the waterfall is the ground of every hunt;
// only a place with a landmark or a weather of its own has a picture of its own.
const places={rocks:"rocks",cave:"cave",hut:"hut",burnt:"burnt",snow:"snow"};
export const foeOf=id=>{const name=Object.hasOwn(FOES,id)?id:"unknown";return {name,...FOES[name],rig:rigs[name],src:"./assets/battle/foe/"+name+".webp"};};
export const placeOf=(id,place)=>"./assets/battle/place/"+(lairs[id]??places[place]??"forest")+".webp";
const tr=(k,a,b,c,d)=>{const s=(x,y)=>{const q=Math.min(1,Math.max(0,(k-x)/(y-x||1e-6)));return q*q*(3-2*q);};return s(a,b)*(1-s(c,d));};
export {tr};
const wave=(k,n)=>Math.sin(k*Math.PI*2*n),hop=(k,a,b)=>k<=a||k>=b?0:Math.sin((k-a)/(b-a)*Math.PI);
// A movement: how long it lasts, when it lands (shares of its time) and the pose
// at the moment k (0..1). r: the way to the player. Enemies look to the left.
const c=(time,hits,pose,extra={})=>({time,hits,pose,...extra});
const flurry=(k,r)=>({x:-r*tr(k,0,.28,.76,1)+12*Math.abs(wave(k,1.6)),head:.28*wave(k,3.2),lean:-.06*tr(k,.2,.3,.7,.8),run:1});
export const MOVES=Object.freeze({
 bite:c(700,[.48],(k,r)=>({x:-r*tr(k,.04,.4,.6,1),head:.4*tr(k,.1,.38,.42,.47)-.3*tr(k,.42,.48,.56,.75),headX:-.06*tr(k,.4,.48,.55,.7),run:1}),{sound:"bite"}),
 swipe:c(780,[.52],(k,r)=>({x:-r*tr(k,0,.34,.66,1),rot:.42*tr(k,.18,.4,.44,.54)-.08*tr(k,.46,.54,.6,.75),run:1}),{mark:"claws"}),
 flurry:c(1000,[.34,.5,.66],flurry,{sound:"bite"}),
 charge:c(980,[.56],(k,r)=>({x:28*tr(k,0,.22,.3,.4)-(r+22)*tr(k,.32,.55,.66,1),head:-.3*tr(k,.1,.25,.6,.8),lean:-.1*tr(k,.3,.4,.55,.7),run:2}),{heavy:1,dust:1}),
 rise:c(760,[],k=>({rot:.62*tr(k,.05,.45,.7,1),head:.15*tr(k,.1,.4,.7,1)}),{sound:"growl",rings:.4}),
 crush:c(1080,[.58],(k,r)=>({x:-r*tr(k,0,.3,.7,1),rot:.74*tr(k,.12,.42,.48,.58)-.1*tr(k,.52,.6,.66,.8),run:1}),{heavy:1,quake:1}),
 feint:c(920,[.64],(k,r)=>({x:-r*.62*tr(k,0,.18,.24,.38)-r*tr(k,.42,.62,.7,1),y:-34*hop(k,.42,.66),head:.2*wave(k,2),run:1}),{sound:"bite"}),
 flee:c(1000,[],k=>({x:150*tr(k,.1,.55,.68,1),flip:k>.08&&k<.72,run:2,alpha:1-.75*tr(k,.35,.5,.66,.85)}),{dust:1}),
 zigzag:c(880,[.5],(k,r)=>({x:-r*tr(k,0,.44,.58,1),y:-18*Math.abs(wave(k,2.5)),lean:.1*wave(k,2.5),run:2})),
 circle:c(980,[.56],(k,r)=>({x:-r*tr(k,.1,.5,.62,1),y:12*hop(k,0,.5)-6*hop(k,.5,1),size:1+.08*hop(k,0,.5),head:-.12*tr(k,0,.2,.5,.6),run:1}),{sound:"bite"}),
 vanish:c(900,[],k=>({alpha:1-.9*tr(k,.15,.45,.7,1),crouch:.08*tr(k,0,.3,.7,1),x:16*wave(k,1)}),{smoke:1}),
 pounce:c(820,[.52],(k,r)=>({x:-r*tr(k,.14,.5,.64,1),y:-46*hop(k,.14,.54),rot:.32*tr(k,.1,.24,.32,.5)-.2*tr(k,.36,.5,.54,.66),crouch:.09*tr(k,0,.09,.12,.2),spread:.6*tr(k,.14,.3,.5,.6)}),{heavy:1,mark:"claws"}),
 howl:c(1150,[],k=>({head:.62*tr(k,.08,.3,.76,1),crouch:.03*tr(k,.1,.3,.7,1)}),{sound:"howl",rings:.28}),
 bristle:c(840,[.62],(k,r)=>({x:2.5*wave(k,9)*tr(k,0,.1,.4,.5)-r*tr(k,.42,.6,.68,1),size:1+.07*tr(k,.05,.25,.7,1),run:1}),{sound:"growl"}),
 burrow:c(960,[],k=>({y:34*tr(k,.1,.4,.62,1),crouch:.2*tr(k,.05,.35,.6,1),x:2*wave(k,8)*tr(k,.1,.2,.5,.6)}),{dust:1}),
 gore:c(840,[.52],(k,r)=>({x:-r*tr(k,.05,.42,.62,1),head:-.42*tr(k,.12,.34,.44,.52)+.45*tr(k,.46,.55,.64,.85),rot:.12*tr(k,.48,.56,.62,.8),run:1}),{mark:"tear"}),
 kick:c(900,[.54],(k,r)=>({x:-r*tr(k,0,.36,.68,1),flip:k>.34&&k<.74,rot:-.34*tr(k,.4,.52,.58,.7),run:1}),{heavy:1}),
 steal:c(700,[.44],(k,r)=>({x:-r*tr(k,0,.4,.48,.9),crouch:.05*tr(k,.1,.3,.6,.9),run:2})),
 phase:c(880,[.54],(k,r)=>({x:-r*tr(k,.2,.5,.62,.9),alpha:1-.78*tr(k,.04,.25,.42,.52)-.6*tr(k,.6,.7,.8,1)}),{smoke:1,mark:"claws"}),
 moon:c(1050,[],k=>({y:-12*tr(k,.1,.4,.7,1),head:.4*tr(k,.1,.35,.7,1)}),{light:"#cfe0ff"}),
 shade:c(860,[.52],(k,r)=>({x:-r*tr(k,.1,.48,.6,1),crouch:.14*tr(k,.04,.2,.5,.8),alpha:1-.6*tr(k,.08,.2,.42,.5),run:2}),{smoke:1,mark:"tear"}),
 roar:c(1050,[.42],k=>({head:.4*tr(k,.06,.28,.7,1),rot:.16*tr(k,.1,.3,.7,1),x:1.6*wave(k,12)*tr(k,.3,.36,.68,.75)}),{sound:"growl",rings:.32,quake:1}),
 rampage:c(1080,[.36,.62],(k,r)=>({...flurry(k,r),rot:.3*Math.abs(wave(k,1.9))*tr(k,.1,.3,.7,.9)}),{heavy:1,quake:1,mark:"claws"}),
 quake:c(980,[.56],k=>({y:-30*hop(k,.22,.56),rot:.36*tr(k,.12,.4,.48,.56),x:-26*tr(k,.1,.5,.7,1)}),{heavy:1,quake:1,wave:"#c9b48a"}),
 stomp:c(980,[.56],k=>({y:-6*hop(k,.24,.56),lean:.07*tr(k,.08,.34,.42,.54)-.13*tr(k,.46,.57,.66,.95),head:.12*tr(k,.1,.36,.5,.6)}),{heavy:1,quake:1,wave:"#c9b48a"}),
 rest:c(760,[],k=>({crouch:.05*tr(k,.05,.35,.65,1),head:-.22*tr(k,.05,.35,.65,1)})),
 stagger:c(760,[],k=>({lean:.1*wave(k,1.5)*tr(k,0,.2,.6,1),head:-.2*tr(k,0,.3,.7,1),x:8*tr(k,0,.2,.6,1)}),{stars:1}),
 snared:c(860,[],k=>({x:4*wave(k,8)*tr(k,0,.1,.7,1),lean:.05*wave(k,5)*tr(k,0,.1,.7,1),head:-.15*tr(k,0,.2,.7,1)}),{trap:1}),
 arrow:c(880,[.6],k=>({lean:.08*tr(k,.05,.3,.44,.54),head:.05,x:5*tr(k,.44,.48,.6,.9)}),{shots:[.46],sound:"none"}),
 volley:c(1100,[.5,.62,.74],k=>({lean:.12*tr(k,.05,.24,.62,.8),x:6*Math.abs(wave(k,3))}),{shots:[.36,.48,.6],heavy:1,sound:"none"}),
 roots:c(1100,[.58],k=>({lean:.05*wave(k,3)*tr(k,0,.2,.6,1),size:1+.04*tr(k,.1,.4,.6,1)}),{roots:.42,heavy:1,sound:"growl"}),
 axes:c(1060,[.42,.64],(k,r)=>({x:-r*tr(k,0,.32,.74,1),lean:.2*tr(k,.1,.32,.36,.42)-.22*tr(k,.38,.44,.48,.56)+.2*tr(k,.48,.56,.58,.64)-.24*tr(k,.6,.66,.7,.82),run:1}),{mark:"axe",heavy:1}),
 hammer:c(1120,[.58],(k,r)=>({x:-r*.9*tr(k,0,.32,.72,1),lean:.3*tr(k,.14,.42,.48,.57)-.3*tr(k,.52,.59,.66,.84),y:-16*hop(k,.4,.58),run:1}),{heavy:1,quake:1,wave:"#ff6a2a"}),
 ghosts:c(1180,[.52,.64,.76],k=>({head:.56*tr(k,.04,.2,.72,1)}),{ghosts:.3,sound:"howl",rings:.2})
});
const same={call:"howl",decree:"howl"};
// intent: the word of the server. Classic enemies know only strike, rush and open.
export function moveOf(foe,intent,received){
 if(foe.does){const known={strike:foe.does[0],rush:foe.does[1]};return MOVES[known[intent]??(received?foe.does[0]:"stagger")];}
 return MOVES[same[intent]??intent]??MOVES.bite;
}
