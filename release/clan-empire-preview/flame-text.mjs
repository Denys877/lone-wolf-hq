// The tales of the flame. Button order matches TALES in flame.mjs. The texts
// never assume whether the player is a wolf or a she-wolf.
const ru={
 ui:{food:"Еда на костре",foodNew:"Можно приготовить блюдо",foodReady:"Блюдо готово, забери его",foodCook:"Готовится",foodAsk:"Мясо добывают на охоте. В день можно приготовить {n} блюда, сегодня осталось",foodStock:"Готовая еда",foodFull:"Полка полная. Сначала съешь готовое.",foodDone:"На сегодня готовка закончена.",cookSure:"Приготовить это блюдо?",cookYes:"Поставить на огонь",cookDone:"Мясо шипит над углями. Блюдо скоро будет готово.",take:"Забрать",takeDone:"Пахнет на весь лагерь. Блюдо ждёт в готовой еде.",eat:"Съесть",eatDone:"Силы возвращаются.",energy:"энергии",sated:"Энергия полная",lack:"не хватает",dishes:{roast:"Жаркое охотника",stew:"Лесная похлёбка",baked:"Запечённое мясо"},tale:"Истории пламени",wish:"Желание у огня",moon:"Лунное пламя",back:"Назад",close:"Закрыть",taleNew:"Огонь хочет рассказать историю",wishNew:"Огонь готов исполнить желание",moonNew:"Можно выбрать благословение",tomorrow:"Завтра",left:"ещё",h:"ч",m:"мин",got:"Получено",gold:"Золото",xp:"Опыт",wishAsk:"Загадать можно одно желание в день. Что попросить у огня?",wishSure:"Загадать это желание?",wishYes:"Загадать",wishDone:"Искра взлетает к небу. Желание исполнено.",moonAsk:"Одно благословение в день на {h} часа. Действует только на победы в Дикой охоте, даже если костёр погас.",moonSure:"Принять это благословение?",moonYes:"Принять",moonDone:"Пламя на миг становится серебряным. Благословение с тобой.",goldAbout:"+{p}% золота",xpAbout:"+{p}% опыта",materialAbout:"Шанс {p}% удвоить каждую шкуру, кость, мясо и коготь",again:"Пламя успокоилось. Новая история будет завтра.",reconnect:"Связь прервалась. Восстанавливаю, ничего не нажимай…",brought:"принесло"},
 stories:[
 {title:"Первая искра",start:"Огонь показывает давнюю зиму. Одинокий волк бредёт сквозь метель и несёт в глиняной чаше последний уголёк. Чаша треснула, уголёк гаснет.",picks:[
  ["Прикрыть уголёк лапами","Уголёк переживает метель. На месте, где волк его опустил, и горит твой костёр. В золе блестят старые монеты."],
  ["Сложить сухую кору","Кора вспыхивает с первого раза. Теперь ты знаешь, как развести огонь даже в снегу."],
  ["Поискать укрытие","Под скалой нашлась сухая пещера. Прежние жильцы оставили в ней тёплую шкуру."]]},
 {title:"Спор двух теней",start:"На бревне у костра сидят две тени и спорят, чья добыча была больше. Одна разводит лапы до самой палатки. Вторая молча разводит шире.",picks:[
  ["Поддержать первую тень","Первая тень сияет от гордости и показывает клык того самого зверя. Клык и правда неплохой."],
  ["Поддержать вторую тень","Вторая тень кивает и признаётся: зверем был очень сердитый заяц. Зато мясом она делится честно."],
  ["Попросить доказательства","Тени смущённо переглядываются и исчезают. На бревне остаётся горсть когтей, все маленькие."]]},
 {title:"Дозор на старой стене",start:"В углях проступает крепость, которой давно нет. На стене стоит молодой дозорный. Он борется со сном, а в лесу один за другим гаснут огни.",picks:[
  ["Подать дозорному знак","Дозорный вздрагивает и трубит в рог. Крепость спасена. Она помнит об этом и возвращает долг золотом."],
  ["Сосчитать погасшие огни","Огней семь, а шагов в темноте восемь. Ты учишься замечать то, что пропускают другие."],
  ["Осмотреть ворота","Засов на воротах почти сломан. Среди обломков лежит кусок хорошей руды для нового."]]},
 {title:"Волк, который не выл",start:"Огонь рассказывает о волке, который никогда не выл на луну. Стая смеялась над ним. Но однажды ночью завыл лес, и ответить ему мог только он.",picks:[
  ["Послушать, что он ответит","Волк говорит лесу одно слово, и ветер стихает. Слово короткое, теперь его знаешь и ты."],
  ["Спросить стаю, почему она смеялась","Стая молчит, потом приносит извинения и угощение. Угощения гораздо больше."],
  ["Пойти на вой леса","Вой идёт из пустого ствола: в нём гуляет ветер. Внутри белеют крепкие кости."]]},
 {title:"Кузница под снегом",start:"Из пламени доносится стук молота. Старый мастер куёт клинок и шепчет: «Не хватает одного удара». Он протягивает молот сквозь огонь.",picks:[
  ["Ударить молотом","Клинок поёт. Мастер доволен и отдаёт остаток железа: ему оно больше не нужно."],
  ["Подсказать, куда бить","Мастер щурится, бьёт и смеётся: «Верно!» За хороший совет он платит монетой."],
  ["Просто смотреть","Ты запоминаешь каждое движение. Дома лапы повторят всё сами."]]},
 {title:"Хвост в огне",start:"Искра прыгает из костра прямо на хвост твоей тени. Тень мечется вокруг бревна, шипит и требует немедленной помощи!",picks:[
  ["Затоптать искру","Тень спасена, хотя хвост теперь короче. Она гордо приносит тебе кость, как настоящая собака. Об этом лучше молчать."],
  ["Дать тени побегать","Тень добегает до кустов и возвращается с чужой шкурой. Откуда та взялась, она не говорит."],
  ["Сделать вид, что это не твоя тень","Тень обиженно садится рядом. Потом ворчит и роняет пару когтей. Кажется, это примирение."]]},
 {title:"Хранитель леса",start:"В огне поднимается огромная фигура с рогами из веток. Это Хранитель леса, каким он был в молодости. Он сажает первое дерево и ищет для него место.",picks:[
  ["Показать место у ручья","Дерево приживается за одну ночь. В его корнях звери прячут припасы, и часть достаётся тебе."],
  ["Показать место на холме","С холма дерево видно отовсюду. Путники оставляют под ним монеты на удачу."],
  ["Спросить, зачем ему лес","«Чтобы было кому рассказывать истории», — отвечает Хранитель. Ты долго думаешь над этими словами."]]},
 {title:"Ночь двух лун",start:"Старики говорят, что однажды над лесом взошли сразу две луны. Огонь показывает ту ночь: одна луна настоящая, а вторая зачем-то спускается к воде.",picks:[
  ["Идти к воде","Вторая луна оказывается отражением огромного щита. Щит рассыпается в лапах, но железо остаётся."],
  ["Остаться под настоящей луной","Звери выходят на поляну и не боятся друг друга. Один из них оставляет тебе клык на память."],
  ["Завыть на обе сразу","Луны растерянно мигают. Вой слышат все соседние стаи, и ты узнаёшь в ответном хоре новые голоса."]]},
 {title:"Повар большой стаи",start:"Огонь пахнет жарким. В пламени суетится повар: стая вот-вот вернётся с охоты, а он забыл, что положил в котёл. Попробовать он боится.",picks:[
  ["Попробовать без спроса","Вкусно! Правда, немного напоминает сапог. Благодарный повар отдаёт лучшие куски мяса."],
  ["Искать на дне котла","На дне лежит сапог. Рядом с ним отличная кость, её повар искал с прошлой зимы."],
  ["Назвать блюдо «Сюрприз»","Стая в восторге и просит добавки. Повар тайком вручает тебе свою долю золота."]]},
 {title:"Кровавый Клык",start:"Пламя темнеет. В нём стоит зверь, которого позже назовут Кровавым Клыком. Он ещё молод, ранен и рычит на каждый шорох.",picks:[
  ["Оставить ему еду и отойти","Зверь ест и не сводит с тебя глаз. Утром на том же месте лежит клык. Похоже на благодарность."],
  ["Посмотреть, как он двигается","Он всегда бережёт левый бок. Однажды это тебе пригодится."],
  ["Обойти его логово","За логовом висят шкуры, брошенные охотниками. Охотники, видно, очень спешили."]]},
 {title:"Мост через туман",start:"Угли складываются в узкий мост. На другой стороне кто-то машет фонарём и зовёт тебя по имени. Голос знакомый, но вспомнить его не выходит.",picks:[
  ["Перейти мост","На той стороне только фонарь и записка: «Спасибо, что идёшь». Под фонарём лежат монеты."],
  ["Спросить, кто это","«Тот, кем ты станешь», — отвечает голос. Фонарь гаснет, а на душе почему-то спокойно."],
  ["Проверить доски лапой","Третья доска трещит. Под ней тайник: кто-то спрятал железо и не вернулся за ним."]]},
 {title:"Самая длинная охота",start:"Огонь показывает старую охотницу и оленя. Они ходят друг за другом много лет. Оба поседели, и оба делают вид, что погоня всё ещё серьёзная.",picks:[
  ["Помочь охотнице","Охотница грозит тебе луком: «Не мешай!» Потом смеётся и отдаёт шкуру из старых запасов."],
  ["Предупредить оленя","Олень кивает: он всё знал. Он выводит тебя к месту, где волки сбрасывают старые когти."],
  ["Сесть и смотреть","К вечеру оба ложатся у одного ручья. Кажется, эту дорогу они проходят вместе уже много лет."]]},
 {title:"Камень с именами",start:"Под костром проступает плоский камень. На нём имена всех, кто когда-либо грелся у этого огня. Последняя строка пустая.",picks:[
  ["Нацарапать своё имя","Камень теплеет под лапой. Коготь, которым ты пишешь, оказывается не твоим: их тут целая горсть."],
  ["Прочитать имена вслух","Огонь вздрагивает на каждом имени. Кто-то невидимый благодарит и кладёт рядом монеты."],
  ["Поднять камень","Под камнем аккуратно сложены кости давних пиров. Хозяева не против, если ты возьмёшь часть."]]},
 {title:"Последний уголёк",start:"Огонь снова показывает метель и волка с треснувшей чашей. Он оборачивается и впервые смотрит прямо на тебя. «Не дай ему погаснуть», — говорит он.",picks:[
  ["Пообещать","Волк кивает и растворяется в снегу. Пламя на миг становится выше, и тебе делается теплее."],
  ["Отдать ему свою чашу","Взамен он оставляет старую. В трещине застряла золотая монета, а за ней ещё несколько."],
  ["Поделиться едой","Волк ест впервые за много дней. На прощание он снимает с шеи клык и вешает его на ветку."]]}]};
