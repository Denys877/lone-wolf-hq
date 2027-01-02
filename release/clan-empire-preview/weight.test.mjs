import test from "node:test";
import assert from "node:assert/strict";
import {readdir,readFile} from "node:fs/promises";
import {gzipSync} from "node:zlib";
import {liveModules,read,root} from "./live-files.mjs";
// The image checker and the optimizer: budgets in kilobytes. A budget is only
// raised on purpose: 380 for the marching wolves (368 measured): three figures from two sides in eight steps, twice as sharp as the 96 before, a banner and a sack; with the map only. 560 for the panorama of the camp by day (545 measured): a screen on its side loads it in place of three pictures of together 700. Explained in .claude/agents/clan-images.md, clan-speed.md.
const budget={"splash/hero":200,"splash/":48,"scenes/camp-":310,"scenes/day/tall-":320,"scenes/day/wide-":560,"scenes/":160,"characters/wolf/evolution/":200,"characters/":90,"map/march":380,"map/raiders":84,"map/battle":420,"map/ground":270,"map/land-":200,"map/palace-vista":280,"map/palace-yard":330,"map/palace-keep":180,"map/palace-guard":112,"map/palace-cloth":20,"map/homes-":150,"map/homes":175,"map/places-4":450,"map/places-":380,"map/places":210,"map/peaks-near":610,"map/peaks":345,"map/bridges":220,"map/shore":70,"map/pack":96,"map/forest":184,"map/":64,"hall/yard-":450,"hall/night/yard-":450,"hall/fence-":120,"hall/night/fence-":120,"hall/":60,"hunt/":25,"battle/place/":88,"battle/":50,"items/":14,"ui/":45,"players/":140,"":30};
const pictures=(await readdir(new URL("assets/",root),{recursive:true})).filter(f=>/\.(webp|png|jpe?g)$/.test(f)).sort();
test("every picture is a WebP within its budget",async()=>{
 const wrong=[];
 for(const name of pictures){
  const data=await readFile(new URL("assets/"+name,root)),limit=budget[Object.keys(budget).find(k=>name.startsWith(k))];
  if(!name.endsWith(".webp")||data.toString("latin1",0,4)!=="RIFF"||data.toString("latin1",8,12)!=="WEBP")wrong.push(name+": not WebP");
  if(data.length>limit*1024)wrong.push(`${name}: ${Math.ceil(data.length/1024)} KB, limit ${limit}`);
 }
 assert.ok(pictures.length>100);assert.deepEqual(wrong,[]);
});
test("the code of the game stays light",async()=>{
 const modules=await liveModules(),sizes=await Promise.all([...modules,"splash.css","character.css","inventory.css","shop.css","home.css","skin.css","desk.css"].map(async m=>gzipSync(await read(m)).length));
 const total=Math.ceil(sizes.reduce((a,n)=>a+n,0)/1024);
 // 111 with the loading screen, which works before everything else.
 // 115 with the outer market: its numbers and its counter.
 // 112 with the fight and the dome of a raid on the map.
 // 113 with the palace in the middle of the map.
 // 123 with the living map: its door, the squads, the weather and the WebGL experiment. The start itself
 // became lighter, 107 files instead of 115: the map comes when the camp already stands.
 // 124 with the woods of the map: one file instead of a longer map-land.mjs, which the tests read without a picture.
 // 127 with the relief of the map: the water, the mountains with their bridges, and the places of both, which a script writes.
 // 128 with the places of the map: a file of their own, fetched with the map.
 // 129 with the lairs of the map: six looks of a lair, fetched with the map only.
 // 130 with the switch of the messages about raids.
 // 131 with the roads and the card of a squad on the map, fetched with the map only.
 // 133 with the panel of an attack and the plates that give way to each other, fetched with the map only.
 // 135 with the fights on the map: the scene and the watching with its report, fetched with the map only.
 // 136 with the report of the palace and the triumph of those who took it, fetched with the map only.
 // 137 with the hall of the leader, fetched with the first look at the hero.
 // 138 with the card of a thing, fetched with the first tap on it.
 // 140 with the forge: its rules, one copy for the server and the screen, and its page, fetched with the first look at it.
 // 141 with the sets: one table of their forty eight pieces for the server and the screen.
 // 142 with the panel of the wolves led by the server, fetched only for an owner.
 // 143 with the wide screens and the keyboard, fetched after the first picture.
 // 144 with the healing potions and the clock of health: one table for the server and the screen.
 // 145 with the rules of the map: what may stand where, one copy for the server and the page.
 // 146 with the helper that paints the land of the map in a thread of its own.
 // 147 with the looks of the camp: night, the tall day painting and the panorama, each with its own places.
 // 148 with the choice of day or night: read by the camp, the yard of the hall and the settings.
 assert.ok(modules.length<=148,"modules: "+modules.length);
 // Raised from 360 for the help, the weekly tasks and the guards of a clan.
 // 372 since the land of the map grows on the phone itself, 376 with the loading screen,
 // 377 with the light and the shadows of the fight, 378 with the sword in the hand of the seated wolf,
 // 380 with the fight and the dome of a raid on the map,
 // 381 with the repair of a fighter who lost pictures or canvases.
 // 386 with the palace, its paved yard and the fence; 389 with the rules of the game in three languages; 394 with seven stories of the warriors and more rules.
 // 396 with raid help in three languages, shield and energy timers.
 // 397 with recovery instructions in three languages.
 // 398 with barracks recall and invitation bonus messages.
 // 399 with the guard against a press nobody made.
 // 400 with the rules of the rewards for friends.
 // 402 with the resources for crystals: cards, the size of an order, three languages.
 // 403 with the whereabouts of every squad in the barracks.
 // 409 with horns, feathers, rain and the fire over a robbed lair.
 // 411 with the chest, the gifts of the week and the help for all of it.
 // 413 with the siege in the help and dismissing warriors.
 // 414 with the fallen of an attack.
 // 415 with the leader, the inviter and the handing over of a clan.
 // 416 with the use of the clan treasury and its page in the help.
 // 417 with the free move from the clan.
 // 418 with the two kinds of experience in the help.
 // 419 with square lands and lairs side by side.
 // 420 with the food of the camp fire in the backpack.
 // 421 with the part of the help about clans.
 // 422 with the arrows over its long texts.
 // 423 with the yard that slides under the finger.
 // 432 with the outer market: the counter, the sale and its help in three languages.
 // 433 with the part of a squad that may leave the palace.
 // 434 with the help about squads of clanmates in the palace.
 // 486 with the French language: a fourth voice in every window and its own stories.
 // 548 with the Chinese language: a fifth voice, written the same way.
 // 604 with the Arabic language and the page read from right to left.
 // 612 with the living map (608 measured). None of it, nor the rest of the map, is fetched before the camp.
 // 615 with the guards, the lanterns, the statues, the mist and the name plate of the palace (613.6 measured); they come with the map only.
 // 619 with the new woods, the paths, the wind and the birds of the map (617.4 measured); they too come with the map only.
 // 657 with the places of the map (655.6 measured, 1.6 of them where every piece lies on its sheet): a cart, a wheel, a beast, lights; with the map only.
 // 652 with water painted pixel by pixel, waves, islands and shores (650.0 measured); with the map only. Before: 642 with rivers, lakes, mountains, waterfalls and bridges (640.2 measured, 14 of them are places written down); with the map only.
 // 666 with the lairs of the map (664.4 measured): six looks and where their pieces lie, live cloth, runes, the alarm, the land under the small map, the switch
 // of light graphics and the help about it. Only the help and the names are fetched before the map.
 // 669 with the messages of the bot about raids (667 measured): the switch, the question and the help in six languages.
 // 679 with the marches of the squads (677 measured): the ranks and their work, the coloured roads, the card and the camera of a squad, words and help in six languages.
 // 686 with the panel of an attack, the defense card, the wedge and the plates (684 measured), words and help in six languages.
 // 712 with the fights on the map (710 measured): the scene, the fighters, arrows and sparks 11, the panel, the watching and the report 8,
 // the sounds, the shield that throws back and the help in six languages the rest; all but the help comes with the map only.
 // 720 with the news of the palace (717 measured): several squads of one wolf, the report of all duels, the triumph with its music (the file itself is
 // fetched after a victory only), the switch of the messages and the help in six languages.
 // 728 with the hall of the leader (725 measured): the living wolf and its light 4, the slots and the tabs in six languages the rest; the hall itself comes with the first look at the hero.
 // 735 with the backpack (732 measured): the search, the order, the locks, the card of a thing and the help in six languages.
 // 746 with the forge (744 measured): its page fetched on demand, the shared rules, the shards and the help in six languages.
 // 754 with the sets (752 measured): forty eight pieces and their rules 2, the page of collections and the mythic frame 3, names and help in six languages 3.
 // 766 with the panel of the wolves led by the server (764 measured): six languages of it, fetched only for an owner, and one rule of the game.
 // 781 with the wide screens (779 measured): the looks of tablets and computers 8, the interface size, the full screen and the keyboard 5, words and help in six languages the rest.
 // 784 with helmets and shields in the camp (782 measured): their places on the four wolves and the two switches.
 // 795 with the healing potions (793 measured): 790 were already there with the speed-ups, the plots of the clans and the market of the first
 // days of January, 3 more are the names of five potions, the clock of health and its help in six languages.
 // 798 with the camp on a phone held sideways (796.3 measured): one row of the top panel, the whole yard, the card of a visited camp at its side and the moon over it.
 // 804 with clear roads on the map (802 measured): the list of 700 places that stepped aside, with the map only.
 // 806 with the coin of the clan in every text that names gold (804.2 measured).
 // 810 with that helper and the land that comes up softly.
 // 815 with the battle of whole clans for the palace: both armies in its report, the scouts and the help.
 // 818 with the new yard of the hall: nine free plots, the club and the range, the stages of wood and stone, and the help about it.
 // 824 with the camp by day (821.6 measured): the places of everything in two more paintings and the turn of the screen between them.
 // 827 with the choice of day or night (824.4 measured): the module, its two keys and a rule in the help of six languages.
 // 833 with the wolf raiders (830.8 measured): their card at the range, the places of 14 pictures, the count of a battle before it begins and the help in six languages.
 assert.ok(total<=833,"compressed KB: "+total);
});
