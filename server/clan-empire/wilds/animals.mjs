// Animals and their habits. Add an animal here, then its name and line in
// release/clan-empire-preview/wilds/text-*.mjs. Tests check both sides.
//
// INTENTS are what an animal can announce for its next move:
//  d damage, hits, evade, dodge (bonus to the player's dodge), heavy (a guard
//  counters it, a trap always catches it), pierce (guard is weak), sly (no
//  counter), opens (a failed attack exposes it), open (harmless and exposed),
//  flee, hide, next (forced following move), armor, heal, buff, call (turns a
//  helper bites along), bleed, stag, blind, steal.
export const INTENTS=Object.freeze({
 bite:{d:1},swipe:{d:1.1},
 flurry:{d:.5,hits:3,dodge:-.25},
 charge:{d:1.9,heavy:1,dodge:.15,opens:1},
 rise:{d:0,next:"crush"},crush:{d:2.3,heavy:1,pierce:1,dodge:.2,opens:1},
 feint:{d:1.2,sly:1,dodge:-.4},
 flee:{d:0,flee:1},zigzag:{d:.2,evade:.35},circle:{d:.4,evade:.25},
 vanish:{d:0,evade:.6,hide:1,next:"pounce"},pounce:{d:1.8,heavy:1,dodge:-.2},
 howl:{d:0,buff:.2},call:{d:0,call:3},decree:{d:0,call:3,buff:.1},
 bristle:{d:.5,armor:.5},burrow:{d:0,evade:.5,heal:.1},
 gore:{d:1.3,bleed:2},kick:{d:1.4,stag:1},
 steal:{d:.3,steal:1,next:"flee"},
 phase:{d:.9,evade:.65},moon:{d:0,heal:.08,blind:1},shade:{d:.7,evade:.45,bleed:2},
 roar:{d:0,stag:1,next:"crush"},rampage:{d:.8,hits:2,pierce:1},quake:{d:1,pierce:1,dodge:-.5},
 rest:{d:0,open:1},stagger:{d:0,open:1},snared:{d:0,open:1}
});
// tier, hp, atk, evade, armor are relative to an average beast of that tier.
// calm / hurt: weighted habits before and after it is badly wounded.
// flight: how many successful escapes before the trail is lost.
const animal=(tier,hp,atk,evade,calm,hurt,drops,extra={})=>({tier,hp,atk,evade,armor:.3,flight:2,calm,hurt,drops,...extra});
export const ANIMALS=Object.freeze({
 hare:animal(1,.55,.35,.25,{zigzag:3,flee:2,rest:1},{flee:3,zigzag:1,kick:1},{meat:1,hide:1},{prey:1}),
 red_fox:animal(1,.8,.8,.12,{feint:3,circle:2,bite:2,flee:1},{feint:2,flee:3},{hide:2,fang:1},{sly:1}),
 deer:animal(1,.9,.9,.08,{flee:2,kick:2,gore:1,rest:1},{flee:3,gore:2},{meat:3,hide:1},{prey:1}),
 raccoon:animal(1,.75,.75,.1,{steal:2,swipe:2,zigzag:1,rest:1},{steal:1,burrow:1,swipe:2},{hide:1,claw:1,bone:1},{sly:1}),
 badger:animal(1,1.05,.9,0,{bristle:3,swipe:2,burrow:1},{flurry:2,bristle:1,burrow:1},{hide:1,claw:2},{armor:.38}),
 forest_wolf:animal(2,.95,1,.12,{flurry:3,circle:2,bite:2,howl:1},{flurry:3,call:1,rest:1},{hide:2,fang:2},{fast:1}),
 wild_boar:animal(2,1.15,1.05,0,{charge:3,gore:2,bristle:1},{charge:4,gore:1},{meat:3,fang:1,hide:1}),
 lynx:animal(2,.85,1.05,.12,{vanish:3,swipe:2,flurry:1},{vanish:2,flee:1,pounce:1},{hide:2,claw:2},{fast:1}),
 elk:animal(2,1.2,1,0,{kick:3,charge:2,rest:1},{charge:2,flee:2,kick:2},{meat:4,hide:2,bone:1},{prey:1}),
 brown_bear:animal(2,1.35,1.05,0,{rise:3,swipe:2,rest:1},{roar:2,rise:2,swipe:1},{meat:3,hide:2,claw:2},{armor:.35}),
 white_wolf:animal(3,1,1,.16,{circle:2,flurry:3,vanish:1},{howl:1,flurry:3,vanish:1},{hide:3,fang:3},{fast:1}),
 black_wolf:animal(3,1,1.05,.12,{vanish:2,gore:2,flurry:2},{gore:3,call:1,flurry:1},{hide:3,fang:3},{fast:1}),
 silver_fox:animal(3,.8,.9,.18,{feint:3,zigzag:1,moon:1,flee:1},{feint:2,flee:3},{hide:4,fang:1},{sly:1}),
 white_lynx:animal(3,.9,1.05,.15,{vanish:4,swipe:2},{vanish:3,flurry:2},{hide:3,claw:3},{fast:1}),
 tusked_boar:animal(4,1.15,1.05,0,{charge:3,gore:2,bristle:2},{charge:3,rampage:2},{meat:4,fang:4,hide:2},{armor:.36}),
 old_bear:animal(4,1.3,1,0,{rise:2,swipe:2,roar:2,rest:1},{roar:3,rise:2},{meat:4,hide:3,claw:4}),
 giant_elk:animal(4,1.25,1,0,{quake:2,charge:2,kick:2},{charge:3,quake:2},{meat:6,hide:3,bone:3},{prey:1}),
 pack_alpha:animal(4,1.05,1,.12,{call:2,flurry:3,howl:1,bite:1},{call:2,flurry:3,rampage:1},{hide:3,fang:5},{fast:1}),
 ghost_wolf:animal(5,.95,1,.18,{phase:3,vanish:2,howl:1},{phase:4,flurry:2},{fang:4,essence:2},{fast:1}),
 bear_lord:animal(5,1.3,1,0,{rise:2,roar:2,quake:1,rest:1},{crush:2,roar:2,quake:1},{meat:5,hide:4,claw:5,essence:1}),
 moon_fox:animal(5,.85,.95,.18,{moon:2,feint:3,zigzag:1,flee:1},{moon:2,feint:2,flee:2},{hide:4,essence:2},{sly:1,flight:3}),
 elder_beast:animal(5,1.25,1,0,{quake:2,bristle:1,rampage:2,rest:1},{rampage:3,quake:2,burrow:1},{bone:5,claw:4,essence:2},{armor:.36}),
 black_fang:animal(5,1.05,1.05,.1,{shade:3,gore:2,pounce:1},{shade:2,rampage:3},{fang:6,hide:3,essence:1}),
 wolf_king:animal(5,1.15,1,.1,{decree:2,flurry:2,howl:1,charge:1},{decree:2,rampage:2,flurry:2},{fang:5,hide:4,essence:2},{fast:1})
});
// One row per difficulty. blows: ordinary hits needed; bite: share of base health.
export const TIERS=Object.freeze([
 {id:1,level:1,rank:0,energy:10,blows:5.6,bite:.13,growth:.9,reward:1,hunterXp:5,trophy:0},
 {id:2,level:3,rank:0,energy:12,blows:6,bite:.17,growth:.35,reward:1.25,hunterXp:9,trophy:.05},
 {id:3,level:8,rank:1,energy:15,blows:7,bite:.19,reward:1.6,hunterXp:16,trophy:.35},
 {id:4,level:15,rank:2,energy:18,blows:7.5,bite:.185,reward:2.1,hunterXp:28,trophy:.6},
 {id:5,level:25,rank:4,energy:25,blows:8.5,bite:.21,reward:2.7,hunterXp:50,trophy:1}
].map(Object.freeze));
// Young hunters are bitten less, and the help fades before level ten.
export const EASY=Object.freeze([[8,.65],[10,.8]]);
export const mercy=level=>EASY.find(([below])=>level<below)?.[1]??1;
// Terrain, weather and the animal's state all shift the same few numbers.
export const PLACES=Object.freeze({
 forest:{},meadow:{evade:-.05,dodge:.05},thicket:{evade:.06,dodge:-.05},stream:{dodge:-.08,trap:.1},swamp:{dodge:-.12,evade:-.05},
 rocks:{dodge:-.05,atk:.05},cave:{dodge:-.1,evade:-.08,trap:.15},hut:{trap:.1},oak:{dodge:.05},lake:{dodge:-.08,evade:-.05},
 burnt:{evade:.05},ruins:{trap:.1,evade:.03},snow:{evade:-.04,dodge:-.05}
});
export const WEATHER=Object.freeze({clear:{w:5},rain:{w:2,evade:.05,track:-.08},fog:{w:2,evade:.09,track:-.1},wind:{w:2,track:-.05},snow:{w:1,evade:.03,track:.1},storm:{w:1,evade:.08,atk:.08,track:-.12}});
export const CONDITIONS=Object.freeze({normal:{w:9},young:{w:2,hp:-.15,atk:-.12,reward:-.1},wounded:{w:2,hp:-.25,atk:.1},hungry:{w:3,atk:.15,reward:.05},huge:{w:2,hp:.22,atk:.1,reward:.3}});
