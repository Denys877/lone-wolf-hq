// The stories of the night guest. Button order matches GIFTS in guest.mjs. The texts
// never assume whether the player is a wolf or a she-wolf.
const ru={
 ui:{tracks:"Следы ночного гостя",close:"Закрыть",gift:"Награда",got:"Получено",gold:"Золото",xp:"Опыт",tomorrow:"Следы исчезли. Новый гость придёт завтра.",end:"Следы исчезли. Все истории рассказаны.",reconnect:"Связь прервалась. Восстанавливаю, ничего не нажимай…"},
 stories:[
 {title:"Странник без дороги",start:"В круг света входит человек в рваном плаще. Снег на его плечах не тает. Он спрашивает дорогу к старому перевалу и называет тропу, которую обвал засыпал ещё при твоих дедах.",picks:[
  ["Показать новую тропу","Странник чертит путь углём на ладони и сжимает кулак. На бревне остаются монеты с лицом забытого короля."],
  ["Расспросить о перевале","Он говорит до полуночи: где слушать лёд, где молчать, где не оглядываться. Ты запоминаешь каждую примету."],
  ["Предложить ночлег","Утром плащ лежит пустой, и под ним нет даже примятой травы. В складках спрятан звериный клык."]]},
 {title:"Маленький следопыт",start:"За палаткой кто-то грозно рычит. Рык срывается на писк. Из кустов торчат уши волчонка, а хвост его дрожит так, что с веток сыплется снег.",picks:[
  ["Научить искать следы","Волчонок тычется носом в снег и находит твой собственный след. Уча его, ты замечаешь то, мимо чего ходишь каждый день."],
  ["Проводить к родным","У ручья из темноты поднимается целая стая. Старая волчица молча кладёт перед тобой мясо."],
  ["Угостить у костра","На запах похлёбки выходит мать. Она уносит сына за шиворот, а у огня блестит оставленное золото."]]},
 {title:"Тень у старой сосны",start:"Между стволами стоит тень выше любого волка. Ты поднимаешь лапу, и она поднимает свою. У корней сосны лежит камень с тремя бороздами от когтей.",picks:[
  ["Коснуться камня","Борозды тёплые, будто сделаны сегодня. Камень отходит в сторону, под ним ржавеет чей-то запас руды."],
  ["Обойти камень три раза","На третьем круге тень остаётся стоять, хотя ты идёшь дальше. Под камнем лежит кошель с золотом."],
  ["Повторить движения тени","Теперь ведёт она: шаг, поворот, удар снизу. Так охотились ещё до железа. Лапы запомнят сами."]]},
 {title:"Возвращение странника",start:{
  a:"Снова тот рваный плащ. Уголь на ладони странника стёрся, зато теперь у него есть карта. Крест на ней стоит у старого дуба, в часе ходьбы от твоего огня.",
  b:"Странник возвращается и садится, как старый знакомый. «Ответ на твой вопрос о перевале там», — кивает он на старый дуб, и дуб скрипит. За ним начинается забытая тропа.",
  c:"Плащ, что лежал пустым, снова кто-то носит. Странник греет над огнём прозрачные пальцы. За ночлег он хочет расплатиться тайной старого дуба."},picks:[
  ["Помочь собраться в путь","Последний узел он затягивает зубами. Мешок легчает на горсть золота, и горсть эта остаётся тебе."],
  ["Попросить рассказ о дороге","Он учит идти сквозь туман по запаху коры и мокрого камня. Глаза в такую ночь лгут, нос никогда."],
  ["Пойти к старому дубу","Корни раздвигаются неохотно. Под ними лежит руда, которую несли в кузницу и не донесли."]]},
 {title:"Торговец тишиной",start:"К огню вваливается торговец с огромным мешком. Он клянётся, что внутри лучшая лесная тишина. Тишина громко храпит, чешется и подпрыгивает.",picks:[
  ["Заглянуть в мешок","На дне спит кабанчик в детском чепце. Торговец багровеет и суёт тебе шкуры, лишь бы никто не узнал."],
  ["Разбудить тишину","Тишина визжит и уносится в лес вместе с чепцом. Торговец хохочет до слёз и делит с тобой вяленое мясо."],
  ["Попросить урок торговли","За час ты узнаёшь, как продать пустой мешок, дырявый мешок и сам вопрос о мешке. Голова гудит, но польза есть."]]},
 {title:"Старый волк у огня",start:"Седой волк садится у огня без спроса, как садятся дома. На его посохе вырезан полумесяц. «Этот огонь я помню маленьким», — говорит он и надолго замолкает.",picks:[
  ["Выслушать старого волка","Он рассказывает, как ходить без луны: считать собственные вдохи и слушать, где кончается эхо. К утру ты умеешь."],
  ["Спросить о посохе","Когтем он ставит на снегу тот же полумесяц. По этому знаку в чаще находится навес, а под ним сухие крепкие кости."],
  ["Предложить место у костра","Он пододвигается, и на бревне становится тепло. Из мешка появляется мясо, а с ним обещание вернуться."]]},
 {title:"Ворон с важным видом",start:"На доску заданий садится ворон размером с щенка. К лапе привязана записка: «Срочно! Требуется самый мудрый волк». Ворон оглядывает лагерь и явно сомневается.",picks:[
  ["Прочитать послание","Внутри загадка: кто ходит по снегу и не мёрзнет? Ответ прячется в твоём же следе. Ворон каркает почти уважительно."],
  ["Попросить награду","Ворон долго думает, потом роняет к твоим лапам клык. Судя по виду, он отдал тебе полкоролевства."],
  ["Ответить карканьем","Ворон теряет дар речи. Опомнившись, он ведёт тебя к корзине с мясом, забытой охотниками на суку."]]},
 {title:"Олень в колючках",start:"Кто-то тяжело дышит у самого лагеря. Молодой олень висит в терновнике, и каждый рывок затягивает петлю из шипов. Глаза его белые от страха.",picks:[
  ["Освободить оленя","Последняя ветка лопается, и олень уносится, не оглянувшись. В глубине куста висят шкуры, спрятанные кем-то до весны."],
  ["Найти безопасный проход","Ты раздвигаешь шипы там, где они растут реже. Олень выходит сам. Этим лазом ходили звери ещё до него."],
  ["Позвать лесного сторожа","Сторож срезает терновник тупым ножом и бормочет ветвям извинения. На прощание он отдаёт тебе связку когтей."]]},
 {title:"Незнакомка в тумане",start:"Туман расступается перед волчицей в сером плаще. Она кладёт у огня чёрный камень, и пламя наклоняется к нему. «Сбереги до моего возвращения», — просит она.",picks:[
  ["Спрятать камень у костра","Зола смыкается над камнем, как вода. Волчица кивает и снимает с шеи клык. Дальше он твой."],
  ["Спросить о камне","«Он помнит дороги, которых больше нет», — отвечает она и показывает, как читать зарубки на старых стволах."],
  ["Предложить укрытие","Она спит сидя, лицом к лесу. На рассвете место пустует, а на нём сложены мягкие шкуры."]]},
 {title:"Кузнец без молота",start:"По снегу бредёт кузнец с пустой петлёй на поясе. «Молот потерял. Нашёл три подковы, — ворчит он. — Лошади, заметь, ни одной». В мешке у него звенит железо.",picks:[
  ["Помочь найти молот","Молот лежит в ручье, и вокруг него греются рыбы. Кузнец смеётся в бороду и отсыпает тебе руды."],
  ["Предложить новый способ","Он бьёт по железу камнем и ругается на трёх языках. Подкова выходит кривая, зато ты видишь, как рождается сталь."],
  ["Спросить о подковах","«Следы копыт там начинались посреди поля», — шепчет он. Потом замолкает и угощает тебя мясом, чтобы не думать об этом."]]},
 {title:"Последний урок",start:{
  a:"Седой волк возвращается, как обещал. Посох его стал короче, шаг тише. «Ты умеешь слушать, — говорит он. — Остался один урок, и я хочу успеть».",
  b:"Полумесяц на посохе светится ещё до того, как старик выходит к огню. Он помнит твой вопрос. Сегодня он готов рассказать, чей это знак.",
  c:"Место на бревне ещё хранит его тепло. Седой волк садится туда же и кладёт посох поперёк колен. Этой ночью он пришёл проститься."},picks:[
  ["Найти старую метку","Полумесяц вырезан на вязе, которому триста зим. У корней стоянка первых охотников и груда белых костей."],
  ["Попросить памятный подарок","Он высыпает тебе в лапу когти. «Каждый из них был сильнее меня», — говорит старик и улыбается."],
  ["Пройти испытание","Он гасит огонь и велит найти его в темноте. Когда ты касаешься пустого плаща, над лесом уже светает."]]},
 {title:"Голос под землёй",start:"Земля у костра гудит, и в котле дрожит вода. Из-под корней поднимается голос, густой, как смола: «Кто топает над моей постелью?» Между камнями мигает синий свет.",picks:[
  ["Рассказать смешную историю","От подземного хохота с сосен падают шишки. Земля вздыхает, и из трещины выползают шкуры, забытые там кем-то."],
  ["Ответить голосу","Три загадки он задаёт тебе, на четвёртой засыпает сам. Ответы ты уносишь с собой: они о том, что лежит глубже корней."],
  ["Прислушаться к гулу","Гул ведёт к шахте с обрушенным входом. У порога стоит тачка с рудой, и ручки у неё ещё тёплые."]]},
 {title:"Призрак старой тропы",start:"На краю света стоит волк, и сквозь него видны ели. Снег под ним нетронут. «Меня послали за подмогой, — говорит он тихо. — Я забыл, где мой дом».",picks:[
  ["Показать путь по звёздам","Он узнаёт одну звезду, потом другую. Уходя вверх по склону, призрак называет их по именам, и ты запоминаешь."],
  ["Найти забытый знак","На стволе заросшая метка его рода. Под ней висит истлевшая сумка гонца с крепким клыком на дне."],
  ["Проводить до ручья","На том берегу его ждут. Вода уносит последние слова и оставляет на камнях белые кости."]]},
 {title:"Когда туман уходит",start:{
  a:"Серый плащ появляется перед рассветом. Зола у костра шевелится, и чёрный камень сам поднимается наверх. Теперь в нём горит тонкая серебряная жила.",
  b:"Волчица в сером идёт по зарубкам, которые ты теперь умеешь читать. «Осталась последняя дорога», — говорит она и протягивает лапу к чёрному камню.",
  c:"Волчица садится на то же место, где однажды спала, лицом к лесу. На этот раз она поворачивается к огню и просит тебя достать чёрный камень."},picks:[
  ["Вернуть камень незнакомке","Она прижимает его к груди, и туман втягивается в складки плаща. У костра остаются когти зверя, который ждал её в лесу."],
  ["Оставить камень у костра","Камень раскрывается, как почка. Внутри лежат два клыка, большой и детский. Волчица долго смотрит на них и уходит налегке."],
  ["Открыть тайну камня","Серебряная жила растекается по снегу картой ушедших дорог. На одной из них стоит твой костёр, и он там с самого начала."]]}
]};
const uk={
 ui:{tracks:"Сліди нічного гостя",close:"Закрити",gift:"Нагорода",got:"Отримано",gold:"Золото",xp:"Досвід",tomorrow:"Сліди зникли. Новий гість прийде завтра.",end:"Сліди зникли. Усі історії розказано.",reconnect:"Зв’язок перервався. Відновлюю, нічого не натискай…"},
 stories:[
 {title:"Мандрівник без дороги",start:"У коло світла входить чоловік у подертому плащі. Сніг на його плечах не тане. Він питає дорогу до старого перевалу й називає стежку, яку обвал засипав іще за твоїх дідів.",picks:[
  ["Показати нову стежку","Мандрівник креслить шлях вуглиною на долоні й стискає кулак. На колоді лишаються монети з обличчям забутого короля."],
  ["Розпитати про перевал","Він говорить до півночі: де слухати лід, де мовчати, де не озиратися. Ти запам’ятовуєш кожну прикмету."],
  ["Запропонувати нічліг","Уранці плащ лежить порожній, і під ним немає навіть прим’ятої трави. У складках сховано звіряче ікло."]]},
 {title:"Маленький слідопит",start:"За наметом хтось грізно гарчить. Гарчання зривається на писк. З кущів стирчать вуха вовченяти, а хвіст його тремтить так, що з гілок сиплеться сніг.",picks:[
  ["Навчити шукати сліди","Вовченя тицяється носом у сніг і знаходить твій власний слід. Навчаючи його, ти помічаєш те, повз що ходиш щодня."],
  ["Провести до рідних","Біля струмка з темряви підводиться ціла зграя. Стара вовчиця мовчки кладе перед тобою м’ясо."],
  ["Пригостити біля вогнища","На запах юшки виходить мати. Вона несе малого за карк, а біля вогню блищить залишене золото."]]},
 {title:"Тінь біля старої сосни",start:"Між стовбурами стоїть тінь, вища за будь-якого вовка. Ти піднімаєш лапу, і вона піднімає свою. Біля коріння сосни лежить камінь із трьома борознами від кігтів.",picks:[
  ["Торкнутися каменя","Борозни теплі, наче зроблені сьогодні. Камінь відходить убік, під ним іржавіє чийсь запас руди."],
  ["Обійти камінь тричі","На третьому колі тінь лишається стояти, хоча ти йдеш далі. Під каменем лежить гаманець із золотом."],
  ["Повторити рухи тіні","Тепер веде вона: крок, поворот, удар знизу. Так полювали ще до заліза. Лапи запам’ятають самі."]]},
 {title:"Повернення мандрівника",start:{
  a:"Знову той подертий плащ. Вуглина на долоні мандрівника стерлася, зате тепер він має мапу. Хрест на ній стоїть біля старого дуба, за годину ходи від твого вогню.",
  b:"Мандрівник повертається й сідає, як давній знайомий. «Відповідь на твоє питання про перевал там», — киває він на старий дуб, і дуб рипить. За ним починається забута стежка.",
  c:"Плащ, що лежав порожній, знову хтось носить. Мандрівник гріє над вогнем прозорі пальці. За нічліг він хоче заплатити таємницею старого дуба."},picks:[
  ["Допомогти зібратися в дорогу","Останній вузол він затягує зубами. Торба легшає на жменю золота, і жменя ця лишається тобі."],
  ["Попросити розповідь про шлях","Він учить іти крізь туман за запахом кори й мокрого каменю. Очі такої ночі брешуть, ніс ніколи."],
  ["Піти до старого дуба","Коріння розсувається неохоче. Під ним лежить руда, яку несли до кузні й не донесли."]]},
 {title:"Торговець тишею",start:"До вогню ввалюється торговець із величезним мішком. Він присягається, що всередині найкраща лісова тиша. Тиша гучно хропе, чухається й підстрибує.",picks:[
  ["Зазирнути в мішок","На дні спить кабанчик у дитячому чепчику. Торговець багряніє і тицяє тобі шкури, аби ніхто не дізнався."],
  ["Розбудити тишу","Тиша верещить і мчить у ліс разом із чепчиком. Торговець регоче до сліз і ділить із тобою в’ялене м’ясо."],
  ["Попросити урок торгівлі","За годину ти дізнаєшся, як продати порожній мішок, дірявий мішок і саме питання про мішок. Голова гуде, але користь є."]]},
 {title:"Старий вовк біля вогню",start:"Сивий вовк сідає до вогню без дозволу, як сідають удома. На його патериці вирізьблено півмісяць. «Цей вогонь я пам’ятаю малим», — каже він і надовго замовкає.",picks:[
  ["Вислухати старого вовка","Він розповідає, як ходити без місяця: лічити власні подихи й слухати, де кінчається луна. До ранку ти вмієш."],
  ["Запитати про патерицю","Кігтем він ставить на снігу такий самий півмісяць. За цим знаком у хащі знаходиться навіс, а під ним сухі міцні кістки."],
  ["Запропонувати місце біля вогню","Він підсувається, і на колоді стає тепло. З торби з’являється м’ясо, а з ним обіцянка повернутися."]]},
 {title:"Поважний ворон",start:"На дошку завдань сідає ворон завбільшки з цуценя. До лапи прив’язано записку: «Терміново! Потрібен наймудріший вовк». Ворон оглядає табір і явно сумнівається.",picks:[
  ["Прочитати послання","Усередині загадка: хто ходить по снігу й не мерзне? Відповідь ховається у твоєму ж сліді. Ворон каркає майже шанобливо."],
  ["Попросити нагороду","Ворон довго думає, потім впускає до твоїх лап ікло. З вигляду він віддав тобі пів королівства."],
  ["Відповісти карканням","Воронові відбирає мову. Отямившись, він веде тебе до кошика з м’ясом, який мисливці забули на суку."]]},
 {title:"Олень у колючках",start:"Хтось важко дихає біля самого табору. Молодий олень висить у терні, і кожен ривок затягує петлю з шипів. Очі його білі від страху.",picks:[
  ["Звільнити оленя","Остання гілка лускає, і олень мчить геть, навіть не озирнувшись. У глибині куща висять шкури, сховані кимось до весни."],
  ["Знайти безпечний прохід","Ти розсуваєш шипи там, де вони ростуть рідше. Олень виходить сам. Цим лазом ходили звірі ще до нього."],
  ["Покликати лісового сторожа","Сторож зрізає терен тупим ножем і бурмоче гіллю вибачення. На прощання він віддає тобі в’язку кігтів."]]},
 {title:"Незнайомка в тумані",start:"Туман розступається перед вовчицею в сірому плащі. Вона кладе біля вогню чорний камінь, і полум’я хилиться до нього. «Збережи, доки я повернуся», — просить вона.",picks:[
  ["Сховати камінь біля вогнища","Попіл змикається над каменем, як вода. Вовчиця киває і знімає з шиї ікло. Відтепер воно твоє."],
  ["Запитати про камінь","«Він пам’ятає дороги, яких більше немає», — відповідає вона й показує, як читати карби на старих стовбурах."],
  ["Запропонувати прихисток","Вона спить сидячи, обличчям до лісу. На світанку місце порожнє, а на ньому складено м’які шкури."]]},
 {title:"Коваль без молота",start:"Снігом бреде коваль із порожньою петлею на поясі. «Молот загубив. Знайшов три підкови, — бурчить він. — Коней, зауваж, жодного». У торбі в нього дзвенить залізо.",picks:[
  ["Допомогти знайти молот","Молот лежить у струмку, і навколо нього гріються риби. Коваль сміється в бороду й відсипає тобі руди."],
  ["Запропонувати новий спосіб","Він б’є по залізу каменем і лається трьома мовами. Підкова виходить крива, зате ти бачиш, як народжується сталь."],
  ["Запитати про підкови","«Сліди копит там починалися посеред поля», — шепоче він. Потім замовкає і пригощає тебе м’ясом, щоб не думати про це."]]},
 {title:"Останній урок",start:{
  a:"Сивий вовк повертається, як обіцяв. Патериця його покоротшала, крок стих. «Ти вмієш слухати, — каже він. — Лишився один урок, і я хочу встигнути».",
  b:"Півмісяць на патериці світиться ще до того, як старий виходить до вогню. Він пам’ятає твоє питання. Сьогодні він готовий розповісти, чий це знак.",
  c:"Місце на колоді ще береже його тепло. Сивий вовк сідає туди ж і кладе патерицю на коліна. Цієї ночі він прийшов попрощатися."},picks:[
  ["Знайти стару мітку","Півмісяць вирізьблено на в’язі, якому триста зим. Біля коріння стоянка перших мисливців і купа білих кісток."],
  ["Попросити подарунок на згадку","Він висипає тобі в лапу кігті. «Кожен із них був дужчий за мене», — каже старий і всміхається."],
  ["Пройти випробування","Він гасить вогонь і велить знайти його в темряві. Коли ти торкаєшся порожнього плаща, над лісом уже світає."]]},
 {title:"Голос під землею",start:"Земля біля вогнища гуде, і в казані тремтить вода. З-під коріння підіймається голос, густий, як смола: «Хто тупає над моєю постіллю?» Між камінням блимає синє світло.",picks:[
  ["Розповісти смішну історію","Від підземного реготу з сосен падають шишки. Земля зітхає, і з тріщини виповзають шкури, забуті там кимось."],
  ["Відповісти голосу","Три загадки він загадує тобі, на четвертій засинає сам. Відповіді лишаються з тобою: вони про те, що лежить глибше за коріння."],
  ["Прислухатися до гулу","Гул веде до шахти з обваленим входом. Біля порога стоїть тачка з рудою, і ручки в неї ще теплі."]]},
 {title:"Привид старої стежки",start:"На межі світла стоїть вовк, і крізь нього видно ялини. Сніг під ним незайманий. «Мене послали по допомогу, — каже він тихо. — Я забув, де мій дім».",picks:[
  ["Показати шлях за зорями","Він упізнає одну зорю, потім другу. Ідучи вгору схилом, привид називає їх на ім’я, і ти запам’ятовуєш."],
  ["Знайти забутий знак","На стовбурі заросла мітка його роду. Під нею висить зотліла торба гінця з міцним іклом на дні."],
  ["Провести до струмка","На тому березі на нього чекають. Вода забирає останні слова й лишає на камінні білі кістки."]]},
 {title:"Коли туман відходить",start:{
  a:"Сірий плащ з’являється перед світанком. Попіл біля вогнища ворушиться, і чорний камінь сам піднімається нагору. Тепер у ньому горить тонка срібна жила.",
  b:"Вовчиця в сірому йде за карбами, які ти тепер умієш читати. «Лишилася остання дорога», — каже вона й простягає лапу до чорного каменя.",
  c:"Вовчиця сідає на те саме місце, де колись спала, обличчям до лісу. Цього разу вона повертається до вогню й просить тебе дістати чорний камінь."},picks:[
  ["Повернути камінь незнайомці","Вона притискає його до грудей, і туман втягується у складки плаща. Біля вогню лишаються кігті звіра, який чекав на неї в лісі."],
  ["Залишити камінь біля вогнища","Камінь розкривається, як брунька. Усередині лежать два ікла, велике й дитяче. Вовчиця довго дивиться на них і йде без ноші."],
  ["Відкрити таємницю каменя","Срібна жила розтікається снігом, мов мапа зниклих доріг. На одній із них стоїть твоє багаття, і воно там від самого початку."]]}
]};
const en={
 ui:{tracks:"Tracks of the night guest",close:"Close",gift:"Reward",got:"Received",gold:"Gold",xp:"XP",tomorrow:"The tracks are gone. A new guest comes tomorrow.",end:"The tracks are gone. Every story has been told.",reconnect:"Connection lost. Restoring it, no need to press anything…"},
 stories:[
 {title:"The Wanderer Without a Road",start:"A man in a torn cloak steps into the firelight. The snow on his shoulders does not melt. He asks the way to the old pass and names a trail that a rockslide buried in your grandfathers' time.",picks:[
  ["Show him the new trail","He draws the way in charcoal on his palm and closes his fist. Coins with the face of a forgotten king stay on the log."],
  ["Ask about the pass","He talks until midnight: where to listen to the ice, where to keep silent, where never to look back. You remember every sign."],
  ["Offer a place to sleep","In the morning the cloak lies empty, and the grass beneath it is unbent. A beast fang is hidden in its folds."]]},
 {title:"The Little Tracker",start:"Something growls fiercely behind the tent. The growl breaks into a squeak. A wolf cub's ears stick out of the bushes, and his tail shakes so hard that snow falls from the twigs.",picks:[
  ["Teach him to read tracks","The cub pokes his nose into the snow and finds your own trail. While teaching him you notice things you walk past every day."],
  ["Take him to his family","By the stream a whole pack rises out of the dark. An old she-wolf lays meat before you without a word."],
  ["Share a meal by the fire","The smell of stew brings his mother. She carries him off by the scruff, and gold glints where she stood."]]},
 {title:"The Shadow by the Old Pine",start:"A shadow taller than any wolf stands among the trunks. You raise a paw, and it raises its own. At the roots of the pine lies a stone scored by three claws.",picks:[
  ["Touch the stone","The grooves are warm, as if cut today. The stone rolls aside, and somebody's store of ore is rusting under it."],
  ["Walk around it three times","On the third round the shadow stays behind while you walk on. A purse of gold lies under the stone."],
  ["Mirror the shadow","Now it leads: a step, a turn, a strike from below. They hunted this way before iron. Your paws will remember."]]},
 {title:"The Wanderer Returns",start:{
  a:"The torn cloak again. The charcoal has worn off the wanderer's palm, but now he has a map. Its cross stands by the old oak, an hour's walk from your fire.",
  b:"The wanderer returns and sits down like an old friend. \"You asked about the pass. Ask him,\" he says, nodding at the old oak, and the oak creaks. A forgotten trail begins behind it.",
  c:"Someone wears the cloak that lay empty. The wanderer warms his transparent fingers over the fire. He wants to pay for his night's rest with the secret of the old oak."},picks:[
  ["Help him pack","He pulls the last knot tight with his teeth. The bag grows lighter by a handful of gold, and the handful is yours."],
  ["Ask for a tale of the road","He teaches you to cross fog by the smell of bark and wet stone. Eyes lie on such a night, but the nose never does."],
  ["Go to the old oak","The roots part unwillingly. Under them lies ore that was meant for a forge and never got there."]]},
 {title:"The Silence Merchant",start:"A merchant with a huge sack stumbles up to the fire. He swears it holds the finest forest silence. The silence snores loudly, scratches itself and hops.",picks:[
  ["Look into the sack","A piglet in a baby's bonnet sleeps at the bottom. The merchant turns crimson and pushes hides at you to keep it quiet."],
  ["Wake the silence","The silence squeals and bolts for the woods, bonnet and all. The merchant laughs until he cries and shares his dried meat."],
  ["Ask for a trading lesson","In an hour you learn to sell an empty sack, a torn sack and the question about the sack. Your head hums, but it was worth it."]]},
 {title:"The Old Wolf by the Fire",start:"A grey wolf sits down by the fire unasked, the way one sits at home. A crescent is carved on his staff. \"I remember this fire when it was small,\" he says, and falls silent for a long while.",picks:[
  ["Listen to the old wolf","He tells how to walk without a moon: count your own breaths and hear where the echo ends. By morning you can do it."],
  ["Ask about the staff","With one claw he draws the same crescent in the snow. That sign leads to a shelter in the thicket and a pile of dry, sturdy bones."],
  ["Offer a seat by the fire","He moves closer, and the log grows warm. Meat comes out of his bag, and with it a promise to return."]]},
 {title:"A Very Important Raven",start:"A raven the size of a puppy lands on the quest board. A note is tied to its leg: \"Urgent! The wisest wolf is required.\" The raven looks over the camp and clearly has its doubts.",picks:[
  ["Read the message","Inside is a riddle: who walks on snow and never freezes? The answer hides in your own footprint. The raven croaks almost with respect."],
  ["Ask for a reward","The raven thinks for a long time and drops a fang at your paws. By its look, it has given you half a kingdom."],
  ["Croak back","The raven is speechless. Once it recovers, it leads you to a basket of meat that hunters left on a branch."]]},
 {title:"The Deer in the Thorns",start:"Something breathes heavily right beside the camp. A young deer hangs in the blackthorn, and every jerk tightens the noose of thorns. Its eyes are white with fear.",picks:[
  ["Free the deer","The last branch snaps, and the deer is gone without a glance back. Deep in the bush hang hides that somebody hid until spring."],
  ["Find a safe way out","You part the thorns where they grow thinner. The deer walks out by itself. Beasts used this gap long before it."],
  ["Call the forest warden","The warden cuts the blackthorn with a blunt knife and mutters apologies to the branches. He leaves you a string of claws."]]},
 {title:"The Stranger in the Fog",start:"The fog parts before a she-wolf in a grey cloak. She sets a black stone by the fire, and the flames lean toward it. \"Keep it until I come back,\" she asks.",picks:[
  ["Hide the stone by the fire","Ash closes over the stone like water. The she-wolf nods and takes a fang from her neck. It is yours now."],
  ["Ask about the stone","\"It remembers roads that are gone,\" she answers, and shows you how to read the notches on old trunks."],
  ["Offer shelter","She sleeps sitting up, facing the forest. At dawn the place is empty, and soft hides are folded on it."]]},
 {title:"The Smith Without a Hammer",start:"A smith trudges through the snow with an empty loop on his belt. \"Lost my hammer. Found three horseshoes,\" he grumbles. \"Not one horse, mind you.\" Iron clinks in his sack.",picks:[
  ["Help find the hammer","The hammer lies in the stream, and fish are warming themselves around it. The smith laughs into his beard and shares his ore."],
  ["Suggest a new way","He beats the iron with a stone and swears in three languages. The horseshoe is crooked, but you see how steel is born."],
  ["Ask about the horseshoes","\"The hoofprints began in the middle of a field,\" he whispers. Then he falls silent and offers you meat, so as not to think of it."]]},
 {title:"The Last Lesson",start:{
  a:"The grey wolf returns as he promised. His staff is shorter and his step is quieter. \"You know how to listen,\" he says. \"One lesson is left, and I want to be in time.\"",
  b:"The crescent on the staff glows before the old wolf even reaches the fire. He remembers your question. Tonight he is ready to tell whose sign it is.",
  c:"The place on the log still keeps his warmth. The grey wolf sits there again and lays the staff across his knees. Tonight he has come to say goodbye."},picks:[
  ["Find the old mark","The crescent is carved on an elm three hundred winters old. At its roots is the camp of the first hunters and a heap of white bones."],
  ["Ask for a keepsake","He pours claws into your paw. \"Every one of them was stronger than me,\" the old wolf says, and smiles."],
  ["Take the test","He puts out the fire and tells you to find him in the dark. When you touch the empty cloak, dawn is already over the forest."]]},
 {title:"The Voice Underground",start:"The ground by the fire hums, and water trembles in the pot. A voice thick as resin rises from under the roots: \"Who is stamping above my bed?\" Blue light blinks between the stones.",picks:[
  ["Tell a funny story","Laughter under the ground shakes cones from the pines. The earth sighs, and hides forgotten by someone crawl out of a crack."],
  ["Answer the voice","It asks you three riddles and falls asleep on the fourth. You keep the answers: they are about what lies deeper than roots."],
  ["Follow the hum","The hum leads to a mine with a fallen entrance. A barrow of ore stands at the threshold, and its handles are still warm."]]},
 {title:"The Ghost of the Old Trail",start:"A wolf stands at the edge of the light, and you can see the firs through him. The snow beneath him is untouched. \"I was sent for help,\" he says quietly. \"I forgot where my home is.\"",picks:[
  ["Show the way by the stars","He knows one star, then another. Walking up the slope, the ghost calls them by name, and you remember."],
  ["Find the forgotten sign","The mark of his house has grown over on the trunk. Beneath it hangs a messenger's rotten bag with a sturdy fang inside."],
  ["Walk him to the stream","Someone is waiting for him on the far bank. The water carries off his last words and leaves white bones on the stones."]]},
 {title:"When the Fog Lifts",start:{
  a:"The grey cloak appears before dawn. The ash by the fire stirs, and the black stone rises to the top by itself. Now a thin vein of silver burns inside it.",
  b:"The she-wolf in grey follows the notches that you now know how to read. \"One last road remains,\" she says, and reaches out for the black stone.",
  c:"The she-wolf sits where she once slept, facing the forest. This time she turns to the fire and asks you to bring out the black stone."},picks:[
  ["Return the stone","She presses it to her chest, and the fog draws into the folds of her cloak. By the fire lie the claws of a beast that was waiting for her."],
  ["Leave the stone by the fire","The stone opens like a bud. Two fangs lie inside, a large one and a child's. The she-wolf looks at them for a long time and leaves unburdened."],
  ["Reveal the stone's secret","The silver vein spreads over the snow like a map of vanished roads. Your fire stands on one of them, and it was there from the start."]]}
]};
const texts={ru,uk,en};
export const guestText=language=>texts[language]??ru;
