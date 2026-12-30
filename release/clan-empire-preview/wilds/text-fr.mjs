export default {
animals:{
 hare:["Lièvre gris","Il file en zigzag, les oreilles couchées. Plus dur à attraper qu’à battre."],
 red_fox:["Renard roux","Il regarde d’un côté et mord de l’autre. Ne crois jamais son premier geste."],
 deer:["Cerf des bois","Il te garde à l’œil, prêt à bondir. Ses bois sont pointus."],
 raccoon:["Raton laveur","De petites pattes vives fouillent déjà ton sac."],
 badger:["Blaireau","Bas et têtu. Son cuir épais encaisse les coups."],
 forest_wolf:["Loup des bois","Il tourne sans arrêt et mord par rafales."],
 wild_boar:["Sanglier","Il gratte le sol. Il ne court que tout droit, et que vers toi."],
 lynx:["Lynx","Il disparaît dans les branches et tombe d’en haut."],
 elk:["Élan","Immense et nerveux. Une seule ruade te mettra à terre."],
 brown_bear:["Ours brun","Lent. Mais un coup de sa patte en vaut cinq des autres."],
 white_wolf:["Loup blanc","Il se fond dans la neige. Seul son regard le trahit."],
 black_wolf:["Loup noir","Il déchire, recule et attend que tu faiblisses."],
 silver_fox:["Renard argenté","Son poil brille, ses yeux rient. Il a déjà une issue."],
 white_lynx:["Lynx blanc","Il bondit sans un bruit. Seule la neige gelée craque."],
 tusked_boar:["Vieux solitaire","Des lances brisées sortent de son dos. Il ne l’a pas remarqué."],
 old_bear:["Vieil ours","Museau gris, oreille déchirée. Son rugissement glace le sang."],
 giant_elk:["Élan géant","Des bois larges comme un portail. Le sol tremble sous ses sabots."],
 pack_alpha:["Alpha de la meute","Il n’attaque jamais seul quand il peut appeler les siens."],
 ghost_wolf:["Loup fantôme","Ta lame traverse la brume. Saisis l’instant où il prend corps."],
 bear_lord:["Ours, seigneur de la forêt","Les arbres s’inclinent quand il se lève."],
 moon_fox:["Renard lunaire","La lune referme ses plaies et t’aveugle."],
 elder_beast:["Bête ancienne de la forêt","De la mousse sur le dos, de la pierre sous le cuir. Elle est plus vieille que ce sentier."],
 black_fang:["Croc noir","Il bouge comme une ombre. Ses plaies se referment lentement."],
 wolf_king:["Roi des loups","Il ordonne, et la forêt hurle en réponse."]
},
unknown:["Bête inconnue","Tu entends un souffle sans voir à qui il est."],
places:{forest:"Forêt",meadow:"Prairie",thicket:"Fourré",stream:"Ruisseau",swamp:"Marais",rocks:"Falaises",cave:"Grotte",hut:"Cabane abandonnée",oak:"Vieux chêne",lake:"Lac",burnt:"Forêt brûlée",ruins:"Ruines",snow:"Champ de neige"},
weather:{clear:"Ciel clair",rain:"Pluie",fog:"Brouillard",wind:"Vent",snow:"Neige",storm:"Orage"},
night:"Nuit",
conditions:{normal:"",young:"Jeune",wounded:"Bête blessée et furieuse",hungry:"Bête affamée",huge:"Taille inhabituelle"},
danger:["Chasse ordinaire","Chasse dangereuse","Chasse rare","Chasse d’élite","Chasse légendaire"],
moves:{
 strike:["Frapper","Sûr, mais sans protection"],power:["Coup puissant","Dégâts presque ×2, rate souvent, te laisse à découvert"],
 guard:["Garde et riposte","Absorbe les dégâts et punit une charge. Inutile contre les ruses"],dodge:["Esquiver","Peut éviter tous les dégâts, mais tu n’attaques pas"],
 aim:["Viser","Le coup suivant est sûr et 60% plus fort. Révèle les feintes"],trap:["Piège","Arrête une charge ou une fuite et met la bête à découvert"],retreat:["Retraite","Partir sans butin. L’énergie n’est pas rendue"]},
intents:{
 bite:["Elle montre les dents, prête à mordre.","morsure"],swipe:["Elle lève la patte pour frapper.","coup de patte"],flurry:["Elle se ramasse : une rafale de morsures arrive !","rafale de morsures"],
 charge:["Elle baisse la tête et prend de la vitesse. Charge !","charge"],rise:["Elle se dresse lentement sur ses pattes arrière. Le prochain coup sera terrible.","se dresse"],crush:["Elle s’abat de tout son poids ! La garde ne tiendra pas, écarte-toi.","coup écrasant"],
 feint:["Une feinte ! La garde n’aidera pas ici.","feinte"],flee:["Elle cherche une issue !","tente de fuir"],zigzag:["Elle file de tous côtés. Difficile à toucher.","zigzague"],circle:["Elle tourne et choisit son moment.","tourne"],
 vanish:["Elle disparaît. Elle va bondir !","se met en embuscade"],pounce:["Elle te bondit dessus depuis sa cachette !","bond"],howl:["Elle hurle et s’emplit de rage.","hurlement"],call:["Elle appelle à l’aide d’un cri bref.","appel à la meute"],decree:["Le Roi lève le museau. La meute entend l’ordre.","ordre à la meute"],
 bristle:["Elle se hérisse et te présente son cuir épais.","se hérisse"],burrow:["Elle s’enfonce dans la terre pour souffler.","se cache dans son terrier"],gore:["Elle prépare un coup qui déchire. La plaie saignera.","coup déchirant"],kick:["Elle se tourne pour ruer.","ruade"],
 steal:["Elle tend la patte vers ton butin !","vol"],phase:["Elle se dissout en brume et frappe de l’intérieur.","coup depuis la brume"],moon:["Elle se baigne dans la lune et ses plaies se referment.","soin lunaire"],shade:["Elle glisse au ras du sol comme une ombre.","coup depuis l’ombre"],
 roar:["Elle prend son souffle pour rugir !","rugissement"],rampage:["Elle brise tout autour d’elle !","fureur"],quake:["Elle martèle le sol. Difficile de rester debout.","choc au sol"],
 rest:["Elle respire lourdement. Attaque maintenant !","reprend son souffle"],stagger:["Elle a perdu l’équilibre. Frappe !","à découvert"],snared:["Elle se débat dans le piège. Frappe !","dans le piège"]},
noIntent:"La lumière t’aveugle : tu ne vois pas ce que fait la bête.",
notes:{miss:"Raté : la bête s’est dérobée.",fooled:"La bête a contourné ta garde.",counter:"Tu as reçu l’attaque par une riposte !",dodged:"Tu as fait un écart à temps.",caught:"L’esquive a échoué.",spotted:"Tu as repéré l’embuscade. Le bond est manqué !",snared:"Le piège s’est refermé !",trap_missed:"La bête a évité le piège.",aimed:"Coup parfait !",cut_off:"Ton coup lui a coupé la fuite.",running:"La bête prend de l’avance !",bleeding:"La plaie saigne.",bled:"Tu saignes encore.",staggered:"Le choc t’étourdit : ton prochain coup sera plus faible.",robbed:"La bête a volé une partie du butin !",blinded:"La lumière t’aveugle.",healed:"Les plaies de la bête se sont refermées.",enraged:"La bête devient plus féroce.",helper:"Un deuxième prédateur rejoint la bête !",helper_bite:"Le deuxième prédateur mord de côté.",helper_gone:"Le deuxième prédateur a reculé.",second_wave:"Une autre bête surgit du fourré !"},
effects:{open:"Bête à découvert au premier tour",aim:"Le premier coup sera sûr",trap:"+1 piège",weak:"Bête affaiblie",strong:"Bête plus solide",fury:"Bête furieuse",loot:"Meilleur butin",far:"Bête plus près de fuir",ambush:"La bête frappe la première",hurt:"Tu as une blessure",heal:"Forces retrouvées",swap:"C’est une bête rare !",duo:"Un deuxième prédateur est proche",clear:"Le ciel s’est dégagé",storm:"Un orage commence",peace:"",lost:""},
outcomes:{win:["Chasse réussie","La bête est tombée. Un instant, la forêt se tait."],loss:["Défaite","Tu tombes. Les pisteurs suivent tes traces et te portent au camp."],timeout:["Tombée de la nuit","Tes forces sont à bout et la bête tient encore. Elle s’éloigne dans le noir."],lost:["Piste perdue","La bête s’est échappée, laissant de l’herbe couchée et une leçon."],retreat:["Tu bats en retraite","Aujourd’hui la forêt est plus forte. Tu repars en vie."],spared:["Une fin paisible","Tu pars sans verser de sang. Qui chasse vraiment sait quand baisser la lame."],left:["Retour","Tu quittes le sentier et rentres au camp."]},
ui:{title:"Chasse sauvage",rank:"Rang de chasseur",xp:"Exp. de chasseur",species:"Bêtes étudiées",find:"Chercher une piste",level:"Niv.",needRank:"rang",energy:"⚡",supplies:"Réserves",meat:"Viande",claw:"Griffe",trophy:"Trophée",cook:"Rôtir 5 viandes : +35% de santé",trade:"Échanger un trophée contre de l’or",cooked:"Tu as mangé près du feu. Santé",traded:"L’ancien a pris le trophée. Or",turn:"Tour",you:"Toi",beast:"Bête",bait:"Poser un appât : 1 viande, +20% de chance",leaveFree:"Rentrer en dépensant 2 ⚡",leave:"Abandonner la piste",traps:"Pièges",claws:"griffes",chase:"Poursuite",flags:{aimed:"🎯 Visée prête",bleed:"🩸 Saignement",stag:"💫 Étourdissement",blind:"🌙 Aveuglement",helper:"🐺 Deuxième prédateur proche"},dealt:"Dégâts",received:"Reçus",hunterXp:"exp. de chasseur",rankUp:"Nouveau rang de chasseur",first:"Nouvelle bête dans ton livre du chasseur !",loot:"Équipement trouvé",gold:"Or",xpShort:"Exp.",hint:"Choisis une difficulté. La bête, le lieu et le temps viennent au hasard.",loading:"Lecture des traces…",stale:"La chasse continue",materialsNeeded:"Pas assez de réserves",log:"Journal du combat",youDid:"Toi",beastDid:"Bête"},
stories:`
@hare_frost Un lièvre sur le givre
Le givre du matin garde chaque bond. Les traces font des boucles et finissent à un buisson où tremble une seule brindille.
- Contourner le buisson contre le vent | Le lièvre ne te sent pas. Il est assis bien en vue. | La glace a craqué sous ton pied. Deux oreilles se sont dressées.
- Taper des mains pour le lever | Il a sauté droit sous ta lame. | La boule grise avait passé la colline avant l’écho.
- Poser un collet sur son chemin | Le collet est prêt, mais le lièvre se méfie.
@hare_moonfield Danse au clair de lune
La pleine lune inonde le champ. Des lièvres tournent debout sur leurs pattes, comme pour une vieille fête.
- Ramper plus près | Te voilà dans la ronde. Personne n’a cessé de danser. | La danse a hésité. Tous se sont figés.
- Foncer au milieu | L’un a trébuché sur l’autre. | Le champ s’est vidé en un souffle.
- Regarder jusqu’au bout | La lune s’est couchée. Tu as rapporté le silence chez toi.
@@ring
Un vieux lièvre à la tache blanche est assis au centre. Une boucle d’oreille perdue brille près de ses pattes.
- Saisir la boucle et le lièvre | La boucle dans un poing, un lièvre qui rue dans l’autre. | Il t’a mordu le doigt et s’est envolé.
- Saluer et reculer | Le vieux lièvre a hoché la tête. Ta fatigue s’est levée.
- Choisir celui du bord | Il a hésité, et tu as visé. | Celui du bord était le plus rapide.
@fox_tallgrass Le renard des hautes herbes
L’herbe monte à la taille. Une queue rousse passe à gauche, puis à droite, comme s’il y avait deux renards.
- Guetter où les grillons se taisent | Le silence l’a trahi. | Les grillons se sont tus autour de toi.
- Lancer une pierre de côté | Il s’est tourné vers le bruit. | Le renard a vu le geste et t’a sauté dessus.
- Tasser un sentier et attendre | Les renards aiment les chemins faciles. Le piège est posé. | Il est resté un moment près de toi, puis a pris une autre route.
@fox_henhouse Le voleur de la nuit
Depuis trois nuits, des poules disparaissent chez la veuve Marthe. Sous le mur de la grange, un terrier frais et du poil roux.
- Attendre près du terrier | Le renard est sorti une poule entre les dents et s’est coincé. | Il a senti ton odeur et il est parti par le toit.
- Suivre les plumes | Les plumes ont mené à une vieille cour. | Les plumes avaient été semées exprès.
- Réparer le mur et partir | Marthe a apporté une tourte. Le renard a jeûné.
@@yard
Un renard est assis près d’un puits à sec. Trois petits couinent derrière lui. Il ne fuit pas.
- Lui couper la route du puits | Le voilà acculé au mur. | Ses dents se sont refermées sur ton poignet.
- Attendre qu’il s’éloigne des petits | Le renard a fait trois pas en avant. | Il a su t’attirer plus loin.
- Le défier | Une mère se bat deux fois plus fort, mais son butin est caché près du puits.
@fox_trickster Le renard qui rit
Tes propres traces d’hier sont bien alignées sous le vieux chêne. Quelqu’un a marché dans chacune d’elles.
- Marcher à reculons | Ruse contre ruse. Il n’y comprenait plus rien. | Il n’attendait que ça.
- S’allonger et faire semblant de dormir | Un nez mouillé a touché ta joue. | Tu as ouvert les yeux. Ta bourse vide était à côté de toi.
- Tracer une fausse piste | Le renard la suit, et tu suis le renard. | Deux fausses pistes se sont mêlées. Plus aucune vraie ne reste.
@@stump
Trois choses sont posées sur une souche : un gant, une arête et une pièce. Le renard, à l’écart, attend de voir ton choix.
- Prendre le gant | Il était trop occupé à regarder ta main. | Le gant était attaché à la branche au-dessus de toi.
- Prendre l’arête | Elle fait un bon crochet pour un piège. | Le renard s’est vexé pour son dîner.
- Prendre la pièce | Il a soufflé et s’est approché plus qu’il ne fallait. | La pièce a roulé au loin, et le renard avec elle.
@deer_dawn L’aube au bord du lac
La brume monte de l’eau. Un cerf boit, et les ronds de ses lèvres viennent jusqu’à tes bottes.
- Avancer pendant qu’il boit | Un pas par gorgée. Il n’a jamais levé la tête. | Il a levé la tête un demi-pas trop tôt.
- Nager sous l’eau | Tu surgis juste à côté. Le cerf est pris dans la vase. | Le froid t’a coupé le souffle. La rive est vide.
- Barrer le sentier | La seule issue est fermée. | Il a trouvé un gué.
@deer_rain Chasse sous la pluie
L’averse efface les traces sous tes yeux. Quelque part devant, des branches craquent.
- Se presser tant que la piste vit | La dernière empreinte n’est pas encore noyée. Le voilà ! | L’eau a mangé la piste près du ravin.
- Attendre sous un sapin | La pluie a cessé, mais le cerf est loin devant.
- Couper par le ravin | Te voici juste devant lui. | L’argile a glissé sous toi.
@deer_wounded La bête blessée
Le sang sur la fougère est encore chaud. Un cerf est couché dans les broussailles, la flèche d’un autre dans le flanc. Des yeux affamés guettent dans le noir.
- Retirer la flèche | Il s’est levé, est resté un moment près de toi, puis est parti. La pointe est un travail ancien. | Il a sursauté, et la flèche s’est brisée.
- Finir le travail d’un autre | Même faible, une bête se bat.
- Attendre celui qui guette | Le prédateur est venu chercher sa proie. Ils sont deux maintenant. | Il a eu plus de patience que toi.
@raccoon_camp Un invité près du feu
Un froissement te réveille. Une queue rayée dépasse de ton sac.
- Attraper la queue | Je te tiens ! | Le sac t’est tombé sur la tête.
- Refermer doucement le sac | Le sac fait un excellent piège. | Il est parti avec le nœud.
- Partager un biscuit | Il a lavé le biscuit dans une flaque, l’a mangé et s’en est allé.
@raccoon_mill Le maître du vieux moulin
Le moulin est vide depuis vingt ans, pourtant la meule tourne la nuit. De petites traces, comme des mains d’enfant, traversent la farine.
- Monter l’escalier | Les marches ont tenu. | Les vers avaient mangé la troisième marche.
- Arrêter la meule | Silence. En haut, quelqu’un a éternué de surprise. | La pierre a tressauté et prévenu son maître.
- Répandre de la farine devant la porte | Maintenant, chacun de ses pas se voit. | La farine t’est montée au nez.
@@loft
Au grenier, un nid d’objets volés : cuillères, boutons, une médaille. Le maître se tient sur une poutre, une fourchette dans la patte.
- Tendre la main vers la médaille | La médaille est à toi, et le raton furieux est tombé de la poutre. | La fourchette piquait.
- Boucher la fenêtre avec un sac | Il n’a plus d’autre issue.
- Secouer la poutre | Il est tombé dans un sac de farine. | La poutre a balancé des deux côtés.
@badger_sett La ville des blaireaux
Des dizaines de terriers sous les racines. Chacun sent l’humide, et dans chacun quelqu’un grogne. Il n’est pas seul.
- Enfumer l’entrée principale | Le maître est sorti en toussant. | La fumée est venue vers toi.
- Couvrir la porte de derrière | Un filet attend près du terrier. | Le blaireau a creusé une troisième sortie, juste sous toi.
- Déterrer le garde-manger | Le garde-manger est plein, et le maître y habite.
@badger_path Dispute sur un sentier étroit
Au-dessus du vide, le sentier est large comme une main. Un blaireau vient vers toi. Aucun de vous ne sait marcher à reculons.
- Ne pas céder | Il a baissé la tête. Toi aussi.
- Se coller au rocher et le laisser passer | Le blaireau est passé en marmonnant une sorte de merci. | Il a cru que tu te cachais et s’est enhardi.
- L’enjamber | Tu as maintenant du sol ferme derrière toi. | Il a levé la tête au pire moment.
@stream_rustle Un bruit au gué
Il y a quelque chose dans les roseaux. Un clapotis, un reniflement, le silence. Encore un clapotis. Grand ou petit, impossible à dire.
- Observer l’eau | Une forme est passée dans le reflet. | Le reflet te regardait droit dans les yeux.
- Traverser plus haut | Tu surgis par-derrière. | Les pierres glissent. Le plouf l’a effrayé.
- Tendre une corde et faire du bruit | Il a foncé sur toi, mais la corde est prête.
@wolf_trail Traces de loup
Les traces filent droit comme un fil. Cent pas plus loin, il y en a deux fois plus.
- Marcher à côté de la piste | La piste a mené à un pin isolé. | Le loup faisait pareil, mais derrière toi.
- Couper vers l’eau | Tu l’as devancé. | Une couche refroidit déjà au bord de l’eau.
- Laisser un collet sur la piste | Il reviendra sur ses propres traces. | Il est revenu avant que tu fasses le nœud.
@@pine
Un sac de messager déchiré est posé sous le pin. La lettre est entière, le sceau brisé. Le loup est proche : les aiguilles bougent encore.
- Foncer là où les aiguilles bougent | Tu l’as surpris. | C’était un écureuil. Le loup était à gauche.
- Lire la lettre à voix haute | « Il déteste la voix humaine. » Le messager avait raison.
- Fouiller le sac | Un piège et quelques pièces. | Un loup a surgi de derrière.
@stream_hunter Le prédateur du ruisseau
Le brouillard couvre l’eau. Sur une pierre mouillée, une empreinte de patte se remplit d’eau à l’instant même.
- Se figer et écouter | Un souffle à droite, à cinq pas. | Un souffle sur ta nuque.
- Courir sur les pierres | Il t’attendait sur l’autre rive. | Une pierre a roulé.
- Attendre que le brouillard se lève | Le brouillard s’est levé. La bête aussi s’est reposée.
@wolf_howl Des hurlements dans les arbres
Un hurlement à gauche. Un hurlement à droite. Ils se parlent, et c’est de toi.
- Aller vers la voix la plus proche | Il ne s’attendait pas à voir sa proie venir seule. | La voix proche s’est tue juste derrière toi.
- Allumer un feu et poser des pièges | Les pièges sont posés. Toute la forêt voit le feu.
- Hurler en réponse | L’un s’est trompé et a répondu. Tu sais où il est. | Ils ont tous répondu.
@wolf_bridge Le loup du pont
Un pont de corde grince au-dessus de l’eau noire. Un loup se tient au milieu et ne cédera pas.
- Aller à sa rencontre | Les planches gémissent sous deux prédateurs.
- Faire balancer le pont | Le loup est suspendu aux cordes. | Toi aussi.
- Couper une corde et reculer | La planche se pliera sous lui comme un piège. | Il a sauté le premier.
@boar_brush Un sanglier dans les fourrés
Les fourrés craquent comme une charrette sur des pierres. On ne voit que de jeunes arbres qui tombent. Ils tombent vers toi.
- Grimper à un arbre et sauter | Droit sur son dos ! | L’arbre est tombé aussi.
- Planter des pieux sur son chemin | Les pieux tiennent bon. | Il les a couchés et a retenu qui les avait plantés.
- Lancer une lance vers le bruit | La lance a trouvé son flanc. | La réponse est venue plus vite que la lance.
@boar_field La récolte perdue
Un sanglier piétine le champ. À l’aube, il ne restera pas un grain. Un vieil homme te tend une fourche sans un mot.
- Le pousser dans le fossé | Il s’est enfoncé jusqu’au ventre. | Le fossé était peu profond et le sanglier susceptible.
- Se placer devant les dernières gerbes | Il n’ira pas plus loin.
- Mettre le feu au chaume | Le feu a roussi ses soies. | Le vent avait d’autres projets.
@boar_mud Le roi de la boue
Une colline respire au milieu du marais. Puis la colline ouvre un petit œil méchant.
- Sauter de motte en motte | Elles tiennent, et il lui faut du temps pour sortir. | L’une des mottes n’en était pas une.
- Attendre que la boue sèche | Le ciel s’est dégagé. La croûte craque sur son cuir et le rend fou.
- Jeter des glands au bord | Il tend le museau vers les glands et ne te voit pas. | Il aime moins les glands que la bagarre.
@lynx_oak Embuscade au vieux chêne
Le chêne est plus large qu’une maison. Des entailles fraîches marquent l’écorce au-dessus de ta tête. Les oiseaux se taisent. Il y a une embuscade ici. Celle de qui ?
- Lever les yeux | Deux yeux jaunes. Vos regards se croisent, mais tu t’y attendais. | Trop tard.
- Passer par la gauche | Le bout d’une queue pend d’une branche. | Il est descendu par la droite.
- Servir d’appât | Tu attends sous la branche, un piège armé près de toi.
@lynx_cliff Une ombre sur la falaise
Un lynx a emporté l’amulette d’un chasseur en haut du rocher. Elle brille sur une corniche, et le lynx, à côté, plisse les yeux.
- Escalader la paroi | L’amulette en main, le lynx acculé au bord. | Tes doigts ont glissé.
- Poser un piège sur la descente | Il n’y a qu’un chemin pour descendre. | Pour un lynx, il y en a toujours deux.
- Monter par l’autre côté | Un sentier de chèvres menait au sommet. | Le sentier de chèvres était à lui.
@@ledge
La corniche est étroite. Derrière le lynx, un nid de petits endormis. L’amulette est entre vous.
- Marcher sur le bord de son ombre | Il a fait un écart et montré son flanc. | La pierre s’est fendue sous toi.
- Laisser l’amulette aux petits | Ils jouent déjà avec. Tu redescends le cœur léger.
- Accrocher l’amulette avec un bâton | Elle est à toi ! Et la position est bonne. | Il a pris l’amulette et le bâton.
@elk_lake Le géant des hauts-fonds
Un élan se tient dans l’eau jusqu’au poitrail. Des herbes pendent de ses bois comme la barbe d’un esprit des eaux.
- S’approcher sur un tronc | Un simple tronc. Il ne regarde pas. | Un tronc ne remonte pas le courant.
- Crier depuis la rive | Il s’est élancé et s’est embourbé. | Il s’est élancé sur toi.
- Tendre une corde entre les pins | Il n’y a pas d’autre passage vers les bois. | Il est sorti sur l’autre rive.
@elk_road Le maître de la route
Un élan barre la route, toute une caravane coincée derrière lui. Le cocher supplie, les chevaux tremblent.
- L’attirer avec du sel | L’élan a léché le sel dans ta main et s’en est allé. | Il a aimé le sel, toi non.
- Se placer entre lui et les chevaux | Maintenant, il ne voit que toi.
- Faire claquer un fouet près de ses sabots | Il a perdu le pas. | Il a eu le fouet. Tu as eu le sabot.
@bear_hut L’ours de la cabane abandonnée
La porte tient à un seul gond. Quelqu’un de grand casse la vaisselle. Étrangement, la cheminée fume.
- Regarder par la fenêtre | Il te tourne le dos. | Il regardait par la même fenêtre.
- Bloquer la porte avec un tronc | Coincé dans l’entrée ! | Il est sorti par le mur.
- Jeter une pomme de pin dans la cheminée | Une toux, un rugissement, et le voilà dehors. | Il a compris que ça venait de toi. C’était vrai.
@@window
L’ours mange du miel dans un pot. Une carte marquée d’une croix est sur la table, un fusil cassé pend près du poêle.
- Voler la carte | La croix marque un pin brisé. Il y avait une cachette. | Le pot est tombé. Vos regards se sont croisés.
- Armer le vieux piège près de la porte | Le piège est rouillé mais méchant. Le miel a donné des forces à l’ours.
- Faire tomber l’étagère | Le pot en fonte a atterri où il fallait. | L’étagère était aussi au-dessus de toi.
@bear_den La tanière de l’ours
Près des racines, la neige a fondu et sent la bête. De la vapeur sort de la tanière : dedans, dehors, un très long dedans.
- Frapper pendant qu’il dort | La moitié du combat est faite. | Il ne dormait pas.
- Barrer la sortie avec des branches | Il ne sortira pas tout de suite. | Les branches l’ont réveillé trop tôt.
- Partir sur la pointe des pieds | Un ronflement derrière toi. Un bon matin pour vous deux.
@bear_honey La guerre du miel
Un ours brise un arbre creux, les abeilles brisent l’ours. Tout le monde est très occupé et très en colère.
- Attaquer avec les abeilles | D’excellentes alliées. | Les abeilles se moquent de savoir qui est avec qui.
- Prendre le rayon tombé et partir | Personne n’a rien vu. Le rayon est lourd. | Tout le monde a vu.
- Poser un piège près du chêne | Le piège est prêt, et sa rage grandit.
@night_hunt Chasse de nuit
Pas de lune. La lanterne éclaire un cercle de trois pas, et quelque chose marche au bord.
- Éteindre la lanterne | Tes yeux se sont habitués. Il fait noir pour vous deux. | Il fait noir pour toi seul.
- Nourrir le feu jusqu’à l’aube | Enfin la lumière. Il a attendu avec toi.
- Jeter la lanterne dans les buissons | Le feu l’a fait sortir, et il y avait une cachette sous le buisson. | Les buissons sont secs. Très secs.
@white_shadow L’ombre blanche
La neige tombe comme un mur. Tu as passé deux congères. La troisième a cligné des yeux.
- Faire comme si de rien n’était | Tu approches de côté. Il croit encore à sa cachette. | Il jouait mieux la comédie.
- Jeter une poignée de cendre | Du noir sur du blanc. Plus de cachette. | La cendre est retombée. Le loup est loin.
- S’allonger dans la neige à côté | Deux congères attendent. L’une d’elles a un piège. | Il y avait trois congères.
@wolf_and_raven Le loup et le corbeau
Un corbeau vole de pierre en pierre et se retourne. Les anciens disent qu’il mène le loup à la proie. Ou la proie au loup.
- Suivre le corbeau | Il t’a mené à un cerf mort. | Il t’a mené au loup.
- Chasser le corbeau | Le loup a perdu son guide et il est furieux.
- Trouver le loup sans aide | Le voilà, il regarde l’oiseau. | Les pierres ont glissé sous tes pieds.
@@kill
Le loup blanc est au-dessus de la carcasse. Il est maigre. Le corbeau se pose sur ton épaule et attend.
- Lui laisser sa proie | Le loup a baissé la tête. Le corbeau a laissé tomber une plume à tes pieds.
- Prendre la carcasse de force | Tu l’as surpris la gueule pleine. | Les affamés ne partagent pas.
- Poser un piège et reculer | Il reviendra finir. | Il a emporté toute la carcasse.
@embers_and_fur Cendre et fourrure
La forêt a brûlé il y a une semaine, mais les braises chuchotent encore sous les pieds. Un loup marche ici, noir comme les troncs.
- Renverser un tronc brûlé | De la suie, des étincelles, et un loup à découvert. | Le tronc est tombé du mauvais côté.
- Chercher où la cendre ne se pose pas | Là où il respire. | Il respirait dans ton dos.
- Creuser une fosse dans la cendre | La fosse est invisible. Le vent porte ton odeur au loup.
@chapel_guard Le gardien de la chapelle
Chaque nuit, un loup noir se couche près d’un autel brisé. Des cierges brûlent devant lui, et personne ne les allume.
- Allumer un nouveau cierge | Le loup est rentré dans l’ombre. Un présent est resté sur l’autel. | Le cierge s’est éteint. Mauvais signe.
- Entrer par la brèche | Il surveillait la porte. | Il surveillait la brèche.
- Descendre sous l’autel | Les marches sont solides. | La dernière marche manque.
@@crypt
En bas, la tombe d’un chasseur. Un loup endormi aux pieds de son maître est sculpté sur la dalle. Des griffes raclent au-dessus.
- Prendre la dague sur la dalle | Le vieil acier se souvient d’une main. | Le gardien est déjà dans l’escalier.
- Prier près de la dalle | Tu respires mieux. Le loup a grogné de jalousie.
- Barrer l’escalier d’une chaîne | Il ne peut venir que par là, et tu l’attends. | La chaîne a cédé au premier maillon.
@silver_on_ice De l’argent sur la glace
La glace est claire, l’eau noire dessous. Un renard argenté la traverse sans laisser de traces.
- Glisser derrière lui sur le ventre | Tu as glissé sans bruit, comme un poisson. | La glace a craqué. L’eau est très froide.
- Attendre sur la rive | Il viendra vers les roseaux. | Il est allé vers d’autres roseaux.
- Percer la glace sur son chemin | Il marchera sur la partie mince. | Il a regardé le trou, puis toi, et s’en est allé.
@furrier_order La commande du fourreur
« Une peau sans un seul trou, avant le coucher du soleil. » Le fourreur paie bien, mais le soleil touche déjà les sapins.
- Choisir une lame fine | Un coup sûr en vaut dix. | Pendant ton choix, il a gagné la lisière.
- Le pousser dans une impasse | Le fourré s’est refermé derrière lui. | L’impasse n’était pas la sienne.
- Poser un collet souple | Il épargne la fourrure mais tient moins bien.
@lynx_blizzard Des griffes dans la tempête
Tu ne vois plus tes mains. La corde du camp se tend. Quelqu’un tire à l’autre bout.
- Tirer en retour | Quelque chose est tombé là-bas. | Quelque chose a bondi là-bas.
- S’enterrer dans la neige et attendre | La tempête est passée. Des traces mènent aux bois.
- Attacher la corde et contourner | Le lynx joue avec la corde comme un chaton. | Il a lâché la corde il y a une minute.
@lynx_roots La maison sous les racines
Un sapin déraciné et un trou noir dessous. Ça sent le lait et le sang.
- Ne pas déranger | Des yeux te suivaient depuis le noir. La route a été facile ensuite.
- Boucher le trou | Une seule sortie, et elle est à toi. | Il était dehors.
- Regarder à l’intérieur | Tes yeux se sont faits au noir. | Le noir a bondi.
@@cubs
Trois petits blancs se serrent contre une vieille peau de loup. À côté, un bracelet comme on en porte dans ton clan.
- Prendre le bracelet et partir | La mère est à l’entrée. Elle s’est écartée pour te laisser passer. | Elle ne s’est pas écartée.
- Prendre la peau | La peau a de la valeur. Le rugissement derrière toi aussi.
- Attendre la mère | La voilà, dans la lumière du trou. | Elle sait attendre plus longtemps.
@unknown_predator Prédateur inconnu
Des traces griffues, mais profondes comme celles d’un taureau. Les arbres sont griffés à des hauteurs différentes. Les villageois en discutent et ne vont plus au bois.
- Rassembler les indices | Au moins, tu sais où frapper. | Pendant que tu réfléchissais, les indices se sont approchés.
- Foncer dans le fourré | Il n’a pas l’habitude qu’on l’attaque. | Il en a l’habitude.
- Construire un piège solide | Un bon piège. Une bonne bête aussi.
@wolf_lair Le repaire des loups
À l’entrée, les os sont rangés par taille. Plusieurs bêtes dorment dedans, chacune avec son rêve.
- Frapper le premier | Le plus grand ne s’est même pas levé. | Le plus grand ne dormait pas.
- Boucher le passage étroit | Ils sortiront un par un. | La pierre est tombée avec fracas.
- Se glisser jusqu’à la niche du fond | Une cotte de mailles et une bourse. | Une côte a craqué sous ton pied.
@huge_tracks Les traces d’un géant
On pourrait s’allonger dans l’empreinte. De l’eau s’est amassée au fond et reflète quelque chose de haut.
- Monter sur la crête et regarder | Tu vois tout. | Tout te voit.
- Marcher dans les traces | Pas pour pas. Il a pris tes pas pour un écho. | Son pas est plus long que ta jambe.
- Creuser une fosse dans sa trace | La bête garde toujours la même route. | Elle a changé de route.
@@ridge
De la crête, on voit le marais, des arbres brisés et un dos sombre au-dessus du brouillard. Un bois tombé depuis des années gît tout près.
- Souffler dans le bois comme dans un cor | La bête s’est tournée vers la voix de son ancêtre et s’est figée. | La bête s’est tournée et a relevé le défi.
- Étudier sa démarche | Elle boite de la patte arrière gauche.
- Faire rouler un rocher vers le gué | Le rocher l’a touchée et a fermé le gué. | Le rocher t’entraîne avec lui.
@tusks_of_war Les défenses de la vieille guerre
Un sanglier dort sur des boucliers rouillés dans un fort en ruine. Un lambeau de la bannière de ton clan est planté dans son dos.
- Battre un bouclier comme une alarme | Il a bondi sans rien voir. | Il se souvient de ce bruit. Et il le déteste.
- Relever la vieille herse | Un geste, et elle tombe. | La chaîne a éclaté avec fracas.
- Arracher la bannière | La bannière rentre chez elle. | Il s’est réveillé à mi-chemin.
@farm_siege Le siège de la ferme
Une famille s’est enfermée dans la cave. Le sanglier frappe le mur encore et encore, et le mur s’amincit à chaque fois.
- Caler le mur avec une charrette | Ses défenses se sont prises dans les planches. | La charrette est partie avec le sanglier.
- Verser de l’eau bouillante du toit | En plein dessus ! | Le toit est mouillé et glissant.
- Sortir dans la cour | Il a oublié le mur.
@spear_in_side La lance dans le flanc
Depuis un an, le vieil ours porte une lance dans le flanc. Il vient aux falaises se frotter contre la roche.
- Arracher la lance | Un rugissement. Le silence. Il a léché la plaie et s’en est allé. La hampe porte des anneaux d’or. | La lance a tenu, et il l’a senti.
- L’enfoncer plus loin | Il a faibli. Et il est devenu fou.
- Attendre près du rocher | Il vient ici chaque jour. | Aujourd’hui, il est venu plus tôt.
@winter_wanderer Le rôdeur d’hiver
En hiver, les ours dorment. Celui-ci non. Il te suit depuis le matin, sans se presser.
- Se retourner et marcher sur lui | Pour la première fois de l’hiver, il a reculé. | C’est ce qu’il voulait.
- Compter ses pas | Il pose une patte en retard. Frappe là. | Tu as perdu le compte. Lui non.
- Semer des pièges sur ta piste | Il te suit pas à pas. Et chaque claquement le fâche un peu plus.
@antlers_in_storm Des bois dans l’orage
L’orage courbe les pins. Un élan se tient sur une colline nue, et la foudre frappe partout autour de lui, jamais sur lui.
- Attaquer avec l’éclair | Éclair, tonnerre, coup. | La foudre a préféré tomber sur toi.
- Attendre la fin de l’orage | Le ciel s’est dégagé. Lui semble encore plus grand.
- Caler une lance entre les pierres | Il viendra seul sur la pointe. | Il est arrivé de l’autre côté.
@alpha_crossing Le passage de l’alpha
La meute traverse la rivière. L’alpha passe en dernier et les compte. Tu es entre eux.
- Tendre un filet au gué | L’alpha est coupé des siens, mais pas pour longtemps. | Il est passé sous le filet.
- Frapper au milieu du courant | L’eau au poitrail l’empêche de bondir. | Le courant te gêne aussi.
- Se montrer à la meute | Ils se sont figés. Il a relevé le défi.
@pack_trial L’épreuve de la meute
Les loups sont assis en cercle. Personne ne grogne. L’alpha longe le cercle et s’arrête devant toi.
- Tirer sa lame | Le cercle s’est fermé. Les règles sont claires.
- S’asseoir dans le cercle comme un loup | La meute a échangé des regards. | La meute est offensée.
- Chercher une faille dans le cercle | La voilà ! Et une bonne place pour un piège. | La faille était un appât.
@@circle
L’alpha pose devant toi un collier rongé. À l’intérieur est gravé le nom d’un chasseur disparu.
- Dire le nom à voix haute | L’alpha a hurlé. La meute s’est ouverte et a rendu les affaires du chasseur. | Ce nom était celui d’un ennemi de la meute.
- Jeter le collier à ses pattes | Il a reculé, puis rassemblé toute sa volonté.
- Demander où est le chasseur | L’alpha a regardé une vieille blessure. Tu sais où frapper. | La question ne lui a pas plu.
@ghost_ice Le fantôme sur la glace
Un loup traverse le lac sans reflet. Le reflet court à part, sous tes pieds.
- Suivre le reflet | Un reflet ne sait pas mentir. | Le reflet a levé les yeux vers toi.
- Briser la glace sous lui | Le fantôme a perdu le pas. | La glace a cédé sous toi aussi.
- Poser du fer sur son chemin | Le fer retient même les morts. Il n’aime pas ça.
@dead_village Le village sans lumières
Portes ouvertes, tables mises, poussière intacte. Un loup transparent est assis dans la rue et attend que la cloche sonne.
- Monter au clocher | La corde est entière. | La corde était une queue.
- Fouiller les maisons | Une flèche d’argent chez le forgeron. | Chez le forgeron, on ne voulait pas de toi.
- Manger le souper froid | C’est étrange, mais tes forces sont revenues. L’hôte l’a remarqué.
@@bell
La cloche est couverte de givre. Elle porte les noms de tous ceux qui vivaient en bas. La dernière ligne est vide.
- Sonner la cloche | Le son a donné un corps au loup. | Le son a réveillé les autres.
- Lire les noms | À chaque nom, le loup s’éclairait. Au dernier il est parti, laissant un présent. | Tu as buté sur un nom.
- Viser depuis la tour | D’ici, tu vois chacun de ses pas.
@lord_grove Le bosquet du seigneur
Ici, les chênes poussent en cercle, et une montagne dort au milieu. Des rubans portant des vœux pendent aux branches.
- Couper les rubans | Il a ouvert les yeux, stupéfait : qui a osé ? | Il n’était pas stupéfait.
- Nouer ton propre ruban | La forêt a répondu par de la chaleur. À son seigneur aussi.
- Creuser près des racines | Les racines ont tressé un collet. | Les racines ne te servent pas.
@forest_debt La dette envers la forêt
Des hommes ont brûlé cette forêt. L’ours se tient dans les cendres et regarde la hache à ta ceinture.
- Planter un gland | Il a couvert le gland d’une patte et t’a laissé la résine d’un arbre ancien. | Un gland ne suffit pas.
- Lui lancer la hache | La hache s’est plantée dans son épaule. | Il a attrapé la hache.
- Abattre un tronc brûlé | Le tronc te servira de barricade. | Il est sorti avant la chute du tronc.
@moon_dance La danse du renard lunaire
Une lune dans l’étang, une lune dans le ciel et une troisième dans la clairière. La troisième a tourné la tête.
- Aller vers celle de l’eau | Les rides ont montré le chemin. | L’eau s’est éteinte.
- Bondir sur la lumière | Son poil est froid comme une source. | Il n’est resté que de la lumière dans tes mains.
- Tendre un filet dans la clairière | Le filet brille. Le renard le sait déjà.
@@reflection
Dans l’eau, vous êtes côte à côte, alors que dix pas vous séparent sur la rive. Le reflet du renard tend une patte.
- Saisir le reflet | Il a crié sur la rive. | Le reflet a saisi ta main.
- Fermer les yeux et écouter | Ses pas s’entendent, finalement. | Le silence a menti.
- Tendre la main | La patte est chaude. Au matin, une marque de lune est restée dans ta paume.
@elder_wakes Plus vieux que le sentier
La grotte respire. Tu marches sur la mousse depuis un moment, et soudain tu comprends : ce n’est pas le sol.
- Frapper là où bat le cœur | Tout son corps a tremblé. | Il y avait deux cœurs.
- Aller vers la lumière devant | La lumière était son œil. Tu sais maintenant où est la tête. | La lumière a cligné.
- Faire tomber la voûte | La pierre l’a coincée et a ouvert un vieux trésor. | La voûte est tombée sur vous deux.
@black_fang_gorge La gorge du Croc noir
Le soleil n’arrive jamais ici. Les parois sont marquées d’entailles, une par chasseur. La dernière est inachevée.
- Avancer sans lumière | Il n’attendait pas un égal dans le noir. | Il est chez lui. Toi non.
- Finir l’entaille | Le raclement l’a attiré sous ta lame. | Le raclement l’a rendu furieux.
- Pousser des pierres d’en haut | La gorge est étroite. Pas d’esquive. | La corniche est partie avec les pierres.
@king_of_wolves Le Roi des loups
Un trône de bois de cerf se dresse au sommet. Les meutes de sept forêts sont couchées en bas. Le Roi se lève, et la neige cesse de tomber.
- Monter vers le trône | Pas un loup n’a bougé. C’est entre vous deux.
- Dire ton nom et ton clan | Le Roi écoute. | Le nom a sonné comme un défi.
- Contourner par la crête | Tu surgis derrière le trône et poses un piège à temps. | La crête était gardée.
@@throne
Le Roi pose une patte sur la place vide près du trône. Un humain s’y asseyait autrefois.
- S’incliner en égal | Le Roi se souvient du vieux pacte. Il paie le tribut et te laisse partir. | Il n’y a pas d’égaux.
- S’asseoir à la place vide | La meute a retenu son souffle, le Roi s’est figé. | La place était prise.
- Refuser et tirer sa lame | Une réponse honnête. Il se bat de toutes ses forces, mais tu vois chacun de ses pas.
@!bolts
La bête s’enfuit ! Les buissons se referment derrière elle, et tu n’as que quelques instants.
- Couper par le ravin | Vous voilà nez à nez. | Le ravin était plus profond que prévu.
- Courir régulier et garder son souffle | Elle s’est fatiguée la première. | Tu as pris du retard, mais la piste reste.
- Suivre au pas | Rien ne presse. Elle a de l’avance mais n’est pas perdue.
@!second_predator
Quelqu’un d’autre suit cette piste. Un autre prédateur sort du bois et regarde tour à tour la bête et toi.
- Les combattre tous les deux | Deux proies valent mieux qu’une, si tu survis.
- Les laisser s’affronter | Ils se sont déchirés. L’un est parti. | Ils se sont entendus sans toi.
- Chasser l’étranger avec du feu | L’étranger est parti en grondant. | Le feu a aussi effrayé ta bête.
@!stronger
Les traces sont soudain plus profondes. Cette bête est plus grande que prévu. Bien plus grande.
- Relever le défi | Grande bête, grand butin.
- Chercher son point faible | Une vieille cicatrice au flanc. Elle protège cet endroit. | Aucun point faible. Mais elle a trouvé le tien.
- Reculer à temps | Parfois la sagesse vaut plus que le butin.
@!rare_tracks
Une autre piste longe la piste ordinaire : fine, étrange, poudrée d’argent. Tu n’as jamais rien vu de pareil.
- Prendre la piste rare | Les légendes disent vrai. Elle est là. | La piste s’est arrêtée à l’eau.
- Rester sur ta bête | Un tiens vaut mieux que deux tu l’auras.
- Ramasser la poudre d’argent | Une trouvaille précieuse, et une main plus sûre. | Pendant ce temps, la bête s’est éloignée.
@!weather_turns
Le ciel s’assombrit en une minute. Les premières rafales courbent les cimes.
- S’abriter sous un rocher | Le nuage est passé. La bête n’a pas perdu son temps non plus.
- Avancer sous le couvert de l’orage | Le tonnerre cache tes pas. | Une branche t’a frappé l’épaule.
- Relever sa capuche | Va pour l’orage.
@!ambush
Les oiseaux se sont tus. Trop tard, tu comprends pourquoi.
- Aller au-devant | Elle est passée juste à côté de toi. | Des griffes ont labouré ton épaule.
- Rouler et viser | On voit mieux depuis le sol. | Une racine t’a cueilli les côtes.
- Sacrifier sa cape | La cape est déchirée, mais sa patte et ton collet sont dedans.
@!den
Un gîte sous les racines. Vide, tiède, la litière encore tassée.
- Fouiller le gîte | Un reste de repas dans le coin. | Le maître est revenu.
- Se cacher à l’intérieur | Elle est entrée sans rien remarquer. | Elle a reniflé et n’est pas entrée.
- Piéger l’entrée | Le maître reviendra.
@!glint
Quelque chose brille dans un creux. La bête est proche mais regarde ailleurs.
- Le prendre vite | Trois secondes ont suffi. | C’étaient des yeux.
- Garder son calme | La patience est aussi une arme.
- Lui jeter l’objet brillant aux pattes | Elle l’a fixé, et toi tu fixais la bête. | Le creux t’a pincé les doigts.
@!old_snare
Un piège rouillé dans l’herbe porte la marque d’un chasseur dont on est sans nouvelles depuis des années.
- Le réparer | Il servira encore. | Il s’est refermé sur ta paume.
- Étudier les traces autour | La bête s’est déjà fait prendre ici et ménage une patte.
- Le poser juste devant la bête | Juste à temps ! | Le claquement porte loin.
@!ravens
Des corbeaux tournent au-dessus d’un endroit et crient comme s’ils se disputaient.
- Approcher sous leur vacarme | Leurs cris couvrent tes pas. | C’est de toi qu’ils parlaient.
- Les ignorer | Qu’ils se disputent.
- Les chasser et regarder l’endroit | Une vieille proie sous les feuilles. | La volée s’est levée, et la bête a dressé la tête.
@!cubs
Un petit roule hors de l’herbe, puis un autre. Ils n’ont pas peur de toi. Leur mère est loin, mais elle court déjà.
- Partir avant qu’elle arrive | Tu l’as entendue les lécher.
- Rester | Elle ne pardonnera pas. Mais elle ne partira pas vite non plus.
- Se mettre dos au soleil | Elle plisse les yeux. | Elle est arrivée de l’autre côté.
@!lost_hunter
Un chasseur pâle, la jambe bandée, est assis contre un arbre et tend une gourde.
- L’aider jusqu’au sentier | Tu as perdu du temps, mais la gourde est bonne.
- L’interroger sur la bête | « Elle frappe par la droite. Prends mon piège. » | Il a parlé trop fort.
- Marquer l’endroit et continuer | On le trouvera grâce à la fumée.
@!thin_ice
La glace s’assombrit et chante sous les pieds. La bête s’est figée : elle l’entend aussi.
- Taper du pied | La fissure a couru vers elle. | La fissure a couru vers toi.
- Revenir sur la rive | Des pieds secs valent davantage.
- Geler un collet au bord | Il prend vite. | Tes doigts ont pris plus vite.
@!fallen_pine
Un vieux pin ne tient plus que par une racine. Une poussée, et il barrera la piste.
- Pousser | Un craquement, des aiguilles, la bête est coupée. | La racine était plus faible qu’elle n’en avait l’air.
- Grimper sur le tronc | D’en haut, tu vois tout. | Elle te voit aussi et s’est enfoncée dans les bois.
- Passer à côté | Qu’il reste debout.
@!spring
Une source chaude monte entre les pierres. Les anciens appellent ces lieux les larmes de loup.
- Boire et se reposer | La douleur est partie. Une partie de ton avance aussi.
- Se laver et écouter | Tu entends des pas dans le murmure. | L’eau était trop bruyante.
- Poser un collet au bord de l’eau | Tout le monde vient ici.
@!echo
Ton pas revient en écho. Puis l’écho fait un pas de trop.
- Crier et attaquer | Elle a fui l’écho droit vers toi. | Elle connaît mieux cet écho.
- Se taire et compter | Neuf pas. Huit. Sept. | L’écho s’est tu avec toi.
- Provoquer l’écho | Elle est furieuse et ne regarde pas ses pattes.
`};
