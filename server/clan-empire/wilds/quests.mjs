// Hunt scenarios. Every scenario has its own opening scene with three ways to act.
//
// scene(...choices); a choice is [chance, onSuccess, onFailure].
// Outcome words: open (animal starts exposed), aim, trap (one more trap),
//  weakNN / strongNN (health), fury (hits harder), loot, far (one step from
//  escaping), ambush (it strikes first), hurtNN / healNN (percent of the
//  player's health), swap (a rarer animal), duo (a second predator), clear /
//  storm (weather), peace (it ends without blood), lost (it is gone),
//  go:NAME (next scene of the same quest). No word: a plain fight.
//
// Rules: hidden (animal unknown until wounded), limit N turns, waves (another
// animal follows), joins N (a helper appears on turn N), dark, weather, event:0.
const scene=(...choices)=>choices.map(([chance,ok,fail=""])=>({chance,ok:ok.split(" ").filter(Boolean),fail:fail.split(" ").filter(Boolean)}));
const quest=(tier,animals,place,start,extra={})=>({tier,animals:[animals].flat(),place,scenes:{start,...extra.scenes},rules:extra.rules??{}});
const S=scene;
export const QUESTS=Object.freeze({
 // Ordinary
 hare_frost:quest(1,"hare","meadow",S([.8,"aim","far"],[.65,"open","lost"],[1,"trap far"])),
 hare_moonfield:quest(1,"hare","meadow",S([.7,"go:ring","far"],[.6,"open","lost"],[1,"peace"]),{rules:{dark:1},scenes:{ring:S([.75,"open loot","lost"],[1,"peace heal10"],[.8,"aim","far"])}}),
 fox_tallgrass:quest(1,"red_fox","meadow",S([.7,"aim","far"],[.6,"open","ambush"],[.8,"trap","far"])),
 fox_henhouse:quest(1,"red_fox","hut",S([.75,"trap open","far"],[.65,"go:yard","lost"],[1,"peace"]),{scenes:{yard:S([.7,"open","hurt6"],[.8,"aim","far"],[1,"strong10 loot"])}}),
 fox_trickster:quest(1,"red_fox","oak",S([.5,"go:stump","ambush"],[.5,"go:stump","far"],[.7,"aim","lost"]),{scenes:{stump:S([.7,"open","ambush"],[.8,"trap","far"],[.55,"open loot","lost"])}}),
 deer_dawn:quest(1,"deer","lake",S([.75,"aim","far"],[.6,"open weak10","lost"],[.8,"trap","far"])),
 deer_rain:quest(1,"deer","forest",S([.6,"aim","far"],[1,"clear far"],[.7,"open","hurt6"]),{rules:{weather:"rain"}}),
 deer_wounded:quest(1,"deer","thicket",S([.8,"peace loot","far"],[1,"weak25"],[.7,"duo loot weak25","ambush"]),{rules:{event:0}}),
 raccoon_camp:quest(1,"raccoon","forest",S([.7,"open","ambush"],[.75,"trap","far"],[1,"peace"]),{rules:{dark:1}}),
 raccoon_mill:quest(1,"raccoon","ruins",S([.7,"go:loft","hurt6"],[.65,"open","far"],[.8,"aim","ambush"]),{scenes:{loft:S([.7,"loot open","hurt8"],[1,"trap"],[.6,"open weak15","ambush"])}}),
 badger_sett:quest(1,"badger","thicket",S([.7,"open","ambush"],[.8,"trap","fury"],[1,"strong10 loot"]),{rules:{waves:1,limit:15}}),
 badger_path:quest(1,"badger","rocks",S([1,""],[.65,"peace","fury"],[.7,"open","ambush"])),
 stream_rustle:quest(1,["raccoon","red_fox","badger"],"stream",S([.7,"aim","ambush"],[.7,"open","far"],[1,"trap ambush"]),{rules:{hidden:1}}),
 // Dangerous
 wolf_trail:quest(2,"forest_wolf","forest",S([.7,"go:pine","ambush"],[.65,"open","far"],[.75,"trap","ambush"]),{scenes:{pine:S([.65,"open weak10","ambush"],[1,"aim fury"],[.7,"trap loot","hurt8"])}}),
 stream_hunter:quest(2,["lynx","forest_wolf"],"stream",S([.7,"aim","ambush"],[.6,"open","hurt8"],[1,"clear strong10"]),{rules:{hidden:1,weather:"fog"}}),
 wolf_howl:quest(2,"forest_wolf","forest",S([.65,"open","ambush"],[1,"trap fury"],[.6,"aim","ambush"]),{rules:{joins:4,dark:1}}),
 wolf_bridge:quest(2,"forest_wolf","stream",S([1,""],[.6,"open weak15","hurt10"],[.7,"trap","ambush"]),{rules:{event:0}}),
 boar_brush:quest(2,"wild_boar","thicket",S([.7,"open","ambush"],[.8,"trap","fury"],[.65,"aim weak10","hurt8"])),
 boar_field:quest(2,"wild_boar","meadow",S([.7,"trap open","fury"],[1,"aim"],[.6,"weak20","hurt10"]),{rules:{limit:8,event:0}}),
 boar_mud:quest(2,"wild_boar","swamp",S([.65,"open weak10","hurt6"],[1,"clear fury"],[.7,"aim","ambush"])),
 lynx_oak:quest(2,"lynx","oak",S([.6,"open","ambush"],[.75,"aim","hurt8"],[1,"trap ambush"]),{rules:{event:0}}),
 lynx_cliff:quest(2,"lynx","rocks",S([.6,"open loot","hurt12"],[.75,"trap","far"],[.7,"go:ledge","ambush"]),{scenes:{ledge:S([.7,"open","hurt8"],[1,"peace"],[.75,"aim loot","far"])}}),
 elk_lake:quest(2,"elk","lake",S([.7,"aim","far"],[.6,"open weak15","fury"],[.75,"trap","far"])),
 elk_road:quest(2,"elk","forest",S([.7,"peace","fury"],[1,"aim fury"],[.65,"open","hurt10"]),{rules:{weather:"wind"}}),
 bear_hut:quest(2,"brown_bear","hut",S([.65,"go:window","ambush"],[.7,"trap open","fury"],[.75,"aim","fury"]),{scenes:{window:S([.7,"loot","ambush fury"],[1,"trap strong10"],[.6,"open weak15","hurt8"])}}),
 bear_den:quest(2,"brown_bear","cave",S([.6,"open weak20","ambush fury"],[.75,"trap","fury"],[1,"peace"]),{rules:{event:0,weather:"snow"}}),
 bear_honey:quest(2,"brown_bear","meadow",S([.7,"open weak10","hurt8"],[.8,"peace loot","fury"],[1,"trap fury"])),
 night_hunt:quest(2,["forest_wolf","lynx","wild_boar"],"forest",S([.65,"aim","ambush"],[1,"strong10 clear"],[.6,"open loot","hurt8"]),{rules:{dark:1,hidden:1}}),
 // Rare
 white_shadow:quest(3,"white_wolf","snow",S([.65,"aim","ambush"],[.6,"open","far"],[.75,"trap","ambush"]),{rules:{weather:"snow"}}),
 wolf_and_raven:quest(3,"white_wolf","rocks",S([.7,"go:kill","ambush"],[1,"aim fury"],[.6,"open","hurt8"]),{scenes:{kill:S([1,"peace"],[.65,"open loot","fury ambush"],[.7,"trap","far"])}}),
 embers_and_fur:quest(3,"black_wolf","burnt",S([.6,"open","hurt10"],[.7,"aim","ambush"],[1,"trap fury"]),{rules:{weather:"wind"}}),
 chapel_guard:quest(3,"black_wolf","ruins",S([.65,"peace loot","ambush fury"],[.65,"open","ambush"],[.75,"go:crypt","hurt8"]),{rules:{dark:1},scenes:{crypt:S([.6,"loot open","ambush"],[1,"heal10 fury"],[.75,"trap aim","ambush"])}}),
 silver_on_ice:quest(3,"silver_fox","lake",S([.6,"open","hurt12"],[.7,"aim","far"],[.7,"trap","lost"]),{rules:{weather:"snow"}}),
 furrier_order:quest(3,["silver_fox","white_lynx"],"thicket",S([.65,"aim loot","far"],[.6,"open","ambush"],[1,"trap far"]),{rules:{limit:9}}),
 lynx_blizzard:quest(3,"white_lynx","snow",S([.6,"open","ambush"],[1,"clear far"],[.65,"aim","ambush hurt8"]),{rules:{weather:"storm"}}),
 lynx_roots:quest(3,"white_lynx","cave",S([1,"peace"],[.65,"trap open","ambush fury"],[.7,"go:cubs","ambush"]),{rules:{event:0},scenes:{cubs:S([.8,"peace loot","fury"],[1,"fury loot"],[.75,"aim","ambush"])}}),
 unknown_predator:quest(3,["black_wolf","white_lynx","brown_bear","tusked_boar"],"thicket",S([.65,"aim","ambush"],[.6,"open","ambush fury"],[1,"trap strong10 loot"]),{rules:{hidden:1,weather:"fog"}}),
 wolf_lair:quest(3,["black_wolf","white_wolf"],"cave",S([.6,"open weak15","ambush"],[.7,"trap","fury"],[.55,"loot aim","ambush fury"]),{rules:{waves:1,limit:16,event:0}}),
 // Elite
 huge_tracks:quest(4,["giant_elk","old_bear","tusked_boar"],"swamp",S([.65,"go:ridge","ambush"],[.6,"open","hurt10"],[.75,"trap","far"]),{rules:{hidden:1},scenes:{ridge:S([.65,"open loot","ambush"],[1,"aim"],[.7,"trap weak10","hurt8"])}}),
 tusks_of_war:quest(4,"tusked_boar","ruins",S([.6,"open","fury"],[.7,"trap aim","ambush"],[.6,"loot weak10","hurt10"])),
 farm_siege:quest(4,"tusked_boar","hut",S([.7,"trap open","fury"],[.65,"weak20","hurt10"],[1,"aim fury"]),{rules:{limit:9,event:0,dark:1}}),
 spear_in_side:quest(4,"old_bear","rocks",S([.55,"peace loot","ambush fury"],[1,"weak25 fury"],[.7,"trap","ambush"])),
 winter_wanderer:quest(4,"old_bear","snow",S([.65,"open","ambush"],[.7,"aim","fury"],[1,"trap fury"]),{rules:{weather:"snow"}}),
 antlers_in_storm:quest(4,"giant_elk","meadow",S([.6,"open weak15","hurt12"],[1,"clear strong10"],[.65,"aim","fury"]),{rules:{weather:"storm"}}),
 alpha_crossing:quest(4,"pack_alpha","stream",S([.65,"trap","ambush"],[.6,"open","hurt10"],[1,"aim fury"]),{rules:{joins:3}}),
 pack_trial:quest(4,"pack_alpha","meadow",S([1,""],[.55,"go:circle","fury"],[.6,"trap","ambush fury"]),{rules:{event:0},scenes:{circle:S([.6,"peace loot","fury"],[1,"open strong10"],[.65,"aim weak10","ambush"])}}),
 // Legendary
 ghost_ice:quest(5,"ghost_wolf","lake",S([.6,"aim","ambush"],[.55,"open","hurt12"],[1,"trap fury"]),{rules:{dark:1,weather:"fog"}}),
 dead_village:quest(5,"ghost_wolf","ruins",S([.65,"go:bell","ambush"],[.6,"aim loot","hurt10"],[1,"heal10 fury"]),{rules:{dark:1},scenes:{bell:S([.6,"open weak15","ambush fury"],[.7,"peace loot","fury"],[1,"aim"])}}),
 lord_grove:quest(5,"bear_lord","oak",S([.6,"open","fury"],[1,"heal10 strong10"],[.65,"trap aim","ambush"])),
 forest_debt:quest(5,"bear_lord","burnt",S([.5,"peace loot","fury"],[.6,"open weak10","hurt12"],[.7,"trap","ambush"]),{rules:{event:0}}),
 moon_dance:quest(5,"moon_fox","meadow",S([.6,"go:reflection","far"],[.55,"open","lost"],[1,"trap far"]),{rules:{dark:1},scenes:{reflection:S([.5,"open loot","ambush"],[.65,"aim","far"],[1,"peace"])}}),
 elder_wakes:quest(5,"elder_beast","cave",S([.55,"open weak15","ambush fury"],[.7,"aim","hurt10"],[.6,"trap loot","hurt12"])),
 black_fang_gorge:quest(5,"black_fang","rocks",S([.6,"open","ambush"],[.65,"trap aim","fury"],[.55,"weak20","hurt15"]),{rules:{dark:1}}),
 king_of_wolves:quest(5,"wolf_king","snow",S([1,""],[.55,"go:throne","fury ambush"],[.6,"trap open","ambush"]),{rules:{joins:5,event:0},scenes:{throne:S([.5,"peace loot","fury"],[.6,"open loot","ambush"],[1,"aim strong10"])}})
});
// Interludes between the opening scene and the fight. when: optional filter.
export const EVENTS=Object.freeze({
 bolts:{w:3,scene:S([.6,"open","lost"],[.75,"aim","far"],[1,"far"])},
 second_predator:{w:3,when:r=>r.tier>1,scene:S([1,"duo loot"],[.55,"weak25","duo"],[.8,"","far"])},
 stronger:{w:3,scene:S([1,"strong25 fury loot"],[.6,"strong25 open loot","strong25 ambush"],[1,"lost"])},
 rare_tracks:{w:2,when:r=>r.tier<4,scene:S([.65,"swap loot","lost"],[1,""],[.7,"aim loot","far"])},
 weather_turns:{w:3,scene:S([1,"clear far"],[.6,"storm open","storm hurt6"],[1,"storm"])},
 ambush:{w:3,when:r=>!r.prey,scene:S([.6,"open","hurt10"],[.7,"aim","hurt8"],[1,"hurt4 trap"])},
 den:{w:2,scene:S([.6,"loot","ambush fury"],[.75,"open","far"],[1,"trap"])},
 glint:{w:2,scene:S([.65,"loot","ambush"],[1,"aim"],[.5,"loot open","hurt8"])},
 old_snare:{w:2,scene:S([.8,"trap","hurt6"],[1,"aim"],[.6,"trap open","far"])},
 ravens:{w:2,scene:S([.7,"aim open","ambush"],[1,""],[.6,"loot","far"])},
 cubs:{w:1,when:r=>r.tier<5&&!r.prey,scene:S([1,"peace"],[1,"fury loot"],[.7,"aim","ambush fury"])},
 lost_hunter:{w:2,scene:S([1,"heal10 far"],[.7,"aim trap","ambush"],[1,""])},
 thin_ice:{w:2,when:r=>["lake","snow","stream"].includes(r.place),scene:S([.55,"open weak15","hurt12"],[1,"far"],[.7,"trap","hurt6"])},
 fallen_pine:{w:2,when:r=>["forest","thicket","oak"].includes(r.place),scene:S([.7,"open","hurt8"],[.8,"aim","far"],[1,""])},
 spring:{w:2,scene:S([1,"heal15 far"],[.7,"aim","ambush"],[1,"trap"])},
 echo:{w:2,when:r=>["rocks","cave","ruins"].includes(r.place),scene:S([.6,"open","ambush"],[.75,"aim","far"],[1,"fury trap"])}
});