const uk={
 ui:{food:"Їжа на багатті",foodNew:"Можна приготувати страву",foodReady:"Страва готова, забери її",foodCook:"Готується",foodAsk:"М’ясо здобувають на полюванні. На день можна приготувати {n} страви, сьогодні лишилося",foodStock:"Готова їжа",foodFull:"Полиця повна. Спершу з’їж готове.",foodDone:"На сьогодні готування закінчено.",cookSure:"Приготувати цю страву?",cookYes:"Поставити на вогонь",cookDone:"М’ясо шкварчить над жаринами. Страва скоро буде готова.",take:"Забрати",takeDone:"Пахне на весь табір. Страва чекає в готовій їжі.",eat:"З’їсти",eatDone:"Сили повертаються.",energy:"енергії",sated:"Енергія повна",lack:"бракує",dishes:{roast:"Печеня мисливця",stew:"Лісова юшка",baked:"Запечене м’ясо"},tale:"Історії полум’я",wish:"Бажання біля вогню",moon:"Місячне полум’я",back:"Назад",close:"Закрити",taleNew:"Вогонь хоче розповісти історію",wishNew:"Вогонь готовий здійснити бажання",moonNew:"Можна обрати благословення",tomorrow:"Завтра",left:"ще",h:"год",m:"хв",got:"Отримано",gold:"Золото",xp:"Досвід",wishAsk:"Загадати можна одне бажання на день. Що попросити у вогню?",wishSure:"Загадати це бажання?",wishYes:"Загадати",wishDone:"Іскра злітає до неба. Бажання здійснено.",moonAsk:"Одне благословення на день на {h} години. Діє лише на перемоги в Дикому полюванні, навіть якщо багаття згасло.",moonSure:"Прийняти це благословення?",moonYes:"Прийняти",moonDone:"Полум’я на мить стає срібним. Благословення з тобою.",goldAbout:"+{p}% золота",xpAbout:"+{p}% досвіду",materialAbout:"Шанс {p}% подвоїти кожну шкуру, кістку, м’ясо та кіготь",again:"Полум’я заспокоїлося. Нова історія буде завтра.",reconnect:"Зв’язок перервався. Відновлюю, нічого не натискай…",brought:"принесло"},
 stories:[
 {title:"Перша іскра",start:"Вогонь показує давню зиму. Самотній вовк бреде крізь хуртовину й несе в глиняній чаші останню жаринку. Чаша тріснула, жаринка згасає.",picks:[
  ["Прикрити жаринку лапами","Жаринка переживає хуртовину. На місці, де вовк її опустив, і горить твоє багаття. У попелі блищать старі монети."],
  ["Скласти суху кору","Кора спалахує з першого разу. Тепер ти знаєш, як розвести вогонь навіть у снігу."],
  ["Пошукати укриття","Під скелею знайшлася суха печера. Колишні мешканці залишили в ній теплу шкуру."]]},
 {title:"Суперечка двох тіней",start:"На колоді біля багаття сидять дві тіні й сперечаються, чия здобич була більшою. Одна розводить лапи аж до намету. Друга мовчки розводить ширше.",picks:[
  ["Підтримати першу тінь","Перша тінь сяє від гордощів і показує ікло того самого звіра. Ікло й справді непогане."],
  ["Підтримати другу тінь","Друга тінь киває і зізнається: звіром був дуже сердитий заєць. Зате м’ясом вона ділиться чесно."],
  ["Попросити докази","Тіні зніяковіло перезираються і зникають. На колоді лишається жменя кігтів, усі маленькі."]]},
 {title:"Варта на старій стіні",start:"У жаринах проступає фортеця, якої давно немає. На стіні стоїть молодий вартовий. Він бореться зі сном, а в лісі один за одним гаснуть вогні.",picks:[
  ["Подати вартовому знак","Вартовий здригається і сурмить у ріг. Фортецю врятовано. Вона пам’ятає про це й повертає борг золотом."],
  ["Порахувати згаслі вогні","Вогнів сім, а кроків у темряві вісім. Ти вчишся помічати те, що пропускають інші."],
  ["Оглянути браму","Засув на брамі майже зламаний. Серед уламків лежить шматок доброї руди для нового."]]},
 {title:"Вовк, який не вив",start:"Вогонь розповідає про вовка, який ніколи не вив на місяць. Зграя сміялася з нього. Та однієї ночі завив ліс, і відповісти йому міг лише він.",picks:[
  ["Послухати, що він відповість","Вовк каже лісові одне слово, і вітер стихає. Слово коротке, тепер його знаєш і ти."],
  ["Спитати зграю, чому вона сміялася","Зграя мовчить, потім приносить вибачення і частування. Частування значно більше."],
  ["Піти на виття лісу","Виття йде з порожнього стовбура: у ньому гуляє вітер. Усередині біліють міцні кістки."]]},
 {title:"Кузня під снігом",start:"З полум’я долинає стукіт молота. Старий майстер кує клинок і шепоче: «Бракує одного удару». Він простягає молот крізь вогонь.",picks:[
  ["Вдарити молотом","Клинок співає. Майстер задоволений і віддає рештки заліза: йому воно більше не потрібне."],
  ["Підказати, куди бити","Майстер мружиться, б’є і сміється: «Влучно!» За добру пораду він платить монетою."],
  ["Просто дивитися","Ти запам’ятовуєш кожен рух. Удома лапи повторять усе самі."]]},
 {title:"Хвіст у вогні",start:"Іскра стрибає з багаття просто на хвіст твоєї тіні. Тінь гасає навколо колоди, сичить і вимагає, негайної допомоги!",picks:[
  ["Затоптати іскру","Тінь врятовано, хоча хвіст тепер коротший. Вона гордо приносить тобі кістку, як справжній собака. Про це краще мовчати."],
  ["Дати тіні побігати","Тінь добігає до кущів і повертається з чужою шкурою. Звідки та взялася, вона не каже."],
  ["Удати, що це не твоя тінь","Тінь ображено сідає поруч. Потім бурчить і впускає пару кігтів. Здається, це примирення."]]},
 {title:"Хранитель лісу",start:"У вогні здіймається величезна постать із рогами з гілля. Це Хранитель лісу, яким він був замолоду. Він садить перше дерево й шукає для нього місце.",picks:[
  ["Показати місце біля струмка","Дерево приживається за одну ніч. У його корінні звірі ховають припаси, і частина дістається тобі."],
  ["Показати місце на пагорбі","З пагорба дерево видно звідусіль. Мандрівники залишають під ним монети на щастя."],
  ["Спитати, навіщо йому ліс","«Щоб було кому розповідати історії», — відповідає Хранитель. Ти довго думаєш над цими словами."]]},
 {title:"Ніч двох місяців",start:"Старі кажуть, що колись над лісом зійшли одразу два місяці. Вогонь показує ту ніч: один місяць справжній, а другий навіщось спускається до води.",picks:[
  ["Іти до води","Другий місяць виявляється відблиском величезного щита. Щит розсипається в лапах, але залізо лишається."],
  ["Лишитися під справжнім місяцем","Звірі виходять на галявину й не бояться одне одного. Хтось із них залишає тобі ікло на згадку."],
  ["Завити на обидва одразу","Місяці розгублено блимають. Виття чують усі сусідні зграї, і ти впізнаєш у відповіді нові голоси."]]},
 {title:"Кухар великої зграї",start:"Вогонь пахне печенею. У полум’ї метушиться кухар: зграя ось-ось повернеться з полювання, а він забув, що поклав у казан. Скуштувати він боїться.",picks:[
  ["Скуштувати самостійно","Смачно! Щоправда, трохи нагадує чобіт. Вдячний кухар віддає найкращі шматки м’яса."],
  ["Шукати на дні казана","На дні лежить чобіт. Поруч із ним чудова кістка, її кухар шукав ще з минулої зими."],
  ["Назвати страву «Сюрприз»","Зграя в захваті й просить добавки. Кухар потай вручає тобі свою частку золота."]]},
 {title:"Криваве Ікло",start:"Полум’я темніє. У ньому стоїть звір, якого згодом назвуть Кривавим Іклом. Він ще молодий, поранений і гарчить на кожен шурхіт.",picks:[
  ["Залишити йому їжу й відійти","Звір їсть і не зводить із тебе очей. Уранці на тому ж місці лежить ікло. Схоже на подяку."],
  ["Подивитися, як він рухається","Він завжди береже лівий бік. Колись це тобі знадобиться."],
  ["Обійти його лігво","За лігвом висять шкури, які покинули мисливці. Мисливці, видно, дуже поспішали."]]},
 {title:"Міст крізь туман",start:"Жарини складаються у вузький міст. На тому боці хтось махає ліхтарем і кличе тебе на ім’я. Голос знайомий, але пригадати його не вдається.",picks:[
  ["Перейти міст","На тому боці лише ліхтар і записка: «Дякую, що йдеш». Під ліхтарем лежать монети."],
  ["Спитати, хто це","«Той, ким ти станеш», — відповідає голос. Ліхтар гасне, а на душі чомусь спокійно."],
  ["Перевірити дошки лапою","Третя дошка тріщить. Під нею схованка: хтось заховав залізо й не повернувся по нього."]]},
 {title:"Найдовше полювання",start:"Вогонь показує стару мисливицю та оленя. Вони ходять одне за одним багато років. Обоє посивіли, і обоє вдають, що погоня досі серйозна.",picks:[
  ["Допомогти мисливиці","Мисливиця свариться на тебе луком: «Не заважай!» Потім сміється й віддає шкуру зі старих запасів."],
  ["Попередити оленя","Олень киває: він усе знав. Він виводить тебе до місця, де вовки скидають старі кігті."],
  ["Сісти й дивитися","Надвечір обоє лягають біля одного струмка. Здається, цю дорогу вони проходять разом уже багато років."]]},
 {title:"Камінь з іменами",start:"Під багаттям проступає плаский камінь. На ньому імена всіх, хто будь-коли грівся біля цього вогню. Останній рядок порожній.",picks:[
  ["Надряпати своє ім’я","Камінь теплішає під лапою. Кіготь, яким ти пишеш, виявляється не твоїм: їх тут ціла жменя."],
  ["Прочитати імена вголос","Вогонь здригається на кожному імені. Хтось невидимий дякує й кладе поруч монети."],
  ["Підняти камінь","Під каменем акуратно складені кістки давніх бенкетів. Господарі не проти, якщо ти візьмеш частину."]]},
 {title:"Остання жаринка",start:"Вогонь знову показує хуртовину й вовка з тріснутою чашею. Він обертається і вперше дивиться просто на тебе. «Не дай їй згаснути», — каже він.",picks:[
  ["Пообіцяти","Вовк киває і розчиняється в снігу. Полум’я на мить стає вищим, і тобі теплішає."],
  ["Віддати йому свою чашу","Натомість він залишає стару. У тріщині застрягла золота монета, а за нею ще кілька."],
  ["Поділитися їжею","Вовк їсть уперше за багато днів. На прощання він знімає з шиї ікло й вішає його на гілку."]]}]};
