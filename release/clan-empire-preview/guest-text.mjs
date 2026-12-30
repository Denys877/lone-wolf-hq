// The stories of the night guest. Button order matches GIFTS in guest.mjs. The texts
// never assume whether the player is a wolf or a she-wolf.
const ru={
 ui:{tracks:"Следы ночного гостя",close:"Закрыть",gift:"Награда",got:"Получено",gold:"Золото",xp:"Опыт",tomorrow:"Следы исчезли. Новый гость придёт завтра.",end:"Следы исчезли. Все истории рассказаны.",reconnect:"Связь прервалась. Восстанавливаю, ничего не нажимай…"},
 stories:[
 {title:"Странник без дороги",start:"У костра появляются чужие следы. Из темноты выходит странник в рваном плаще. Он просит указать дорогу к старому перевалу, но называет тропу, которой давно нет.",picks:[
  ["Показать новую тропу","Странник благодарит за помощь и оставляет несколько монет у костра."],
  ["Расспросить о перевале","Странник рассказывает о забытых дорогах. Теперь ты знаешь больше о ночном лесу."],
  ["Предложить ночлег","Утром странник исчезает. На его месте лежит крепкий звериный клык."]]},
 {title:"Маленький следопыт",start:"За палаткой слышится тихое шуршание. Из кустов выглядывает заблудившийся волчонок. Он пытается выглядеть грозно, но его хвост выдаёт испуг.",picks:[
  ["Научить искать следы","Волчонок быстро учится отличать следы зверей. Заодно ты замечаешь несколько полезных примет."],
  ["Проводить к родным","Стая встречает волчонка у ручья. Старшие благодарят тебя и делятся запасами."],
  ["Угостить у костра","Вскоре приходит мать волчонка. В благодарность она оставляет немного золота."]]},
 {title:"Тень у старой сосны",start:"Между деревьями движется высокая тень. Она повторяет каждый твой шаг, но не приближается. Возле сосны лежит камень с тремя глубокими царапинами.",picks:[
  ["Коснуться камня","Тень исчезает. Под камнем открывается тайник с железной рудой."],
  ["Обойти камень три раза","Камень тихо поворачивается. Под ним лежит старый кошель с золотом."],
  ["Повторить движения тени","Тень показывает забытый охотничий приём. Ты запоминаешь каждое движение."]]},
 {title:"Возвращение странника",start:{
  a:"У костра снова появляется странник в рваном плаще. Новая тропа привела его прямо к перевалу. Теперь у него есть карта с отметкой возле старого дуба.",
  b:"Знакомый странник выходит из леса. Он помнит твои вопросы о перевале. Сегодня у него есть ответ: за старым дубом скрыта забытая тропа.",
  c:"У костра появляется знакомый странник. Он помнит тёплый ночлег. В благодарность он предлагает открыть тайну старого дуба."},picks:[
  ["Помочь собраться в путь","Странник затягивает последний узел на мешке, благодарит и оставляет немного золота."],
  ["Попросить рассказ о дороге","Странник объясняет, как находить путь даже в густом тумане. Эти знания пригодятся в лесу."],
  ["Пойти к старому дубу","Под корнями дуба находится тайник. Внутри лежит железная руда, оставленная древними путниками."]]},
 {title:"Торговец тишиной",start:"К костру подходит торговец с огромным мешком. Он уверяет, что продаёт настоящую лесную тишину. Но мешок громко храпит и время от времени подпрыгивает.",picks:[
  ["Заглянуть в мешок","Внутри спит маленький кабан. Торговец краснеет от смущения и дарит тебе хорошую шкуру за сохранение тайны."],
  ["Разбудить тишину","Кабан просыпается и убегает. Торговец хохочет и угощает тебя вяленым мясом из дорожных запасов."],
  ["Попросить урок торговли","Торговец объясняет, как продать пустой мешок за полную цену. Теперь ты знаешь одну хитрость, хотя пользоваться ею необязательно."]]},
 {title:"Старый волк у огня",start:"К костру подходит седой волк с деревянным посохом. Он долго смотрит на пламя, а затем говорит: «Огонь помнит больше, чем мы». На посохе вырезан знак полумесяца.",picks:[
  ["Выслушать старого волка","Старый волк рассказывает о забытых охотничьих тропах. Ты узнаёшь, как находить дорогу даже без лунного света."],
  ["Спросить о посохе","Старый волк показывает метку охотников. По ней удаётся найти старый навес с запасом крепких звериных костей."],
  ["Предложить место у костра","Старый волк благодарит за тепло и делится вяленым мясом из дорожного мешка. Он обещает однажды вернуться."]]},
 {title:"Ворон с важным видом",start:"На доску заданий садится огромный ворон. К его лапе привязана записка: «Срочно! Нужен самый мудрый волк!» Ворон важно каркает и ждёт ответа.",picks:[
  ["Прочитать послание","В записке загадка о лесных зверях. Ответ открывает тебе старую хитрость следопытов. Ворон одобрительно каркает."],
  ["Попросить награду","Ворон важно кивает и роняет к твоим лапам звериный клык. Похоже, он считает себя очень щедрым."],
  ["Ответить карканьем","Ворон удивлённо замолкает, затем ведёт тебя к оставленной охотниками корзине с мясом. Видимо, ответ ему понравился."]]},
 {title:"Олень в колючках",start:"Неподалёку от лагеря слышится тяжёлое дыхание. Молодой олень запутался в колючих ветках. Он пытается освободиться, но ветки держат крепко.",picks:[
  ["Освободить оленя","Олень выбирается из зарослей и убегает. Среди веток обнаруживается старая шкура, оставленная охотниками."],
  ["Найти безопасный проход","Удаётся найти узкий проход между кустами. Олень выбирается сам, а ты узнаёшь новую тропу через густой лес."],
  ["Позвать лесного сторожа","Сторож освобождает оленя и благодарит за помощь. В награду он отдаёт крепкие звериные когти из своей коллекции."]]},
 {title:"Незнакомка в тумане",start:"Из ночного тумана выходит волчица в сером плаще. Её глаза отражают лунный свет. Она кладёт возле костра чёрный камень и просит сохранить его до следующей встречи.",picks:[
  ["Спрятать камень у костра","Незнакомка благодарит за осторожность и оставляет звериный клык. Чёрный камень ждёт её возвращения."],
  ["Спросить о камне","Волчица рассказывает о древних знаках и забытых тропах. Ты узнаёшь, как читать метки на старых деревьях."],
  ["Предложить укрытие","Незнакомка соглашается отдохнуть у огня. Перед уходом она оставляет мягкую шкуру в благодарность за гостеприимство."]]},
 {title:"Кузнец без молота",start:"К костру приходит усталый кузнец. За поясом у него пустая петля. «Молот потерял, зато нашёл три подковы», — ворчит он. Из мешка доносится звон железа.",picks:[
  ["Помочь найти молот","Молот обнаруживается возле ручья. Обрадованный кузнец отдаёт часть запасной железной руды."],
  ["Предложить новый способ","Кузнец пробует работать тяжёлым камнем. Получается криво, зато весело. Ты узнаёшь несколько полезных кузнечных приёмов."],
  ["Спросить о подковах","Кузнец признаётся, что подковы нашёл на старой тропе. Он смеётся и угощает тебя мясом из дорожного мешка."]]},
 {title:"Последний урок",start:{
  a:"Седой волк возвращается к костру. Он помнит, как внимательно ты слушаешь рассказы. Сегодня он предлагает проверить один старый охотничий секрет.",
  b:"Седой волк снова появляется у костра. Он помнит твой интерес к знаку на посохе. Сегодня старый гость предлагает раскрыть тайну полумесяца.",
  c:"У костра появляется знакомый седой волк. Он помнит тёплое место у огня. Сегодня он хочет поделиться последним уроком."},picks:[
  ["Найти старую метку","Возле древнего дерева обнаруживается заброшенная охотничья стоянка. Внутри лежат крепкие звериные кости."],
  ["Попросить памятный подарок","Старый волк достаёт из дорожного мешка звериные когти. «Пусть напоминают: сила без мудрости мало стоит», — говорит он."],
  ["Пройти испытание","Старый волк учит замечать движение даже в полной темноте. Этот навык пригодится на охоте."]]},
 {title:"Голос под землёй",start:"Возле костра земля начинает тихо гудеть. Из-под корней доносится голос: «Кто потревожил мой сон?» Между камнями мерцает слабый синий свет.",picks:[
  ["Рассказать смешную историю","Под землёй раздаётся громкий смех. Голос благодарит за веселье и указывает на оставленные охотниками шкуры."],
  ["Ответить голосу","Голос задаёт три загадки о лесных зверях. После ответов ты узнаёшь старую тайну этих мест."],
  ["Прислушаться к гулу","Гул ведёт к старой заброшенной шахте. У входа лежит железная руда, оставленная прежними добытчиками."]]},
 {title:"Призрак старой тропы",start:"На краю лагеря появляется прозрачная фигура волка. Его лапы не оставляют следов. Призрак смотрит на лес и тихо произносит: «Я забыл дорогу домой».",picks:[
  ["Показать путь по звёздам","Призрак вспоминает старую дорогу и растворяется в лунном свете. Его рассказ помогает лучше понимать ночное небо."],
  ["Найти забытый знак","На старом дереве обнаруживается охотничья метка. Рядом висит забытая сумка с крепким звериным клыком."],
  ["Проводить до ручья","У ручья призрак исчезает, оставляя слабое сияние. На берегу лежат крепкие звериные кости, принесённые течением."]]},
 {title:"Когда туман уходит",start:{
  a:"Волчица в сером плаще возвращается перед рассветом. Чёрный камень всё это время лежал в надёжном месте. Теперь он светится мягким серебряным светом.",
  b:"Из тумана выходит знакомая волчица. Она помнит твои вопросы о чёрном камне. Сегодня незнакомка готова рассказать его последнюю тайну.",
  c:"У костра появляется волчица в сером плаще. Она помнит твоё гостеприимство. В благодарность незнакомка хочет показать, что скрывает чёрный камень."},picks:[
  ["Вернуть камень незнакомке","Волчица благодарит за сохранённую тайну. Она оставляет крепкие звериные когти и растворяется в утреннем тумане."],
  ["Оставить камень у костра","Камень раскрывается, как шкатулка. Внутри лежат крепкие звериные клыки. Туман рассеивается, и лес снова становится тихим."],
  ["Открыть тайну камня","Камень показывает забытые тропы ночного леса. Ты запоминаешь их, а серебряный свет постепенно исчезает."]]}
]};
const uk={
 ui:{tracks:"Сліди нічного гостя",close:"Закрити",gift:"Нагорода",got:"Отримано",gold:"Золото",xp:"Досвід",tomorrow:"Сліди зникли. Новий гість прийде завтра.",end:"Сліди зникли. Усі історії розказано.",reconnect:"Зв’язок перервався. Відновлюю, нічого не натискай…"},
 stories:[
 {title:"Мандрівник без дороги",start:"Біля вогнища з’являються чужі сліди. З темряви виходить мандрівник у подертому плащі. Він просить показати дорогу до старого перевалу, але називає стежку, якої давно немає.",picks:[
  ["Показати нову стежку","Мандрівник дякує за допомогу й залишає кілька монет біля вогнища."],
  ["Розпитати про перевал","Мандрівник розповідає про забуті дороги. Тепер ти знаєш більше про нічний ліс."],
  ["Запропонувати нічліг","Уранці мандрівник зникає. На його місці лежить міцне звіряче ікло."]]},
 {title:"Маленький слідопит",start:"За наметом чути тихе шурхотіння. З кущів визирає вовченя, що заблукало. Воно намагається здаватися грізним, але хвіст видає переляк.",picks:[
  ["Навчити шукати сліди","Вовченя швидко вчиться розрізняти сліди звірів. Заразом ти помічаєш кілька корисних прикмет."],
  ["Провести до рідних","Зграя зустрічає вовченя біля струмка. Старші дякують тобі й діляться припасами."],
  ["Пригостити біля вогнища","Невдовзі приходить мати вовченяти. На подяку вона залишає трохи золота."]]},
 {title:"Тінь біля старої сосни",start:"Між деревами рухається висока тінь. Вона повторює кожен твій крок, але не наближається. Біля сосни лежить камінь із трьома глибокими подряпинами.",picks:[
  ["Торкнутися каменя","Тінь зникає. Під каменем відкривається схованка із залізною рудою."],
  ["Обійти камінь тричі","Камінь тихо повертається. Під ним лежить старий гаманець із золотом."],
  ["Повторити рухи тіні","Тінь показує забутий мисливський прийом. Ти запам’ятовуєш кожен рух."]]},
 {title:"Повернення мандрівника",start:{
  a:"Біля вогнища знову з’являється мандрівник у подертому плащі. Нова стежка привела його просто до перевалу. Тепер він має мапу з позначкою біля старого дуба.",
  b:"Знайомий мандрівник виходить із лісу. Він пам’ятає твої запитання про перевал. Сьогодні він має відповідь: за старим дубом прихована забута стежка.",
  c:"Біля вогнища з’являється знайомий мандрівник. Він пам’ятає теплий нічліг. На подяку він пропонує відкрити таємницю старого дуба."},picks:[
  ["Допомогти зібратися в дорогу","Мандрівник затягує останній вузол на торбі, дякує й залишає трохи золота."],
  ["Попросити розповідь про шлях","Мандрівник пояснює, як знаходити шлях навіть у густому тумані. Ці знання знадобляться в лісі."],
  ["Піти до старого дуба","Під корінням дуба є схованка. Усередині лежить залізна руда, яку залишили давні мандрівники."]]},
 {title:"Торговець тишею",start:"До вогнища підходить торговець із величезним мішком. Він запевняє, що продає справжню лісову тишу. Але мішок гучно хропе й час від часу підстрибує.",picks:[
  ["Зазирнути в мішок","Усередині спить маленький кабан. Торговець червоніє від сорому й дарує тобі гарну шкуру за збереження таємниці."],
  ["Розбудити тишу","Кабан прокидається і тікає. Торговець регоче й пригощає тебе в’яленим м’ясом із дорожніх запасів."],
  ["Попросити урок торгівлі","Торговець пояснює, як продати порожній мішок за повну ціну. Тепер ти знаєш одну хитрість, хоча користуватися нею необов’язково."]]},
 {title:"Старий вовк біля вогню",start:"До вогнища підходить сивий вовк із дерев’яною патерицею. Він довго дивиться на полум’я, а потім каже: «Вогонь пам’ятає більше, ніж ми». На патериці вирізьблено знак півмісяця.",picks:[
  ["Вислухати старого вовка","Старий вовк розповідає про забуті мисливські стежки. Ти дізнаєшся, як знаходити дорогу навіть без місячного світла."],
  ["Запитати про патерицю","Старий вовк показує мітку мисливців. За нею вдається знайти старий навіс із запасом міцних звірячих кісток."],
  ["Запропонувати місце біля вогню","Старий вовк дякує за тепло й ділиться в’яленим м’ясом із дорожньої торби. Він обіцяє колись повернутися."]]},
 {title:"Поважний ворон",start:"На дошку завдань сідає величезний ворон. До його лапи прив’язана записка: «Терміново! Потрібен наймудріший вовк!» Ворон поважно каркає і чекає на відповідь.",picks:[
  ["Прочитати послання","У записці загадка про лісових звірів. Відповідь відкриває тобі давню хитрість слідопитів. Ворон схвально каркає."],
  ["Попросити нагороду","Ворон поважно киває і впускає до твоїх лап звіряче ікло. Схоже, він вважає себе дуже щедрим."],
  ["Відповісти карканням","Ворон здивовано замовкає, а потім веде тебе до кошика з м’ясом, який залишили мисливці. Мабуть, відповідь йому сподобалася."]]},
 {title:"Олень у колючках",start:"Неподалік від табору чути важке дихання. Молодий олень заплутався в колючому гіллі. Він намагається звільнитися, але гілля тримає міцно.",picks:[
  ["Звільнити оленя","Олень вибирається із заростей і тікає. Серед гілля знаходиться стара шкура, яку залишили мисливці."],
  ["Знайти безпечний прохід","Вдається знайти вузький прохід між кущами. Олень вибирається сам, а ти дізнаєшся про нову стежку крізь густий ліс."],
  ["Покликати лісового сторожа","Сторож звільняє оленя і дякує за допомогу. У нагороду він віддає міцні звірячі кігті зі своєї колекції."]]},
 {title:"Незнайомка в тумані",start:"З нічного туману виходить вовчиця в сірому плащі. Її очі відбивають місячне світло. Вона кладе біля вогнища чорний камінь і просить зберегти його до наступної зустрічі.",picks:[
  ["Сховати камінь біля вогнища","Незнайомка дякує за обережність і залишає звіряче ікло. Чорний камінь чекає на її повернення."],
  ["Запитати про камінь","Вовчиця розповідає про давні знаки й забуті стежки. Ти дізнаєшся, як читати мітки на старих деревах."],
  ["Запропонувати прихисток","Незнайомка погоджується відпочити біля вогню. Перед відходом вона залишає м’яку шкуру на подяку за гостинність."]]},
 {title:"Коваль без молота",start:"До вогнища приходить утомлений коваль. За поясом у нього порожня петля. «Молот загубив, зате знайшов три підкови», — бурчить він. З мішка чути дзенькіт заліза.",picks:[
  ["Допомогти знайти молот","Молот знаходиться біля струмка. Зрадівши, коваль віддає частину запасної залізної руди."],
  ["Запропонувати новий спосіб","Коваль пробує працювати важким каменем. Виходить криво, зате весело. Ти дізнаєшся кілька корисних ковальських прийомів."],
  ["Запитати про підкови","Коваль зізнається, що підкови знайшов на старій стежці. Він сміється і пригощає тебе м’ясом із дорожнього мішка."]]},
 {title:"Останній урок",start:{
  a:"Сивий вовк повертається до вогнища. Він пам’ятає, як уважно ти слухаєш розповіді. Сьогодні він пропонує перевірити один давній мисливський секрет.",
  b:"Сивий вовк знову з’являється біля вогнища. Він пам’ятає твій інтерес до знака на патериці. Сьогодні старий гість пропонує розкрити таємницю півмісяця.",
  c:"Біля вогнища з’являється знайомий сивий вовк. Він пам’ятає тепле місце біля вогню. Сьогодні він хоче поділитися останнім уроком."},picks:[
  ["Знайти стару мітку","Біля прадавнього дерева знаходиться покинута мисливська стоянка. Усередині лежать міцні звірячі кістки."],
  ["Попросити подарунок на згадку","Старий вовк дістає з дорожньої торби звірячі кігті. «Нехай нагадують: сила без мудрості мало варта», — каже він."],
  ["Пройти випробування","Старий вовк учить помічати рух навіть у цілковитій темряві. Ця навичка знадобиться на полюванні."]]},
 {title:"Голос під землею",start:"Біля вогнища земля починає тихо гудіти. З-під коріння лунає голос: «Хто потривожив мій сон?» Між камінням мерехтить слабке синє світло.",picks:[
  ["Розповісти смішну історію","Під землею лунає гучний сміх. Голос дякує за веселощі й указує на шкури, які залишили мисливці."],
  ["Відповісти голосу","Голос загадує три загадки про лісових звірів. Після відповідей ти дізнаєшся давню таємницю цих місць."],
  ["Прислухатися до гулу","Гул веде до старої покинутої шахти. Біля входу лежить залізна руда, яку залишили колишні рудокопи."]]},
 {title:"Привид старої стежки",start:"На краю табору з’являється прозора постать вовка. Його лапи не залишають слідів. Привид дивиться на ліс і тихо промовляє: «Я забув дорогу додому».",picks:[
  ["Показати шлях за зорями","Привид згадує стару дорогу й розчиняється в місячному світлі. Його розповідь допомагає краще розуміти нічне небо."],
  ["Знайти забутий знак","На старому дереві знаходиться мисливська мітка. Поруч висить забута сумка з міцним звірячим іклом."],
  ["Провести до струмка","Біля струмка привид зникає, залишаючи слабке сяйво. На березі лежать міцні звірячі кістки, які принесла течія."]]},
 {title:"Коли туман відступає",start:{
  a:"Вовчиця в сірому плащі повертається перед світанком. Чорний камінь увесь цей час лежав у надійному місці. Тепер він сяє м’яким срібним світлом.",
  b:"З туману виходить знайома вовчиця. Вона пам’ятає твої запитання про чорний камінь. Сьогодні незнайомка готова розповісти його останню таємницю.",
  c:"Біля вогнища з’являється вовчиця в сірому плащі. Вона пам’ятає твою гостинність. На подяку незнайомка хоче показати, що приховує чорний камінь."},picks:[
  ["Повернути камінь незнайомці","Вовчиця дякує за збережену таємницю. Вона залишає міцні звірячі кігті й розчиняється в ранковому тумані."],
  ["Залишити камінь біля вогнища","Камінь розкривається, мов скринька. Усередині лежать міцні звірячі ікла. Туман розсіюється, і ліс знову стихає."],
  ["Відкрити таємницю каменя","Камінь показує забуті стежки нічного лісу. Ти запам’ятовуєш їх, а срібне світло поступово згасає."]]}
]};
const en={
 ui:{tracks:"Tracks of the night guest",close:"Close",gift:"Reward",got:"Received",gold:"Gold",xp:"XP",tomorrow:"The tracks are gone. A new guest comes tomorrow.",end:"The tracks are gone. Every story has been told.",reconnect:"Connection lost. Restoring it, no need to press anything…"},
 stories:[
 {title:"The Wanderer Without a Road",start:"Strange tracks appear by the fire. A wanderer in a torn cloak steps out of the dark. He asks the way to the old pass, but names a trail that vanished long ago.",picks:[
  ["Show the new trail","The wanderer thanks you for the help and leaves a few coins by the fire."],
  ["Ask about the pass","The wanderer tells of forgotten roads. Now you know more about the night forest."],
  ["Offer a place to sleep","In the morning the wanderer is gone. A sturdy beast fang lies where he slept."]]},
 {title:"The Little Tracker",start:"Something rustles softly behind the tent. A lost wolf cub peers out of the bushes. He tries to look fierce, but his tail gives his fear away.",picks:[
  ["Teach him to read tracks","The cub quickly learns to tell one track from another. You notice a few useful signs along the way."],
  ["Take him to his family","The pack meets the cub by the stream. The elders thank you and share their supplies."],
  ["Share a meal by the fire","The cub's mother soon arrives. She leaves a little gold in thanks."]]},
 {title:"The Shadow by the Old Pine",start:"A tall shadow moves between the trees. It repeats your every step but never comes closer. By the pine lies a stone with three deep scratches.",picks:[
  ["Touch the stone","The shadow disappears. A stash of iron ore opens under the stone."],
  ["Walk around it three times","The stone turns quietly. An old purse of gold lies beneath it."],
  ["Mirror the shadow","The shadow shows a forgotten hunting move. You remember every step of it."]]},
 {title:"The Wanderer Returns",start:{
  a:"The wanderer in the torn cloak is back by the fire. The new trail led him straight to the pass. Now he has a map with a mark beside the old oak.",
  b:"A familiar wanderer walks out of the forest. He remembers your questions about the pass. Today he has an answer: a forgotten trail is hidden behind the old oak.",
  c:"A familiar wanderer appears by the fire. He remembers the warm shelter. In thanks he offers to reveal the secret of the old oak."},picks:[
  ["Help him pack","The wanderer ties the last knot on his bag, thanks you and leaves a little gold."],
  ["Ask for a tale of the road","The wanderer explains how to find the way even in thick fog. That will help in the forest."],
  ["Go to the old oak","There is a stash under the roots of the oak. Inside lies iron ore left by travellers of old."]]},
 {title:"The Silence Merchant",start:"A merchant with a huge sack comes to the fire. He swears he sells genuine forest silence. But the sack snores loudly and hops from time to time.",picks:[
  ["Look into the sack","A small boar sleeps inside. The merchant blushes and gives you good hides for keeping his secret."],
  ["Wake the silence","The boar wakes and runs off. The merchant roars with laughter and treats you to dried meat from his supplies."],
  ["Ask for a trading lesson","The merchant explains how to sell an empty sack at full price. Now you know the trick, though there is no need to use it."]]},
 {title:"The Old Wolf by the Fire",start:"A grey wolf with a wooden staff comes to the fire. He watches the flames for a long time, then says: \"Fire remembers more than we do.\" A crescent is carved on the staff.",picks:[
  ["Listen to the old wolf","The old wolf tells of forgotten hunting trails. You learn how to find the way even without moonlight."],
  ["Ask about the staff","The old wolf shows a hunters' mark. It leads to an old shelter with a store of sturdy bones."],
  ["Offer a seat by the fire","The old wolf gives thanks for the warmth and shares dried meat from his bag. He promises to return one day."]]},
 {title:"A Very Important Raven",start:"A huge raven lands on the quest board. A note is tied to its leg: \"Urgent! The wisest wolf is needed!\" The raven croaks solemnly and waits for an answer.",picks:[
  ["Read the message","The note holds a riddle about forest beasts. The answer reveals an old trackers' trick. The raven croaks with approval."],
  ["Ask for a reward","The raven nods solemnly and drops a beast fang at your paws. It seems to think itself very generous."],
  ["Croak back","The raven falls silent in surprise, then leads you to a basket of meat left by hunters. It must have liked the answer."]]},
 {title:"The Deer in the Thorns",start:"Heavy breathing comes from near the camp. A young deer is tangled in thorny branches. It tries to break free, but the branches hold tight.",picks:[
  ["Free the deer","The deer gets out of the thicket and runs away. Among the branches are old hides left by hunters."],
  ["Find a safe way out","You find a narrow gap between the bushes. The deer gets out on its own, and you learn a new trail through the thick forest."],
  ["Call the forest warden","The warden frees the deer and thanks you for the help. In return he gives sturdy claws from his collection."]]},
 {title:"The Stranger in the Fog",start:"A she-wolf in a grey cloak walks out of the night fog. Her eyes reflect the moonlight. She sets a black stone by the fire and asks you to keep it until you meet again.",picks:[
  ["Hide the stone by the fire","The stranger thanks you for your care and leaves a beast fang. The black stone waits for her return."],
  ["Ask about the stone","The she-wolf tells of ancient signs and forgotten trails. You learn to read the marks on old trees."],
  ["Offer shelter","The stranger agrees to rest by the fire. Before leaving she gives soft hides in thanks for your hospitality."]]},
 {title:"The Smith Without a Hammer",start:"A tired smith comes to the fire. An empty loop hangs on his belt. \"Lost my hammer, but found three horseshoes,\" he grumbles. Iron clinks in his sack.",picks:[
  ["Help find the hammer","The hammer turns up by the stream. The delighted smith hands over some of his spare iron ore."],
  ["Suggest a new way","The smith tries working with a heavy stone. The result is crooked but fun. You pick up a few useful smithing tricks."],
  ["Ask about the horseshoes","The smith admits he found the horseshoes on the old trail. He laughs and treats you to meat from his sack."]]},
 {title:"The Last Lesson",start:{
  a:"The grey wolf returns to the fire. He remembers how closely you listen to stories. Today he offers to test one old hunting secret.",
  b:"The grey wolf appears by the fire again. He remembers your interest in the sign on his staff. Today the old guest offers to reveal the secret of the crescent.",
  c:"A familiar grey wolf appears by the fire. He remembers the warm seat by the flames. Today he wants to share one last lesson."},picks:[
  ["Find the old mark","An abandoned hunting camp stands by an ancient tree. Sturdy bones lie inside."],
  ["Ask for a keepsake","The old wolf takes beast claws from his bag. \"Let them remind you: strength without wisdom is worth little,\" he says."],
  ["Take the test","The old wolf teaches you to notice movement even in complete darkness. The skill will help on the hunt."]]},
 {title:"The Voice Underground",start:"The ground by the fire begins to hum. A voice comes from under the roots: \"Who has disturbed my sleep?\" A faint blue light flickers between the stones.",picks:[
  ["Tell a funny story","Loud laughter rings out underground. The voice gives thanks for the fun and points to hides left by hunters."],
  ["Answer the voice","The voice asks three riddles about forest beasts. After the answers you learn an old secret of this place."],
  ["Follow the hum","The hum leads to an old abandoned mine. Iron ore left by the miners of the past lies at the entrance."]]},
 {title:"The Ghost of the Old Trail",start:"The transparent figure of a wolf appears at the edge of the camp. His paws leave no tracks. The ghost looks at the forest and says quietly: \"I forgot the way home.\"",picks:[
  ["Show the way by the stars","The ghost remembers the old road and fades into the moonlight. His tale helps you understand the night sky."],
  ["Find the forgotten sign","There is a hunters' mark on an old tree. A forgotten bag with a sturdy beast fang hangs beside it."],
  ["Walk him to the stream","The ghost vanishes by the stream, leaving a faint glow. Sturdy bones carried by the current lie on the bank."]]},
 {title:"When the Fog Lifts",start:{
  a:"The she-wolf in the grey cloak returns before dawn. The black stone has been in a safe place all this time. Now it shines with a soft silver light.",
  b:"A familiar she-wolf steps out of the fog. She remembers your questions about the black stone. Today the stranger is ready to tell its last secret.",
  c:"The she-wolf in the grey cloak appears by the fire. She remembers your hospitality. In thanks the stranger wants to show what the black stone hides."},picks:[
  ["Return the stone","The she-wolf thanks you for keeping the secret. She leaves sturdy claws and fades into the morning fog."],
  ["Leave the stone by the fire","The stone opens like a small box. Sturdy fangs lie inside. The fog clears, and the forest falls quiet again."],
  ["Reveal the stone's secret","The stone shows the forgotten trails of the night forest. You remember them as the silver light slowly fades."]]}
]};
const fr={
 ui:{tracks:"Traces du visiteur de la nuit",close:"Fermer",gift:"Récompense",got:"Reçu",gold:"Or",xp:"Exp.",tomorrow:"Les traces ont disparu. Un nouveau visiteur viendra demain.",end:"Les traces ont disparu. Toutes les histoires sont racontées.",reconnect:"Connexion perdue. On la rétablit, tu n’as rien à toucher…"},
 stories:[
 {title:"Le voyageur sans route",start:"D’étranges traces apparaissent près du feu. Un voyageur au manteau déchiré sort du noir. Il demande le chemin du vieux col, mais nomme un sentier disparu depuis longtemps.",picks:[
  ["Montrer le nouveau sentier","Le voyageur te remercie de ton aide et laisse quelques pièces près du feu."],
  ["Poser des questions sur le col","Le voyageur parle de routes oubliées. Tu connais mieux maintenant la forêt de nuit."],
  ["Offrir un endroit pour dormir","Au matin, le voyageur est parti. Un solide croc de bête est posé là où il dormait."]]},
 {title:"Le petit pisteur",start:"Quelque chose froisse les feuilles derrière la tente. Un louveteau perdu regarde depuis les buissons. Il veut avoir l’air féroce, mais sa queue trahit sa peur.",picks:[
  ["Lui apprendre à lire les traces","Le louveteau apprend vite à distinguer les traces. En chemin, tu remarques quelques signes utiles."],
  ["Le ramener à sa famille","La meute accueille le louveteau près du ruisseau. Les anciens te remercient et partagent leurs réserves."],
  ["Partager un repas près du feu","La mère du louveteau arrive bientôt. Elle laisse un peu d’or en remerciement."]]},
 {title:"L’ombre du vieux pin",start:"Une grande ombre bouge entre les arbres. Elle répète chacun de tes pas mais ne s’approche jamais. Près du pin, une pierre porte trois entailles profondes.",picks:[
  ["Toucher la pierre","L’ombre disparaît. Une réserve de minerai de fer s’ouvre sous la pierre."],
  ["En faire trois fois le tour","La pierre tourne sans bruit. Une vieille bourse d’or est cachée dessous."],
  ["Imiter l’ombre","L’ombre montre un geste de chasse oublié. Tu en retiens chaque pas."]]},
 {title:"Le retour du voyageur",start:{
  a:"Le voyageur au manteau déchiré est revenu près du feu. Le nouveau sentier l’a mené droit au col. Il a maintenant une carte avec une marque près du vieux chêne.",
  b:"Un voyageur familier sort de la forêt. Il se souvient de tes questions sur le col. Aujourd’hui il a une réponse : un sentier oublié est caché derrière le vieux chêne.",
  c:"Un voyageur familier apparaît près du feu. Il se souvient de l’abri bien chaud. En remerciement, il propose de révéler le secret du vieux chêne."},picks:[
  ["L’aider à faire son sac","Le voyageur serre le dernier nœud de son sac, te remercie et laisse un peu d’or."],
  ["Demander un récit de voyage","Le voyageur explique comment trouver sa route même dans un épais brouillard. Cela servira en forêt."],
  ["Aller au vieux chêne","Il y a une cachette sous les racines du chêne. Dedans, du minerai de fer laissé par des voyageurs d’autrefois."]]},
 {title:"Le marchand de silence",start:"Un marchand au sac énorme arrive près du feu. Il jure qu’il vend du vrai silence de forêt. Mais le sac ronfle très fort et saute de temps en temps.",picks:[
  ["Regarder dans le sac","Un petit sanglier dort à l’intérieur. Le marchand rougit et te donne de bonnes peaux pour garder son secret."],
  ["Réveiller le silence","Le sanglier se réveille et s’enfuit. Le marchand éclate de rire et t’offre de la viande séchée de ses réserves."],
  ["Demander une leçon de commerce","Le marchand explique comment vendre un sac vide au prix fort. Tu connais la ruse, même si rien n’oblige à s’en servir."]]},
 {title:"Le vieux loup près du feu",start:"Un loup gris au bâton de bois vient près du feu. Il regarde longtemps les flammes, puis dit : « Le feu se souvient de plus de choses que nous. » Un croissant est sculpté sur le bâton.",picks:[
  ["Écouter le vieux loup","Le vieux loup parle de sentiers de chasse oubliés. Tu apprends à trouver ta route même sans lune."],
  ["Poser une question sur le bâton","Le vieux loup montre une marque de chasseurs. Elle mène à un ancien abri avec une réserve d’os solides."],
  ["Offrir une place près du feu","Le vieux loup remercie pour la chaleur et partage la viande séchée de son sac. Il promet de revenir un jour."]]},
 {title:"Un corbeau très important",start:"Un énorme corbeau se pose sur le tableau des quêtes. Un mot est attaché à sa patte : « Urgent ! On cherche le loup le plus sage ! » Le corbeau croasse avec solennité et attend une réponse.",picks:[
  ["Lire le message","Le mot contient une énigme sur les bêtes de la forêt. La réponse révèle une vieille ruse de pisteur. Le corbeau croasse, satisfait."],
  ["Demander une récompense","Le corbeau hoche la tête et laisse tomber un croc de bête à tes pattes. Il semble se trouver très généreux."],
  ["Croasser en réponse","Le corbeau se tait, surpris, puis te mène à un panier de viande laissé par des chasseurs. La réponse a dû lui plaire."]]},
 {title:"Le cerf dans les épines",start:"Un souffle lourd vient de tout près du camp. Un jeune cerf est pris dans des branches épineuses. Il veut se dégager, mais les branches tiennent bon.",picks:[
  ["Libérer le cerf","Le cerf sort du fourré et s’enfuit. Parmi les branches, il y a de vieilles peaux laissées par des chasseurs."],
  ["Trouver une issue sûre","Tu trouves un passage étroit entre les buissons. Le cerf sort tout seul, et tu découvres un nouveau sentier dans la forêt épaisse."],
  ["Appeler le garde de la forêt","Le garde libère le cerf et te remercie de ton aide. En échange, il donne de solides griffes de sa collection."]]},
 {title:"L’inconnue du brouillard",start:"Une louve au manteau gris sort du brouillard de la nuit. Ses yeux reflètent la lune. Elle pose une pierre noire près du feu et te demande de la garder jusqu’à votre prochaine rencontre.",picks:[
  ["Cacher la pierre près du feu","L’inconnue te remercie de ta prudence et laisse un croc de bête. La pierre noire attend son retour."],
  ["Poser une question sur la pierre","La louve parle de signes anciens et de sentiers oubliés. Tu apprends à lire les marques des vieux arbres."],
  ["Offrir un abri","L’inconnue accepte de se reposer près du feu. Avant de partir, elle donne des peaux douces pour ton hospitalité."]]},
 {title:"Le forgeron sans marteau",start:"Un forgeron fatigué arrive près du feu. Une boucle vide pend à sa ceinture. « J’ai perdu mon marteau, mais trouvé trois fers à cheval », grommelle-t-il. Du fer tinte dans son sac.",picks:[
  ["Aider à trouver le marteau","Le marteau est près du ruisseau. Ravi, le forgeron donne une partie de son minerai de fer."],
  ["Proposer une autre méthode","Le forgeron essaie avec une lourde pierre. Le résultat est tordu mais amusant. Tu retiens quelques astuces de forge."],
  ["Poser une question sur les fers","Le forgeron avoue avoir trouvé les fers sur le vieux sentier. Il rit et t’offre de la viande de son sac."]]},
 {title:"La dernière leçon",start:{
  a:"Le loup gris revient près du feu. Il se souvient de ton attention pour les histoires. Aujourd’hui, il propose de mettre à l’épreuve un vieux secret de chasse.",
  b:"Le loup gris apparaît de nouveau près du feu. Il se souvient de ton intérêt pour le signe de son bâton. Aujourd’hui, le vieux visiteur propose de révéler le secret du croissant.",
  c:"Un loup gris familier apparaît près du feu. Il se souvient de la place au chaud près des flammes. Aujourd’hui, il veut partager une dernière leçon."},picks:[
  ["Trouver l’ancienne marque","Un camp de chasse abandonné se cache près d’un arbre très vieux. Il y a des os solides à l’intérieur."],
  ["Demander un souvenir","Le vieux loup sort des griffes de bête de son sac. « Qu’elles te le rappellent : sans sagesse, la force vaut peu », dit-il."],
  ["Passer l’épreuve","Le vieux loup t’apprend à sentir le mouvement même dans le noir complet. Ce savoir servira à la chasse."]]},
 {title:"La voix sous la terre",start:"Près du feu, le sol se met à vibrer. Une voix monte de sous les racines : « Qui a troublé mon sommeil ? » Une faible lumière bleue tremble entre les pierres.",picks:[
  ["Raconter une histoire drôle","Un grand rire résonne sous la terre. La voix remercie pour ce bon moment et indique des peaux laissées par des chasseurs."],
  ["Répondre à la voix","La voix pose trois énigmes sur les bêtes de la forêt. Après les réponses, tu apprends un vieux secret de ce lieu."],
  ["Suivre la vibration","La vibration mène à une vieille mine abandonnée. Du minerai de fer laissé par les mineurs d’autrefois est posé à l’entrée."]]},
 {title:"Le fantôme du vieux sentier",start:"La silhouette transparente d’un loup apparaît au bord du camp. Ses pattes ne laissent aucune trace. Le fantôme regarde la forêt et dit tout bas : « J’ai oublié le chemin de la maison. »",picks:[
  ["Montrer la route par les étoiles","Le fantôme se souvient de la vieille route et se dissout dans la lune. Son récit t’aide à comprendre le ciel de la nuit."],
  ["Trouver le signe oublié","Il y a une marque de chasseurs sur un vieil arbre. À côté pend un sac oublié avec un solide croc de bête."],
  ["L’accompagner au ruisseau","Le fantôme disparaît près du ruisseau en laissant une faible lueur. Des os solides, portés par le courant, sont sur la rive."]]},
 {title:"Quand le brouillard se lève",start:{
  a:"La louve au manteau gris revient avant l’aube. Pendant tout ce temps, la pierre noire est restée en lieu sûr. Elle brille maintenant d’une douce lumière d’argent.",
  b:"Une louve familière sort du brouillard. Elle se souvient de tes questions sur la pierre noire. Aujourd’hui, l’inconnue est prête à en dire le dernier secret.",
  c:"La louve au manteau gris apparaît près du feu. Elle se souvient de ton hospitalité. En remerciement, l’inconnue veut montrer ce que cache la pierre noire."},picks:[
  ["Rendre la pierre","La louve te remercie d’avoir gardé le secret. Elle laisse de solides griffes et se fond dans le brouillard du matin."],
  ["Laisser la pierre près du feu","La pierre s’ouvre comme une petite boîte. De solides crocs sont dedans. Le brouillard se lève, et la forêt redevient calme."],
  ["Révéler le secret de la pierre","La pierre montre les sentiers oubliés de la forêt de nuit. Tu les retiens pendant que la lumière d’argent s’éteint doucement."]]}
]};
const texts={ru,uk,en,fr};
export const guestText=language=>texts[language]??ru;
