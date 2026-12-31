# Откуда земля карты

Все материалы: [Poly Haven](https://polyhaven.com), лицензия CC0 (можно менять и продавать, указывать автора необязательно).

| Файл | Исходник |
|---|---|
| `land-grass.webp` | текстуры `leafy_grass` и `forrest_ground_01` |
| `land-moss.webp` | текстура `rocky_terrain_02` |
| `land-soil.webp` | текстура `forest_ground_04` |
| `land-litter.webp` | текстура `forest_leaves_03` |
| `land-stone.webp` | текстура `mossy_cobblestone` |
| `fence.webp` | 3D-модели `large_iron_gate` (ворота и решётка), `modular_fort_01` (столбы, основание) |
| `growth.webp`, верхний ряд | 3D-модели `grass_medium_01`, `fern_02` |
| `growth.webp`, нижний ряд | 3D-модели `namaqualand_stones_01`, `rock_moss_set_01` |

Текстуры выровнены по яркости и окрашены под ночные ёлки карты. Модели сняты сверху под углом 42°, свет слева.

`palace-keep.webp` и `palace-vista.webp` — крепость на карте и панорама для карточки. Созданы с OpenAI ImageGen по предоставленному изображению крепости. Герб владельца, огни и движение воды рисуются в игре.

`palace-cloth.webp`, `palace-cloth-vista.webp` — ткань знамён, вырезана из этих же двух картинок; `beast.webp` — логово зверей: картинки владельца проекта (30.12.2026), вырезаны из пейзажа, свет подогнан под карту.
Происхождение и лицензию исходной картинки перед продажей игры нужно подтвердить.

`blaze.webp` — пламя пожара: десять кадров из пламени костра `scenes/fire.webp`, клуб дыма посчитан программой.

- `docs/clan-empire/palace-court.webp` (source of `palace-yard.webp`) — original stone forecourt and approach generated with OpenAI ImageGen for Clan Empire, resized and encoded as transparent WebP.
- `palace-guard.webp`, `palace-lamp.webp`, `palace-plate.webp` — собраны сценарием `docs/clan-empire/court.py`. Стражники вырезаны из своих `down0.webp` и `up0.webp`, рамка плашки и кольцо — из своих `ui/dock.webp` и `ui/crest.webp`; клеть фонаря — «Street Lamp 01» (Poly Haven, CC0), столб свой (`docs/clan-empire/lamp.html`).
- `palace-yard.webp` — сценарий `docs/clan-empire/yard.py`: площадь из `docs/clan-empire/palace-court.webp`, кусты и камни из своих `docs/clan-empire/old-woods/bush.webp` и `stones.webp`; «Grey Stone Path», «Stony Dirt Path», «Fern 02», «Grass Medium 01» (Poly Haven, CC0).
- `palace-statue.webp` — сценарий `docs/clan-empire/statue.py`: каменный волк собран из своих `wolf_level_51.webp` и `wolf_level_01.webp`, постамент свой (`docs/clan-empire/pedestal.html`).

- `forest.webp` — двенадцать деревьев и кустов. Все модели [Poly Haven](https://polyhaven.com), лицензия CC0: `fir_sapling_medium` (три ели), `fir_tree_01` (две сосны), `pine_tree_01` (сосна), `island_tree_01`, `island_tree_02`, `tree_small_02` (дубы и сухое дерево), `searsia_lucida`, `searsia_burchellii` (кусты). Сняты под углом карты (`docs/clan-empire/forest.html`, `forest-shots.cjs`, `forest-trees.json`), собраны сценарием `docs/clan-empire/forest.py`. Прежние рисованные деревья лежат в `docs/clan-empire/old-woods`.
- `land-*.webp` — тон и ровность задаёт сценарий `docs/clan-empire/land.py`, камни, озеро и бревно — `docs/clan-empire/stones.py`; прежние картинки в `docs/clan-empire/old-land`.
- `peaks.webp`, `bridges.webp`, `land-pebbles.webp` — двенадцать гор и скал, восемь мостов, галька берегов. Горы сложены из камней [Poly Haven](https://polyhaven.com) (CC0): `boulder_01`, `rock_09`, `rock_07`, `namaqualand_boulder_02`, `namaqualand_boulder_03`; снег и трава — `snow_02`, `leafy_grass`, `mossy_rock`; деревья у подножия — из своего `forest.webp`. Мосты — свои модели, на них «Medieval Blocks 06», «Grey Stone Path», «Weathered Planks» и фонарь «Wooden Lantern 01»; галька — «Ganges River Pebbles» (всё CC0). Сценарии: `docs/clan-empire/peaks.py`, `peaks.html`, `peaks.cjs`, `bridges.html`, `bridges.cjs`, `relief.py`. Где что стоит, считает `docs/clan-empire/relief.mjs` и пишет в `map-relief.mjs`. Прежние картинки горы и озера — `docs/clan-empire/old-land/mount-2.webp`, `lake-2.webp`.
- `peaks-near.webp` — те же двенадцать гор крупнее, для приближения (`docs/clan-empire/peaks.cjs` с `PX=1500 DIR=pkn`, затем `relief.py` с последним параметром). `shore.webp` — камыш, осока и кувшинки нарисованы программой (`docs/clan-empire/reeds.html`), валуны из тех же камней Poly Haven (CC0).
- `places.webp`, `places-1.webp` … `places-4.webp` — шахта, лесопилка, руины, сокровищница и логово четырёх уровней, сценарии `docs/clan-empire/places.*`. Срубы, кладка, колонны, колёса и кости построены там же; скалы, сундук, ворота, бочка, ящик, топор, кирка, фонарь, папоротник и поверхности — [Poly Haven](https://polyhaven.com) (CC0): `boulder_01`, `namaqualand_boulder_02`, `namaqualand_boulder_05`, `rock_07`, `treasure_chest`, `large_castle_door`, `wine_barrel_01`, `wooden_crate_01`, `wooden_axe`, `picke_dirty_01`, `tree_stump_01`, `Lantern_01`, `fern_02`, «Rock Wall 10», «Rocky Trail 02», «Medieval Wood», «Weathered Planks», «Wood Shutter», «Pine Bark», «Roof Slates 02», «Mossy Rock», «Leafy Grass». Каменный волк и зверь в пещере сделаны из своего `palace-statue.webp`. Прежние `mine`, `wood`, `ruins`, `vault`, `beast` удалены.

- `march.webp` — отряды на карте: вожак, воин и знаменосец спереди и сзади, по восемь шагов, полотно знамени и мешок с добычей. Собраны сценарием `docs/clan-empire/march.py` из своих волков `down0.webp` и `docs/clan-empire/old-squad/up0.webp`, увеличенных вчетверо программой Real-ESRGAN x4plus (лицензия BSD-3; `docs/clan-empire/upscale.py`, результат в `docs/clan-empire/march-src`). Герб и цвет клана рисует сама карта. Прежние картинки отряда лежат в `docs/clan-empire/old-squad`.
- `battle.webp` — бойцы сражения: вожак, мечник, копейщик, щитоносец и лучник со спины и спереди, от пяти до восьми моментов удара у каждого. Те же свои волки, что в `march.webp`: руки отделены, место под ними дорисовано программой LaMa (лицензия Apache-2.0, результат в `docs/clan-empire/march-src/body-*.webp`), движения, щиты, луки и копья собраны сценариями `docs/clan-empire/battle.py`, `battle_pose.py`, `battle_parts.py`. Загружается только когда бой рядом.
- `victory.mp3` (рядом с `campfire.mp3`) — марш победы у дворца. Сочинён для этой игры и записан сценарием `docs/clan-empire/victory_music.py`: ноты в самом сценарии, играет FluidSynth на звуках FluidR3 GM (Frank Wen, лицензия MIT, разрешает коммерческое использование). Чужих мелодий и записей в нём нет.
