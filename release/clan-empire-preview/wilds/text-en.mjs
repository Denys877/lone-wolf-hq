export default {
animals:{
 hare:["Grey Hare","Zigzags with its ears flat. Harder to catch than to beat."],
 red_fox:["Red Fox","Looks one way and bites the other. Never trust its first move."],
 deer:["Forest Deer","Keeps you in sight, ready to bolt. Its antlers are sharp."],
 raccoon:["Raccoon","Small quick paws are already reaching for your bag."],
 badger:["Badger","Low and stubborn. Its thick hide takes a blow."],
 forest_wolf:["Forest Wolf","Never stops circling and bites in flurries."],
 wild_boar:["Wild Boar","Paws the ground. It only runs forward, and only at you."],
 lynx:["Lynx","Vanishes among the branches and drops from above."],
 elk:["Elk","Huge and nervous. One kick will put you on the ground."],
 brown_bear:["Brown Bear","Slow. But one swing of its paw is worth five of anyone else's."],
 white_wolf:["White Wolf","Melts into the snow. Only its stare gives it away."],
 black_wolf:["Black Wolf","Tears and backs off, waiting for you to weaken."],
 silver_fox:["Silver Fox","Its fur shines, its eyes laugh. It already has a way out."],
 white_lynx:["White Lynx","Leaps without a sound. Only the crust of snow creaks."],
 tusked_boar:["Old Tusker","Broken spears stick out of its back. It has not noticed."],
 old_bear:["Old Bear","Grey muzzle, torn ear. Its roar freezes the blood."],
 giant_elk:["Giant Elk","Antlers as wide as a gate. The ground shakes under its hooves."],
 pack_alpha:["Pack Alpha","Never attacks alone when it can call the pack."],
 ghost_wolf:["Ghost Wolf","Your blade passes through mist. Catch the moment it turns solid."],
 bear_lord:["Bear, Lord of the Forest","Trees bow when it rises."],
 moon_fox:["Moon Fox","Moonlight heals its wounds and blinds your eyes."],
 elder_beast:["Ancient Forest Beast","Moss on its back, stone under its hide. It is older than this trail."],
 black_fang:["Black Fang","Moves like a shadow. Its wounds are slow to close."],
 wolf_king:["King of Wolves","It commands, and the forest howls back."]
},
unknown:["Unknown beast","You hear breathing but cannot see whose it is."],
places:{forest:"Forest",meadow:"Meadow",thicket:"Thicket",stream:"Stream",swamp:"Swamp",rocks:"Cliffs",cave:"Cave",hut:"Abandoned hut",oak:"Old oak",lake:"Lake",burnt:"Burnt forest",ruins:"Ruins",snow:"Snowfield"},
weather:{clear:"Clear",rain:"Rain",fog:"Fog",wind:"Wind",snow:"Snowfall",storm:"Storm"},
night:"Night",
conditions:{normal:"",young:"Young",wounded:"Wounded and angry",hungry:"Hungry",huge:"Unusually large"},
danger:["Ordinary hunt","Dangerous hunt","Rare hunt","Elite hunt","Legendary hunt"],
moves:{
 strike:["Strike","Reliable, but no protection"],power:["Power strike","Almost ×2 damage, easy to miss, leaves you open"],
 guard:["Guard and counter","Absorbs damage and punishes a charge. Useless against tricks"],dodge:["Dodge","May avoid all damage, but you do not attack"],
 aim:["Take aim","Next blow is sure and 60% stronger. Reveals feints"],trap:["Trap","Stops a charge or an escape and exposes the beast"],retreat:["Retreat","Leave without loot. Energy is not refunded"]},
intents:{
 bite:["Bares its teeth, ready to bite.","bite"],swipe:["Raises a paw to strike.","paw swipe"],flurry:["Coils on its paws: a flurry of quick bites is coming!","flurry of bites"],
 charge:["Lowers its head and picks up speed. Charge!","charge"],rise:["Slowly rises on its hind legs. The next blow will be terrible.","rears up"],crush:["Comes down with its full weight! A block will not hold, move away.","crushing blow"],
 feint:["A feint! Guarding will not help here.","feint"],flee:["Looks around for a way out!","tries to flee"],zigzag:["Darts from side to side. Hard to hit.","zigzags"],circle:["Circles, picking its moment.","circles"],
 vanish:["Drops out of sight. It is about to leap!","slips into ambush"],pounce:["Leaps at you from ambush!","pounce"],howl:["Howls, filling with rage.","howl"],call:["Calls for help with a short bark.","call to the pack"],decree:["The King lifts its muzzle. The pack hears the order.","order to the pack"],
 bristle:["Bristles and turns its thick hide to you.","bristles"],burrow:["Digs in to catch its breath.","hides in its burrow"],gore:["Aims a ripping blow. The wound will bleed.","ripping blow"],kick:["Turns to kick.","hoof kick"],
 steal:["Reaches for your loot!","theft"],phase:["Dissolves into mist and strikes from inside it.","strike from the mist"],moon:["Bathes in moonlight and its wounds close.","moon healing"],shade:["Slides along the ground like a shadow.","strike from the shadow"],
 roar:["Draws breath for a roar!","roar"],rampage:["Smashes everything around it in a frenzy!","rampage"],quake:["Pounds the ground. Hard to stay on your feet.","ground slam"],
 rest:["Breathes heavily. Attack now!","catches its breath"],stagger:["Lost its balance. Strike!","exposed"],snared:["Thrashes in the trap. Strike!","in the trap"]},
noIntent:"You are blinded and cannot see what the beast is doing.",
notes:{miss:"Miss: the beast slipped away.",fooled:"The beast got around your guard.",counter:"You met the attack with a counter!",dodged:"You slipped out of the way.",caught:"You failed to dodge.",spotted:"You spotted the ambush. The leap is ruined!",snared:"The trap snapped shut!",trap_missed:"The beast avoided the trap.",aimed:"Perfect hit!",cut_off:"Your blow cut off its escape.",running:"The beast is pulling away!",bleeding:"The wound bleeds.",bled:"You are still bleeding.",staggered:"You are stunned: your next blow is weaker.",robbed:"The beast stole part of the loot!",blinded:"The light blinds you.",healed:"The beast's wounds closed.",enraged:"The beast grows fiercer.",helper:"A second predator joins the beast!",helper_bite:"The second predator bites from the side.",helper_gone:"The second predator backed off.",second_wave:"Another beast bursts from cover!"},
effects:{open:"Beast exposed on turn one",aim:"First blow will be sure",trap:"+1 trap",weak:"Beast weakened",strong:"Beast is tougher",fury:"Beast is furious",loot:"Better loot",far:"Beast closer to escape",ambush:"Beast strikes first",hurt:"You are hurt",heal:"Strength restored",swap:"This is a rare beast!",duo:"A second predator is near",clear:"The weather cleared",storm:"A storm begins",peace:"",lost:""},
outcomes:{win:["Successful hunt","The beast has fallen. For a moment the forest is silent."],loss:["Defeat","You fall. Scouts follow your tracks and carry you to camp."],timeout:["Nightfall","Your strength is gone and the beast still stands. It walks off into the dark."],lost:["Trail lost","The beast got away, leaving flattened grass and a lesson."],retreat:["You retreated","Today the forest is stronger. You leave alive."],spared:["A peaceful end","You leave without blood. A true hunter knows when to lower the blade."],left:["Heading back","You turn off the trail and walk to camp."]},
ui:{title:"Wild Hunt",rank:"Hunter rank",xp:"Hunter XP",species:"Beasts studied",find:"Find a trail",level:"Lv.",needRank:"rank",energy:"⚡",supplies:"Supplies",meat:"Meat",claw:"Claw",trophy:"Trophy",cook:"Roast 5 meat: +35% health",trade:"Trade a trophy for gold",cooked:"You ate by the fire. Health",traded:"The elder took the trophy. Gold",turn:"Turn",you:"You",beast:"Beast",bait:"Lay bait: 1 meat, +20% luck",leaveFree:"Head back, spending 2 ⚡",leave:"Abandon the trail",traps:"Traps",claws:"claws",chase:"Chase",flags:{aimed:"🎯 Aim taken",bleed:"🩸 Bleeding",stag:"💫 Stunned",blind:"🌙 Blinded",helper:"🐺 Second predator nearby"},dealt:"Damage",received:"Taken",hunterXp:"hunter XP",rankUp:"New hunter rank",first:"New beast in your hunter's book!",loot:"Gear found",gold:"Gold",xpShort:"XP",hint:"Choose a difficulty. Beast, place and weather are random.",loading:"Reading the tracks…",stale:"The hunt goes on",materialsNeeded:"Not enough supplies",log:"Battle log",youDid:"You",beastDid:"Beast"},
stories:`
@hare_frost Hare on the Frost
Morning frost keeps every leap. The tracks loop and end at a bush where a single twig trembles.
- Circle the bush downwind | The hare cannot smell you. It sits in plain view. | Ice crunched underfoot. Two ears shot up.
- Clap and flush it out | It jumped right under your blade. | The grey ball was over the hill before the echo.
- Set a snare on its path | The snare is ready, but the hare is wary.
@hare_moonfield Moonlight Dance
The full moon floods the field. Hares circle on their hind legs as if keeping an old holiday.
- Crawl closer | You are inside the ring. Nobody stopped dancing. | The dance faltered. Everyone froze.
- Rush into the middle | One tripped over another. | The field emptied in a breath.
- Watch to the end | The moon set. You carried the silence home.
@@ring
An old hare with a white mark sits in the centre. A lost earring shines by its paws.
- Grab the earring and the hare | Earring in one fist, a kicking hare in the other. | It bit your finger and was gone.
- Bow and step back | The old hare nodded. Your weariness lifted.
- Pick the one at the edge | It hesitated, and you took aim. | The one at the edge was the fastest.
@fox_tallgrass Fox in the Tall Grass
The grass is waist high. A red tail flickers left, then right, as if there were two foxes.
- Watch where crickets fall silent | The silence gave it away. | The crickets fell silent around you.
- Throw a stone aside | It turned to the noise. | The fox leapt at you, not at the stone.
- Tread a path and wait | Foxes like an easy road. The trap is set. | It sat beside you a while and took another road.
@fox_henhouse Thief in the Night
Three nights running, hens vanish from widow Martha's yard. There is a fresh burrow and red fur under the barn wall.
- Wait by the burrow | The fox came out with a hen in its teeth and got stuck. | It smelled you and left by the roof.
- Follow the feathers | The feathers led to an old yard. | The feathers were scattered on purpose.
- Mend the wall and go | Martha brought out a pie. The fox went hungry.
@@yard
A fox sits by a dry well with three cubs squeaking behind it. It does not run.
- Cut it off from the well | It is pinned to the wall. | It locked its teeth on your wrist.
- Wait until it leaves the cubs | The fox took three steps forward. | It led you away.
- Challenge it | A mother fights twice as hard, but her catch is hidden by the well.
@fox_trickster The Laughing Fox
Your own footprints from yesterday lie neatly under the old oak. Someone walked in every one of them.
- Walk backwards | A trick for a trick. It was baffled. | It was waiting for exactly that.
- Lie down and pretend to sleep | A wet nose touched your cheek. | You opened your eyes. Your empty purse lay beside you.
- Lay a false trail | The fox follows it, and you follow the fox. | Two false trails tangled. No true one remains.
@@stump
Three things lie on a stump: a glove, a fishbone and a coin. The fox sits apart to see which you take.
- Take the glove | It was too busy watching your hand. | The glove was tied to the branch above you.
- Take the fishbone | It makes a fine hook for a trap. | The fox was offended about its dinner.
- Take the coin | It snorted and came closer than it should. | The coin rolled away, and the fox with it.
@deer_dawn Dawn by the Lake
Mist rises from the water. A deer drinks, and the ripples from its lips reach your boots.
- Walk while it drinks | A step for every sip. It never looked up. | It looked up half a step early.
- Swim underwater | You surfaced beside it. The deer is stuck in the silt. | The cold knocked out your breath. The shore is empty.
- Block the path | The only way out is shut. | It found a ford.
@deer_rain Hunting in the Rain
The downpour washes the tracks away as you watch. Somewhere ahead, branches crack.
- Hurry while the trail lives | The last print is not yet flooded. There it is! | Water ate the trail by the ravine.
- Wait under a spruce | The rain stopped, but the deer is far ahead.
- Cut through the ravine | You came out right in front of it. | The clay slid from under you.
@deer_wounded The Wounded Beast
The blood on the fern is still warm. A deer lies in the brush with someone's arrow in its side. Hungry eyes watch from the dark.
- Pull out the arrow | It rose, stood by you a moment and left. The arrowhead is ancient work. | It jerked, and the arrow snapped.
- Finish another's work | Even a weak beast will fight.
- Wait for the watcher | The predator came for its prey. Now there are two. | It outwaited you.
@raccoon_camp Guest at the Fire
A rustle wakes you. A striped tail sticks out of your bag.
- Grab the tail | Got you! | The bag landed on your head.
- Quietly pull the bag shut | The sack makes an excellent trap. | It left with the knot.
- Share a biscuit | It washed the biscuit in a puddle, ate it and left.
@raccoon_mill Master of the Old Mill
The mill has stood empty for twenty years, yet the millstone turns at night. Tiny tracks like a child's hands cross the flour.
- Climb the stairs | The steps held. | Beetles had eaten the third step.
- Stop the millstone | Silence. Someone upstairs sneezed in surprise. | The stone jolted and warned its master.
- Spread flour by the door | Now every step it takes is visible. | The flour got up your own nose.
@@loft
In the loft is a nest of stolen things: spoons, buttons, someone's medal. The master stands on a beam with a fork in its paw.
- Reach for the medal | The medal is yours, and the furious raccoon fell off the beam. | The fork was sharp.
- Block the window with a sack | It has no other way out.
- Shake the beam | It dropped into a flour sack. | The beam swung both ways.
@badger_sett Badger Town
Dozens of burrows under the roots. Each smells damp, and in each somebody grumbles. There is more than one.
- Smoke the main entrance | The master came out coughing. | The smoke went your way.
- Cover the back door | A net waits by the burrow. | The badger dug a third way out, right under you.
- Dig up the larder | The larder is full, and the master lives in it.
@badger_path Quarrel on a Narrow Path
The path above the drop is a palm wide. A badger comes toward you. Neither of you knows how to walk backwards.
- Do not give way | It lowered its head. So did you.
- Press to the rock and let it pass | The badger passed and muttered something like thanks. | It decided you were hiding and grew bold.
- Step over it | Now you have firm ground behind you. | It raised its head at the worst moment.
@stream_rustle Rustle at the Ford
Something is in the reeds. A splash, a snuffle, silence. Another splash. You cannot tell if it is big or small.
- Study the water | A shape flashed in the reflection. | The reflection was looking straight at you.
- Cross upstream | You came up from behind. | The stones are slick. The splash scared it.
- String a line and make noise | It rushed right at you, but the line is ready.
@wolf_trail Wolf Tracks
The tracks run straight as a thread. A hundred paces on, there are twice as many.
- Walk beside the trail, not on it | The trail led to a lone pine. | The wolf was doing the same, only behind you.
- Cut across to the water | You got there first. | A bed by the water is already cooling.
- Leave a snare on the trail | It will come back over its own tracks. | It came back before you tied the knot.
@@pine
A courier's torn bag lies under the pine. The letter is whole, the seal broken. The wolf is close: the needles still sway.
- Rush where the needles sway | You caught it off guard. | That was a squirrel. The wolf was on the left.
- Read the letter aloud | "It hates the human voice." The courier was right.
- Search the bag | A trap and a few coins. | What jumped out was no coin but a wolf.
@stream_hunter Predator by the Stream
Fog lies on the water. A paw print on a wet stone is filling with water right now.
- Freeze and listen | Breathing on the right, five paces away. | Breathing on the back of your neck.
- Run across the stones | It expected you on the other bank. | A stone rolled over.
- Wait for the fog to lift | The fog lifted. The beast rested too.
@wolf_howl Howling in the Trees
A howl on the left. A howl on the right. They are talking, and it is about you.
- Go toward the nearer voice | It did not expect prey to come on its own. | The nearer voice fell silent just behind you.
- Light a fire and set traps | The traps are set. The whole forest sees the fire.
- Howl back | One got confused and answered. Now you know where it is. | They all answered.
@wolf_bridge Wolf on the Bridge
A rope bridge creaks over black water. A wolf stands in the middle and will not give way.
- Walk out to meet it | The planks groan under two predators.
- Swing the bridge | The wolf is hanging on the ropes. | So are you.
- Cut a rope and step back | The plank will fold under it like a trap. | It jumped first.
@boar_brush Boar in the Brush
The brush cracks like a cart on stones. All you see is saplings falling. They are falling your way.
- Climb a tree and jump | Right on its back! | The tree fell too.
- Drive stakes into its path | The stakes hold firm. | It flattened them and remembered who set them.
- Throw a spear at the sound | The spear found its side. | The answer came faster than the spear.
@boar_field The Lost Harvest
A boar is trampling the field. By dawn no grain will be left. An old man silently hands you a pitchfork.
- Drive it into the ditch | It sank to its belly. | The ditch was shallow and the boar easily offended.
- Stand by the last sheaves | It goes no further.
- Set fire to the stubble | The fire singed its bristles. | The wind had other plans.
@boar_mud King of Mud
A hill is breathing in the middle of the swamp. Then the hill opens one small angry eye.
- Hop across the tussocks | They hold, and it needs time to climb out. | One tussock was not a tussock.
- Wait for the mud to dry | The sky cleared. The crust cracks on its hide and drives it mad.
- Throw acorns to the edge | It reaches for the acorns and does not see you. | It likes acorns less than a fight.
@lynx_oak Ambush at the Old Oak
The oak is wider than a house. Fresh grooves mark the bark above your head. The birds are silent. There is an ambush here. Whose?
- Look up | Two yellow eyes. You saw each other at once, but you were ready. | Too late.
- Go around the left side | The tip of a tail hangs from a branch. | It came down on the right.
- Be the bait yourself | You sat under the branch and cocked a trap.
@lynx_cliff Shadow on the Cliff
A lynx carried a hunter's amulet up the rock. It shines on a ledge, and the lynx lies next to it, squinting.
- Climb the sheer wall | Amulet in hand, the lynx pinned to the edge. | Your fingers slipped.
- Set a trap on the way down | There is only one way down. | For a lynx there are always two.
- Go up the other side | A goat path led to the top. | The goat path was hers.
@@ledge
The ledge is narrow. Behind the lynx is a nest of sleeping kittens. The amulet lies between you.
- Step on the edge of its shadow | It shied and showed its side. | The stone cracked under you.
- Leave the amulet to the kittens | They are already playing with it. You climb down light.
- Hook the amulet with a stick | Yours! And a good stance too. | It took the amulet and the stick.
@elk_lake Giant in the Shallows
An elk stands chest-deep in the water. Weeds hang from its antlers like a water spirit's beard.
- Float up on a log | Just a log. It is not looking. | A log should not float upstream.
- Shout from the shore | It lunged and got stuck. | It lunged at you.
- Stretch a rope between pines | There is no other way into the woods. | It came out on the other shore.
@elk_road Master of the Road
An elk stands across the road with a whole caravan stuck behind it. The driver begs for help, the horses shiver.
- Lead it off with salt | The elk licked the salt from your palm and wandered off. | It liked the salt but not you.
- Stand between it and the horses | Now it sees only you.
- Crack a whip by its hooves | It lost its stride. | It got the whip. You got the hoof.
@bear_hut Bear by the Abandoned Hut
The door hangs on one hinge. Someone large is dropping dishes inside. Oddly, smoke rises from the chimney.
- Look through the window | It has its back to you. | It was looking through the same window.
- Bar the door with a log | Stuck in the doorway! | It left through the wall.
- Drop a pine cone down the chimney | A cough, a roar, and it tumbles outside. | It decided you threw that at it. Correct.
@@window
The bear eats honey from someone's pot. A map with a cross lies on the table, and a broken gun hangs by the stove.
- Steal the map | The cross marks a broken pine. There was a cache. | The pot fell. Your eyes met.
- Cock the old trap by the door | The trap is rusty but mean. The honey made the bear stronger.
- Bring down the shelf | The iron pot landed where it should. | The shelf hung over you too.
@bear_den The Bear's Den
The snow by the roots has melted and smells of beast. Steam rolls out of the den: in, out, a very long in.
- Strike while it sleeps | Half the fight is over. | It was not asleep.
- Block the way out with branches | It will not get out at once. | The branches woke it early.
- Tiptoe away | Snoring behind you. A good morning for you both.
@bear_honey The Honey War
A bear breaks a hollow tree, the bees break the bear. Everyone is very busy and very angry.
- Attack along with the bees | Excellent allies. | Bees do not care who is on whose side.
- Take the fallen comb and go | Nobody noticed. The comb is heavy. | Everybody noticed.
- Set a trap by the oak | The trap is ready, and its rage keeps growing.
@night_hunt Night Hunt
No moon. The lantern lights a circle three paces wide, and something walks along its edge.
- Put out the lantern | Your eyes adjusted. Now it is dark for both of you. | It is dark only for you.
- Feed the fire until dawn | Light at last. It waited with you.
- Throw the lantern into the bushes | Fire drove it out, and there was a cache under the bush. | The bushes are dry. Very dry.
@white_shadow White Shadow
Snow falls like a wall. You passed two drifts. The third one blinked.
- Do not show you noticed | You approach sideways. It still trusts its disguise. | It was better at pretending.
- Throw a handful of ash | Black on white. Nowhere to hide. | The ash settled. The wolf is far away.
- Lie in the snow beside it | Two drifts wait. One of them has a trap. | There were three drifts.
@wolf_and_raven Wolf and Raven
A raven flies from stone to stone and looks back. Elders say it leads the wolf to prey. Or prey to the wolf.
- Follow the raven | It led you to a dead deer. | It led you to the wolf.
- Drive the raven off | The wolf lost its eyes and is furious.
- Find the wolf without help | There it is, watching the bird. | The stones slid underfoot.
@@kill
The white wolf stands over the carcass. It is thin. The raven lands on your shoulder and waits.
- Leave it the kill | The wolf lowered its head. The raven dropped a feather at your feet.
- Take the carcass by force | You caught it with its mouth full. | The hungry do not share.
- Set a trap and step back | It will return to finish. | It dragged the whole carcass away.
@embers_and_fur Ash and Fur
The forest burned a week ago, but embers still whisper underfoot. A wolf walks here, black as the trunks.
- Topple a burnt trunk | Soot, sparks, and a wolf in the open. | The trunk fell the wrong way.
- Look where ash does not settle | Where it breathes. | It was breathing down your back.
- Dig a pit in the ash | The pit is invisible. The wind carries your scent to the wolf.
@chapel_guard Guardian of the Chapel
Every night a black wolf lies down by a broken altar. Candles burn before it, though nobody lights them.
- Light a new candle | The wolf withdrew into shadow. A gift remained on the altar. | The candle went out. A bad sign.
- Enter through the breach | It was watching the door. | It was watching the breach.
- Go down beneath the altar | The steps are sound. | The last step is missing.
@@crypt
Below is a hunter's grave. A wolf asleep at its master's feet is carved on the slab. Claws scrape above.
- Take the dagger from the slab | The old steel remembers a hand. | The guardian is already on the stairs.
- Pray at the slab | Breathing came easier. The wolf growled with jealousy.
- Chain off the stairs | It can only come this way, and you are ready. | The chain broke at the first link.
@silver_on_ice Silver on the Ice
The ice is clear with dark water below. A silver fox walks across it and leaves no tracks.
- Slide after it on your belly | You glided up quietly as a fish. | The ice cracked. The water is very cold.
- Wait by the shore | It will come to the reeds. | It came to other reeds.
- Drill the ice in its path | It will step on the thin part. | It looked at the hole, then at you, and left.
@furrier_order The Furrier's Order
"A pelt without a single hole, by sunset." The furrier pays well, but the sun already touches the spruces.
- Choose a thin blade | One sure blow is worth ten. | While you chose, it moved to the forest edge.
- Drive it into a dead end | The thicket closed behind it. | It was not its dead end.
- Set a soft snare | It spares the fur but holds less.
@lynx_blizzard Claws in the Blizzard
You cannot see your own hands. The rope from camp goes tight. Someone is tugging the other end.
- Tug back | Something fell over there. | Something jumped over there.
- Dig in and wait | The storm passed. Tracks lead to the woods.
- Tie the rope and go around | The lynx plays with the rope like a kitten. | It let go of the rope a minute ago.
@lynx_roots Home Under the Roots
An uprooted spruce with a dark hole beneath. It smells of milk and blood.
- Do not disturb | Eyes followed you from the dark. The road was easy after that.
- Block the hole | One way out, and it is yours. | It was outside.
- Look inside | Your eyes got used to the dark. | The dark jumped.
@@cubs
Three white kittens huddle against an old wolf pelt. Beside it lies a bracelet of the kind your clan wears.
- Take the bracelet and go | The mother stands at the entrance. She stepped back to let you pass. | She did not step back.
- Take the pelt | The pelt is valuable. So is the roar behind you.
- Wait for the mother | There she is, in the light of the hole. | She can wait longer.
@unknown_predator Unknown Predator
Clawed tracks, but deep as a bull's. Trees are scratched at different heights. The villagers argue about it but stay out of the woods.
- Put the signs together | At least you know where to hit. | While you thought, the signs came closer.
- Crash into the thicket | It is not used to being attacked. | It is used to it.
- Build a strong trap | A good trap. A good beast too.
@wolf_lair Wolves' Lair
Bones at the entrance are sorted by size. More than one beast sleeps inside, each with its own dream.
- Strike first | The biggest did not even get up. | The biggest was not asleep.
- Block the narrow passage | They will come out one by one. | The stone fell loudly.
- Sneak to the far niche | A mail shirt and a pouch of coins. | A rib cracked underfoot.
@huge_tracks Tracks of a Giant
You could lie down in the print. Water has gathered at the bottom, reflecting something tall.
- Climb the ridge and look around | You can see everything. | Everything can see you.
- Walk inside the tracks | Step for step. It took your steps for an echo. | Its stride is longer than your leg.
- Dig a pit in its track | The beast keeps to one road. | It changed its road.
@@ridge
From the ridge you see the swamp, broken trees and a dark back above the fog. An antler shed years ago lies near.
- Blow the antler like a horn | The beast turned to its ancestor's voice and froze. | The beast turned and answered the challenge.
- Study its gait | It limps on the left hind leg.
- Roll a boulder to the ford | The boulder hit it and blocked the ford. | The boulder took you along.
@tusks_of_war Tusks of the Old War
A boar sleeps on rusty shields in a ruined fort. A scrap of your clan's banner is stuck in its back.
- Beat a shield like an alarm | It leapt up blind. | It remembers that sound. And hates it.
- Raise the old portcullis | One pull and it drops. | The chain burst with a crash.
- Pull out the banner | The banner is going home. | It woke halfway through the pull.
@farm_siege Siege of the Farm
A family has locked itself in the cellar. The boar rams the wall again and again, and each time the wall gets thinner.
- Brace the wall with a cart | Its tusks stuck in the boards. | The cart left with the boar.
- Pour boiling water from the roof | Direct hit! | The roof is wet and slippery.
- Step into the yard | It forgot about the wall.
@spear_in_side Spear in the Side
The old bear has carried someone's spear in its side for a year. It comes to the cliffs to rub against the rock.
- Pull out the spear | A roar. Silence. It licked the wound and left. There are gold rings on the shaft. | The spear held, and it felt that.
- Drive it deeper | It weakened. And went mad.
- Wait by the rock | It comes here every day. | Today it came early.
@winter_wanderer Winter Wanderer
Bears sleep in winter. Not this one. It has followed you since morning and is in no hurry.
- Turn and walk at it | For the first time this winter it stepped back. | That is what it wanted.
- Count its steps | It sets one paw down late. Strike there. | You lost count. It did not.
- Scatter traps along your trail | It follows you exactly. And grows angrier with every clang.
@antlers_in_storm Antlers in the Storm
The storm bends the pines. An elk stands on a bare hill, and lightning strikes all around it but never it.
- Attack with the lightning | Flash, thunder, blow. | The lightning chose you.
- Wait out the storm | The sky cleared. It only looks taller.
- Fix a spear among the rocks | It will come to the point itself. | It came from the other side.
@alpha_crossing The Alpha's Crossing
The pack crosses the river. The alpha goes last and counts them. You stand between them.
- Net the ford | The alpha is cut off, but not for long. | It passed under the net.
- Strike in midstream | Chest-deep water keeps it from leaping. | The current hinders you too.
- Let the pack see you | They froze. It accepted the challenge.
@pack_trial Trial of the Pack
Wolves sit in a circle. Nobody growls. The alpha walks along the ring and stops before you.
- Draw your blade | The circle closed. The rules are clear.
- Sit in the circle like a wolf | The pack exchanged looks. | The pack is insulted.
- Look for a gap in the circle | There! And a good spot for a trap. | The gap was bait.
@@circle
The alpha lays a chewed collar before you. The name of a missing hunter is stamped inside.
- Say the name aloud | The alpha howled. The pack parted and gave up the hunter's things. | That name was the pack's enemy.
- Throw the collar at its paws | It recoiled but gathered all its will.
- Ask where the hunter is | The alpha glanced at an old wound. Now you know where to hit. | It did not like the question.
@ghost_ice Ghost on the Ice
A wolf runs across the lake with no reflection. The reflection runs separately, under your feet.
- Follow the reflection | A reflection cannot lie. | The reflection looked at you.
- Break the ice beneath it | The ghost lost its stride. | The ice took you too.
- Lay iron in its path | Iron holds even the dead. It does not like that.
@dead_village Village Without Lights
Doors open, tables set, the dust undisturbed. A transparent wolf sits in the street, waiting for the bell to ring.
- Climb the bell tower | The rope is whole. | The rope was a tail.
- Search the houses | A silver arrow in the smith's house. | You were not welcome in the smith's house.
- Eat the cold supper | Strange, but your strength returned. The host noticed.
@@bell
The bell is covered in frost. It bears the names of all who lived below. The last line is empty.
- Ring the bell | The sound made the wolf solid. | The ringing woke the others.
- Read the names | With each name the wolf grew brighter. With the last it left, and left a gift. | You stumbled on one name.
- Aim from the tower | From here you see its every step.
@lord_grove The Lord's Grove
Oaks grow in a circle here, and a mountain sleeps in the middle. Ribbons with wishes hang on the branches.
- Cut the ribbons | It opened its eyes, bewildered: who dared? | It was not bewildered.
- Tie your own ribbon | The forest answered with warmth. For its lord as well.
- Dig by the roots | The roots wove themselves into a snare. | The roots do not serve you.
@forest_debt Debt to the Forest
People burned this forest. The bear stands in the ashes and looks at the axe on your belt.
- Plant an acorn | It covered the acorn with a paw and left you resin of an ancient tree. | One acorn is not enough.
- Throw the axe at it | The axe sank into its shoulder. | It caught the axe.
- Fell a burnt trunk | The trunk will be your barricade. | It came out before the trunk fell.
@moon_dance Dance of the Moon Fox
A moon in the pond, a moon in the sky and a third moon in the glade. The third one turned its head.
- Go to the one in the water | The ripples showed the way. | The water went dark.
- Leap at the light | Its fur is cold as a spring. | Only light was left in your hands.
- Net the glade | The net glows. The fox already knows.
@@reflection
In the water you stand side by side, though ten paces part you on the shore. The fox's reflection offers a paw.
- Seize the reflection | It cried out on the shore. | The reflection seized you.
- Close your eyes and listen | It does have footsteps after all. | The silence lied.
- Offer your hand | The paw is warm. In the morning a moon mark remained on your palm.
@elder_wakes Older Than the Trail
The cave is breathing. You have walked on moss for a while, and suddenly you know: this is not the floor.
- Strike where the heart beats | Its whole body shuddered. | There were two hearts.
- Reach the light ahead | The light was its eye. Now you know where the head is. | The light blinked.
- Bring down the vault | Stone pinned it and opened an old hoard. | The vault fell on you both.
@black_fang_gorge Black Fang Gorge
The sun never reaches here. Notches mark the walls, each left by a hunter. The last is unfinished.
- Go without a light | It did not expect an equal in the dark. | It is at home. You are not.
- Finish the notch | The scraping lured it under your blade. | The scraping enraged it.
- Push rocks from above | The gorge is narrow. No dodging. | The ledge went with the rocks.
@king_of_wolves King of Wolves
A throne of antlers stands on the summit. Packs of seven forests lie below. The King rises, and the snow stops falling.
- Climb to the throne | Not one wolf stirred. This is between you two.
- Speak your name and clan | The King listens. | The name sounded like a challenge.
- Go around by the ridge | You came out behind the throne and set a trap in time. | The ridge was guarded.
@@throne
The King lays a paw on the empty place beside the throne. A human sat there once.
- Bow as an equal | The King remembers the old pact. It pays tribute and lets you go. | There are no equals.
- Sit in the empty place | The pack gasped, the King froze. | The place was taken.
- Refuse and draw your blade | An honest answer. It fights at full strength, but you see every step.
@!bolts
The beast bolts! The bushes close behind it, and you have a few moments.
- Cut across the ravine | You met nose to nose. | The ravine was deeper than you thought.
- Run steady and save your breath | It tired first. | You fell behind, but the trail remains.
- Follow at a walk | No hurry. It pulled ahead but is not gone.
@!second_predator
You are not alone on this trail. Another predator steps out and looks from the beast to you.
- Fight them both | Two prizes beat one, if you live.
- Let them clash | They mauled each other. One left. | They came to terms without you.
- Drive the stranger off with fire | The stranger left grumbling. | The fire scared your beast too.
@!stronger
The tracks are suddenly deeper. This beast is bigger than you thought. Much bigger.
- Accept the challenge | Big beast, big prize.
- Look for its weakness | An old scar on its side. It guards that spot. | No weakness found. But it found you.
- Back off in time | Sometimes wisdom outweighs loot.
@!rare_tracks
Another trail runs beside the common one: thin, strange, dusted with silver. You have never seen its like.
- Turn onto the rare trail | The legends are true. It is here. | The trail ended at the water.
- Stay on your own beast | A bird in the hand.
- Gather the silver dust | A valuable find, and a steadier hand. | While you gathered, the beast moved on.
@!weather_turns
The sky darkens in a minute. The first gusts bend the treetops.
- Shelter under a rock | The cloud passed. The beast wasted no time either.
- Move under cover of the storm | Thunder hides your steps. | A branch hit your shoulder.
- Pull up your hood | A storm, then.
@!ambush
The birds fell silent. Too late, you realise why.
- Step into it | It flew past you. | Claws raked your shoulder.
- Roll and take aim | You see better from the ground. | A root caught your ribs.
- Sacrifice your cloak | The cloak is torn, but its paw and your snare are in it.
@!den
A lair under the roots. Empty, warm, the bedding still pressed.
- Search the lair | Something uneaten lies in the corner. | The owner returned.
- Hide inside | It came in and did not notice. | It sniffed and did not come in.
- Rig the entrance | The owner will be back.
@!glint
Something glints in a hollow. The beast is near but looking the other way.
- Grab it quickly | It took three seconds. | Those were eyes.
- Stay focused | Patience is a weapon too.
- Toss the shiny thing at its feet | It stared at it, and you at the beast. | The hollow pinched your fingers.
@!old_snare
A rusty trap in the grass bears the mark of a hunter nobody has heard from in years.
- Repair it | It will still serve. | It went off on your palm.
- Study the tracks around it | The beast was caught here once and favours a paw.
- Set it right before the beast | Just in time! | The clang carries far.
@!ravens
Ravens circle one spot and shout as if arguing.
- Approach under their noise | Their cries cover your steps. | They were crying about you.
- Ignore them | Let them argue.
- Scare them and check the spot | Someone's old kill under the leaves. | The flock rose, and the beast looked up.
@!cubs
A cub rolls out of the grass, then another. They do not fear you. Their mother is far, but already running.
- Leave before she comes | You heard her licking them.
- Stay | She will not forgive. But she will not leave quickly either.
- Put the sun behind you | She squints. | She came from the other side.
@!lost_hunter
A pale hunter with a bandaged leg sits by a tree and holds out a flask.
- Help them to the path | You lost time, but it is a good flask.
- Ask about the beast | "It strikes from the right. Take my trap." | They spoke too loudly.
- Mark the spot and move on | They will be found by the smoke.
@!thin_ice
The ice darkens and sings underfoot. The beast froze: it hears it too.
- Stamp | The crack ran toward it. | The crack ran toward you.
- Step back to shore | Dry feet are worth more.
- Freeze a snare at the edge | It sets quickly. | Your fingers set faster.
@!fallen_pine
An old pine hangs on by one root. A single push and it will lie across the trail.
- Push | A crash, needles, the beast is cut off. | The root was weaker than it looked.
- Climb the trunk | You see everything from above. | It sees you too and went deeper.
- Walk past | Let it stand.
@!spring
A warm spring rises among the stones. Elders call such places wolf tears.
- Drink and rest | The pain is gone. So is some of your lead.
- Wash and listen | You hear steps in the murmur. | The water was too loud.
- Set a snare by the water | Everyone comes here.
@!echo
Your step returns as an echo. Then the echo takes one step too many.
- Shout and attack | It ran from the echo straight to you. | It knows this echo better.
- Stay silent and count | Nine steps. Eight. Seven. | The echo fell silent with you.
- Taunt the echo | It is furious and does not watch its feet.
`};