const en={
 ui:{food:"Food on the fire",foodNew:"You can cook a dish",foodReady:"The dish is ready, take it",foodCook:"Cooking",foodAsk:"Meat comes from hunting. You can cook {n} dishes a day, left today:",foodStock:"Ready food",foodFull:"The shelf is full. Eat something first.",foodDone:"No more cooking today.",cookSure:"Cook this dish?",cookYes:"Put it on the fire",cookDone:"The meat sizzles over the embers. The dish will be ready soon.",take:"Take it",takeDone:"The whole camp smells of it. The dish waits among the ready food.",eat:"Eat",eatDone:"Your strength returns.",energy:"energy",sated:"Energy is full",lack:"not enough",dishes:{roast:"Hunter’s roast",stew:"Forest stew",baked:"Baked meat"},tale:"Tales of the flame",wish:"A wish by the fire",moon:"Moon flame",back:"Back",close:"Close",taleNew:"The fire has a story to tell",wishNew:"The fire is ready to grant a wish",moonNew:"Choose a blessing",tomorrow:"Tomorrow",left:"left:",h:"h",m:"min",got:"Received",gold:"Gold",xp:"Experience",wishAsk:"One wish a day. What will you ask of the fire?",wishSure:"Make this wish?",wishYes:"Make a wish",wishDone:"A spark flies up to the sky. Your wish is granted.",moonAsk:"One blessing a day for {h} hours. It works only for Wild hunt victories, even when the fire is out.",moonSure:"Accept this blessing?",moonYes:"Accept",moonDone:"For a moment the flame turns silver. The blessing is with you.",goldAbout:"+{p}% gold",xpAbout:"+{p}% experience",materialAbout:"A {p}% chance to double every hide, bone, meat and claw",again:"The flame has settled. A new story comes tomorrow.",reconnect:"Connection lost. Restoring it, please don’t tap anything…",brought:"brought"},
 stories:[
 {title:"The first spark",start:"The fire shows a winter of long ago. A lone wolf trudges through the blizzard with the last ember in a clay bowl. The bowl is cracked, the ember is fading.",picks:[
  ["Shield the ember with your paws","The ember survives the blizzard. Your fire burns on the very spot where the wolf set it down. Old coins glint in the ash."],
  ["Pile up dry bark","The bark catches at once. Now you know how to start a fire even in the snow."],
  ["Look for shelter","There is a dry cave under the rock. Those who lived there left a warm hide behind."]]},
 {title:"Two shadows argue",start:"Two shadows sit on the log and argue whose catch was bigger. One spreads its paws as far as the tent. The other silently spreads them wider.",picks:[
  ["Back the first shadow","The first shadow beams with pride and shows a fang of that very beast. The fang really is not bad."],
  ["Back the second shadow","The second shadow nods and confesses: the beast was a very angry hare. Still, it shares the meat fairly."],
  ["Ask for proof","The shadows exchange embarrassed looks and vanish. A handful of claws is left on the log, all of them small."]]},
 {title:"Watch on the old wall",start:"A fortress long gone appears in the embers. A young sentry stands on the wall. He fights off sleep while the lights in the forest go out one by one.",picks:[
  ["Signal to the sentry","The sentry starts and blows his horn. The fortress is saved. It remembers, and pays its debt in gold."],
  ["Count the dead lights","There are seven lights but eight sets of steps in the dark. You learn to notice what others miss."],
  ["Inspect the gate","The bolt of the gate is almost broken. Among the splinters lies a piece of good ore for a new one."]]},
 {title:"The wolf who never howled",start:"The fire tells of a wolf who never howled at the moon. The pack laughed at him. But one night the forest itself howled, and only he could answer.",picks:[
  ["Listen to his answer","The wolf says one word to the forest, and the wind falls. It is a short word, and now you know it too."],
  ["Ask the pack why it laughed","The pack is silent, then brings an apology and a treat. The treat is much bigger."],
  ["Follow the howl","It was not the forest but the wind in a hollow trunk. Strong bones gleam white inside it."]]},
 {title:"The forge under the snow",start:"A hammer rings in the flames. An old master is forging a blade and whispers: “One blow is missing.” He holds the hammer out to you through the fire.",picks:[
  ["Strike with the hammer","The blade sings. The master is pleased and gives you the leftover iron: he no longer needs it."],
  ["Tell him where to strike","The master squints, strikes and laughs: “Right!” He pays for good advice in coin."],
  ["Just watch","You remember every move. At home your paws will repeat them all."]]},
 {title:"A tail on fire",start:"A spark leaps from the fire right onto the tail of your shadow. The shadow races around the log, hisses and demands that you do something!",picks:[
  ["Stamp out the spark","The shadow is saved, though its tail is shorter now. It proudly brings you a bone, like a real dog. Better not mention it."],
  ["Let the shadow run","The shadow runs to the bushes and returns with somebody’s hide. Where it came from, it will not say."],
  ["Pretend it is not yours","The shadow sits down in a huff. Then it grumbles and drops a couple of claws. That seems to be a truce."]]},
 {title:"The Forest Keeper",start:"A huge figure with antlers of branches rises in the fire. It is the Forest Keeper in his youth. He is planting the first tree and looking for its place.",picks:[
  ["Point to the stream","The tree takes root overnight. Beasts hide their supplies among its roots, and a share is yours."],
  ["Point to the hill","The tree on the hill is seen from everywhere. Travellers leave coins under it for luck."],
  ["Ask why he needs a forest","“So there is someone to tell stories to,” says the Keeper. You think about these words for a long time."]]},
 {title:"The night of two moons",start:"The old ones say two moons once rose over the forest. The fire shows that night: one moon is real, and the other is for some reason going down to the water.",picks:[
  ["Go to the water","The second moon is the gleam of a huge shield. The shield falls apart in your paws, but the iron remains."],
  ["Stay under the real moon","Beasts come out to the glade and do not fear each other. One of them leaves you a fang to remember it by."],
  ["Howl at both of them","The moons blink in confusion. Every pack nearby hears the howl, and you make out new voices in the reply."]]},
 {title:"Cook of the great pack",start:"The fire smells of roast. A cook bustles in the flames: the pack is about to return, and he forgot what he put in the pot. He is afraid to taste it.",picks:[
  ["Taste it yourself","Delicious! A little like a boot, though. The grateful cook gives you the best cuts of meat."],
  ["Search the bottom of the pot","There is a boot at the bottom. Next to it lies a fine bone the cook has been missing since last winter."],
  ["Name the dish “Surprise”","The pack loves it and asks for more. The cook quietly hands you his share of the gold."]]},
 {title:"Blood Fang",start:"The flames darken. In them stands a beast that will later be called Blood Fang. He is still young, wounded, and growls at every rustle.",picks:[
  ["Leave him food and step back","The beast eats without taking his eyes off you. In the morning a fang lies there. Not a threat but a sign."],
  ["Watch how he moves","He always guards his left side. One day this will come in handy."],
  ["Go around his den","Behind the den hang hides left by hunters. The hunters must have been in a great hurry."]]},
 {title:"The bridge in the fog",start:"The embers form a narrow bridge. On the far side someone waves a lantern and calls your name. The voice is familiar, but you cannot place it.",picks:[
  ["Cross the bridge","On the far side there is only a lantern and a note: “Thank you for walking on.” Coins lie under the lantern."],
  ["Ask who it is","“The one you will become,” says the voice. The lantern goes out, and somehow you feel calm."],
  ["Test the boards with a paw","The third board creaks. Under it is a cache: someone hid iron and never came back for it."]]},
 {title:"The longest hunt",start:"The fire shows an old huntress and a deer. They have followed each other for years. Both have gone grey, and both pretend the chase is still serious.",picks:[
  ["Help the huntress","The huntress shakes her bow at you: “Stay out of it!” Then she laughs and gives you a hide from her old stock."],
  ["Warn the deer","The deer nods: he knew it all along. He leads you to the place where wolves shed old claws."],
  ["Sit down and watch","By evening both lie down by the same stream. It looks like they have walked this road together for many years."]]},
 {title:"The stone of names",start:"A flat stone shows under the fire. It bears the names of all who ever warmed themselves here. The last line is empty.",picks:[
  ["Scratch your name","The stone grows warm under your paw. The claw you write with is not your own: there is a whole handful here."],
  ["Read the names aloud","The fire shivers at every name. Someone unseen thanks you and lays coins beside you."],
  ["Lift the stone","The bones of old feasts are neatly stacked under the stone. The hosts do not mind if you take some."]]},
 {title:"The last ember",start:"The fire shows the blizzard again and the wolf with the cracked bowl. He turns and for the first time looks straight at you. “Do not let it die,” he says.",picks:[
  ["Give your word","The wolf nods and melts into the snow. For a moment the flame grows taller, and you feel warmer."],
  ["Give him your bowl","He leaves the old one in return. A gold coin is stuck in the crack, and there are a few more behind it."],
  ["Share your food","The wolf eats for the first time in days. In farewell he takes a fang from his neck and hangs it on a branch."]]}]};
const fr={
 ui:{food:"Cuisine au feu",foodNew:"Tu peux préparer un plat",foodReady:"Le plat est prêt, prends-le",foodCook:"En cuisson",foodAsk:"La viande vient de la chasse. Tu peux cuisiner {n} plats par jour, reste aujourd’hui :",foodStock:"Plats prêts",foodFull:"L’étagère est pleine. Mange d’abord quelque chose.",foodDone:"Plus de cuisine aujourd’hui.",cookSure:"Préparer ce plat ?",cookYes:"Mettre sur le feu",cookDone:"La viande grésille sur les braises. Le plat sera bientôt prêt.",take:"Prendre",takeDone:"Tout le camp en sent l’odeur. Le plat attend parmi les plats prêts.",eat:"Manger",eatDone:"Tes forces reviennent.",energy:"énergie",sated:"L’énergie est pleine",lack:"pas assez",dishes:{roast:"Rôti du chasseur",stew:"Ragoût de la forêt",baked:"Viande cuite"},tale:"Récits de la flamme",wish:"Un vœu près du feu",moon:"Flamme lunaire",back:"Retour",close:"Fermer",taleNew:"Le feu a une histoire à raconter",wishNew:"Le feu est prêt à exaucer un vœu",moonNew:"Choisis une bénédiction",tomorrow:"Demain",left:"reste :",h:"h",m:"min",got:"Reçu",gold:"Or",xp:"Expérience",wishAsk:"Un vœu par jour. Que demandes-tu au feu ?",wishSure:"Faire ce vœu ?",wishYes:"Faire le vœu",wishDone:"Une étincelle monte vers le ciel. Ton vœu est exaucé.",moonAsk:"Une bénédiction par jour pour {h} heures. Elle agit seulement sur les victoires en Chasse sauvage, même quand le feu est éteint.",moonSure:"Accepter cette bénédiction ?",moonYes:"Accepter",moonDone:"Un instant, la flamme devient argentée. La bénédiction est avec toi.",goldAbout:"+{p}% d’or",xpAbout:"+{p}% d’expérience",materialAbout:"{p}% de chance de doubler chaque peau, os, viande et griffe",again:"La flamme s’est calmée. Une nouvelle histoire viendra demain.",reconnect:"Connexion perdue. On la rétablit, ne touche à rien…",brought:"a donné"},
 stories:[
 {title:"La première étincelle",start:"Le feu montre un hiver d’autrefois. Un loup solitaire avance dans la tempête, la dernière braise dans un bol d’argile. Le bol est fendu, la braise faiblit.",picks:[
  ["Protéger la braise avec tes pattes","La braise survit à la tempête. Ton feu brûle à l’endroit même où le loup l’a posée. De vieilles pièces brillent dans la cendre."],
  ["Entasser de l’écorce sèche","L’écorce prend aussitôt. Tu sais maintenant faire du feu même dans la neige."],
  ["Chercher un abri","Il y a une grotte sèche sous le rocher. Ceux qui y vivaient ont laissé une peau chaude."]]},
 {title:"Deux ombres se disputent",start:"Deux ombres assises sur la bûche se disputent : qui a pris la plus grosse proie ? L’une écarte les pattes jusqu’à la tente. L’autre, sans un mot, les écarte encore plus.",picks:[
  ["Soutenir la première ombre","La première ombre rayonne de fierté et montre un croc de cette bête. Le croc n’est vraiment pas mal."],
  ["Soutenir la deuxième ombre","La deuxième ombre hoche la tête et avoue : la bête était un lièvre très en colère. Mais elle partage la viande honnêtement."],
  ["Demander une preuve","Les ombres se regardent, gênées, et disparaissent. Il reste sur la bûche une poignée de griffes, toutes petites."]]},
 {title:"La garde du vieux mur",start:"Une forteresse disparue apparaît dans les braises. Un jeune guetteur se tient sur le mur. Il lutte contre le sommeil, tandis que les lumières de la forêt s’éteignent une à une.",picks:[
  ["Faire signe au guetteur","Le guetteur sursaute et sonne du cor. La forteresse est sauvée. Elle s’en souvient et paie sa dette en or."],
  ["Compter les lumières éteintes","Il y a sept lumières, mais huit pas dans le noir. Tu apprends à voir ce qui échappe aux autres."],
  ["Examiner la porte","Le verrou de la porte est presque brisé. Parmi les éclats, un morceau de bon minerai pour en faire un neuf."]]},
 {title:"Le loup qui ne hurlait jamais",start:"Le feu parle d’un loup qui ne hurlait jamais à la lune. La meute riait de lui. Mais une nuit, la forêt elle-même hurla, et lui seul sut répondre.",picks:[
  ["Écouter sa réponse","Le loup dit un seul mot à la forêt, et le vent tombe. C’est un mot court, et maintenant tu le connais aussi."],
  ["Demander pourquoi on riait de lui","La meute se tait, puis apporte des excuses et un régal. Le régal est bien plus gros."],
  ["Suivre le hurlement","C’était le vent dans un tronc creux. Des os solides y brillent, tout blancs."]]},
 {title:"La forge sous la neige",start:"Un marteau sonne dans les flammes. Un vieux maître forge une lame et murmure : « Il manque un coup. » À travers le feu, il te tend le marteau.",picks:[
  ["Frapper avec le marteau","La lame chante. Le maître est content et te donne le fer qui reste : il n’en a plus besoin."],
  ["Lui dire où frapper","Le maître plisse les yeux, frappe et rit : « Juste ! » Il paie les bons conseils en pièces."],
  ["Simplement regarder","Tu retiens chaque geste. Chez toi, tes pattes les referont tous."]]},
 {title:"La queue en feu",start:"Une étincelle saute du feu droit sur la queue de ton ombre. L’ombre court autour de la bûche, siffle et exige que tu fasses quelque chose !",picks:[
  ["Écraser l’étincelle","L’ombre est sauvée, même si sa queue est plus courte. Fière, elle t’apporte un os, comme un vrai chien. Mieux vaut ne pas le lui dire."],
  ["Laisser courir l’ombre","L’ombre file vers les buissons et revient avec la peau de quelqu’un. D’où elle vient, elle ne le dira pas."],
  ["Faire comme si de rien n’était","L’ombre s’assoit, vexée. Puis elle grogne et laisse tomber deux griffes. La paix est faite, semble-t-il."]]},
 {title:"Le Gardien de la forêt",start:"Une immense silhouette aux bois de branches se lève dans le feu. C’est le Gardien de la forêt dans sa jeunesse. Il plante le premier arbre et lui cherche une place.",picks:[
  ["Montrer le ruisseau","L’arbre prend racine en une nuit. Les bêtes cachent leurs réserves entre ses racines, et une part est à toi."],
  ["Montrer la colline","L’arbre de la colline se voit de partout. Les voyageurs laissent des pièces dessous, pour la chance."],
  ["Demander à quoi sert une forêt","« À avoir quelqu’un à qui raconter des histoires », dit le Gardien. Tu penses longtemps à ces mots."]]},
 {title:"La nuit des deux lunes",start:"Les anciens disent que deux lunes se levèrent un jour sur la forêt. Le feu montre cette nuit : une lune est vraie, l’autre descend, on ne sait pourquoi, vers l’eau.",picks:[
  ["Aller vers l’eau","La deuxième lune est l’éclat d’un immense bouclier. Il tombe en morceaux dans tes pattes, mais le fer reste."],
  ["Rester sous la vraie lune","Les bêtes sortent dans la clairière sans se craindre. L’une d’elles te laisse un croc en souvenir."],
  ["Hurler vers les deux","Les lunes clignotent, troublées. Toutes les meutes voisines entendent, et tu reconnais de nouvelles voix dans la réponse."]]},
 {title:"Le cuisinier de la grande meute",start:"Le feu sent le rôti. Un cuisinier s’agite dans les flammes : la meute va rentrer, et il a oublié ce qu’il a mis dans la marmite. Il a peur d’y goûter.",picks:[
  ["Goûter toi-même","Délicieux ! Un petit goût de botte, tout de même. Reconnaissant, le cuisinier te donne les meilleurs morceaux de viande."],
  ["Fouiller le fond de la marmite","Au fond, il y a une botte. À côté, un bel os que le cuisinier cherche depuis l’hiver dernier."],
  ["Nommer le plat « Surprise »","La meute adore et en redemande. Sans bruit, le cuisinier te glisse sa part d’or."]]},
 {title:"Croc sanglant",start:"Les flammes s’assombrissent. Une bête s’y tient, celle qu’on appellera plus tard Croc sanglant. Elle est encore jeune, blessée, et gronde au moindre bruit.",picks:[
  ["Laisser à manger et reculer","La bête mange sans te quitter des yeux. Au matin, un croc est posé là, comme un signe."],
  ["Observer ses gestes","Elle protège toujours son côté gauche. Un jour, cela servira."],
  ["Contourner sa tanière","Derrière la tanière pendent des peaux laissées par des chasseurs. Ils devaient être très pressés."]]},
 {title:"Le pont dans le brouillard",start:"Les braises dessinent un pont étroit. De l’autre côté, quelqu’un agite une lanterne et t’appelle par ton nom. La voix est familière, mais tu ne sais plus à qui elle est.",picks:[
  ["Traverser le pont","De l’autre côté, il n’y a qu’une lanterne et un mot : « Merci d’avoir continué. » Des pièces sont posées sous la lanterne."],
  ["Demander qui est là","« Celui que tu deviendras », dit la voix. La lanterne s’éteint, et tu te sens étrangement calme."],
  ["Tester les planches d’une patte","La troisième planche grince. Dessous, une cachette : quelqu’un y a mis du fer et n’est jamais revenu."]]},
 {title:"La plus longue chasse",start:"Le feu montre une vieille chasseresse et un cerf. Ils se suivent depuis des années. Tous deux ont grisonné, et tous deux font semblant de prendre la poursuite au sérieux.",picks:[
  ["Aider la chasseresse","La chasseresse te menace de son arc : « Ne t’en mêle pas ! » Puis elle rit et te donne une peau de ses vieilles réserves."],
  ["Prévenir le cerf","Le cerf hoche la tête : il le savait depuis longtemps. Il te mène là où les loups perdent leurs vieilles griffes."],
  ["S’asseoir et regarder","Le soir, tous deux se couchent près du même ruisseau. On dirait qu’ils font route ensemble depuis bien des années."]]},
 {title:"La pierre des noms",start:"Une pierre plate apparaît sous le feu. Elle porte les noms de tous ceux qui se sont réchauffés ici. La dernière ligne est vide.",picks:[
  ["Graver ton nom","La pierre se réchauffe sous ta patte. La griffe avec laquelle tu écris n’est pas la tienne : il y en a toute une poignée ici."],
  ["Lire les noms à voix haute","Le feu tressaille à chaque nom. Quelqu’un d’invisible te remercie et pose des pièces à côté de toi."],
  ["Soulever la pierre","Les os d’anciens festins sont bien rangés sous la pierre. Les hôtes veulent bien que tu en prennes."]]},
 {title:"La dernière braise",start:"Le feu montre de nouveau la tempête et le loup au bol fendu. Il se retourne et, pour la première fois, te regarde droit dans les yeux. « Ne la laisse pas mourir », dit-il.",picks:[
  ["Donner ta parole","Le loup hoche la tête et se fond dans la neige. Un instant, la flamme grandit, et tu as plus chaud."],
  ["Lui donner ton bol","Il te laisse l’ancien en échange. Une pièce d’or est coincée dans la fente, et il y en a d’autres derrière."],
  ["Partager ton repas","Le loup mange pour la première fois depuis des jours. En adieu, il prend un croc à son cou et l’accroche à une branche."]]}]};
const texts={ru,uk,en,fr};
export const flameText=language=>texts[language]??ru;
