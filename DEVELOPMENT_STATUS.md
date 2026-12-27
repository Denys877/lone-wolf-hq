# LONE WOLF · CLAN EMPIRE

## 27.12.2026 · Командиры у костра (в ветке `claude/rpg-signs`, не выложено)

- Нанятые командиры стоят на поляне ратуши (Ветер и Седая у костра, Рык и Гранит у казарм), ушедший в вылазку пропадает до возвращения.
- Портреты в карточках командиров и в выборе командира вылазки. Ненанятый командир показан серым.
- Правила, цены и сервер не менялись. Обновление базы не нужно.

## 27.12.2026 · Новый вид ратуши (выложено на тестовый Render 27.12.2026 08:26 UTC, `8afa50b`)

- Вместо нарисованных фигур живописная поляна и картинки зданий (`assets/hall`), логово то же, что на карте мира.
- Воины дома показаны отрядом рядом с казармами. Фигурки командиров у костра убраны, сами командиры на месте в карточке казарм.
- Уровни, цены, время, кнопки и сервер не менялись. Обновление базы не нужно.

## 27.12.2026 · Карта мира, часть 1 (выложено на тестовый Render 27.12.2026 07:52 UTC, `7d4af5b`)

- Нижняя кнопка в лагере ведёт на карту мира, с карты и из разделов обратно в лагерь. Без логова или без обновления базы кнопка прежняя.
- Карта 30 × 30: зелёные земли с логовами игроков, жёлтые и красные богаче и опаснее, в центре логово мирового босса (пока закрыто). Земля одна для всех и задана в `map-world.mjs` (`SEED` и количества не менять: места сдвинутся под логова игроков).
- Место для логова выбирается само при первом открытии карты, один раз можно перенести бесплатно. Вид логова по уровню, как в лагере.
- Рудник, лесная делянка, звери (10 энергии), храм, хранилище. Один поход одновременно, воины общие с вылазками, число выбирает игрок. 30 с на клетку. Место бронируется при отправке и потом отдыхает 1–6 ч.
- Дневной предел карты: 500 золота, 800 дерева, 20 материалов. Вылазки в него не входят.
- Чужие логова и отряды видны, сила и добыча соседей с сервера не выходят. Нападений нет.
- Данные в `lair_state` (`map`, `army.march`). Новых таблиц и столбцов нет: `render-alpha-map.sql` добавляет один индекс и две функции. Обновление базы применено 27.12.2026, строки игроков не изменились.
- Часть 2: мировой босс, разведка, набеги со щитом, отчёты, второй и третий отряд. Командиры на карте пока не ходят.

## 26.12.2026 · Магазин светится целиком (выложено на тестовый Render 26.12.2026 23:33 UTC, `2bb0313`)

- При нажатии на магазин светятся палатка, мешки и бочка одним контуром. На каждой из четырёх картин лагеря свой силуэт (`glow/shop-0…3.webp`), потому что товар стоит по-разному.

## 26.12.2026 · Костёр и бревно в лагере (выложено на тестовый Render 26.12.2026 23:16 UTC, `7e8500e`)

- Костёр вырезан заново по камням, уменьшен до 0,76 и стоит отдельно: не налезает на пень, без тёмной каймы, пламя не закрывает зарубки. На всех четырёх картинах лагеря.
- У бревна под волком появился спил на торце и тень на земле, убраны светлый край и серые точки (48 картинок двух волков).
- Свет костра больше не высветляет камни в серый цвет (`home.css`, `.camp-fire`). Область нажатия и силуэт костра сдвинуты вместе с ним.

## 26.12.2026 · Без квадрата вокруг предметов лагеря (выложено на тестовый Render 26.12.2026 22:51 UTC, `33eb86e`)

- Квадрат рисовала общая вспышка кнопок при нажатии (`closed-alpha-bootstrap.mjs`): она обводила невидимую область нажатия. Для предметов лагеря вспышка выключена, звук нажатия остался.
- Охота светится силуэтами трёх зверей, пустое поле показывает контур будущей хижины.

## 26.12.2026 · Волчица в лагере женственнее (выложено на тестовый Render 26.12.2026 22:35 UTC, `9364848`)

- Доспехи сидящей волчицы были на фигуре волка. Теперь плечи, шея, талия и голени уже, глаза больше, есть ресницы и длинная прядь гривы. Изменены только картинки `scenes/wolf/silver-*`; холст, меч и чёрный волк прежние.

## 26.12.2026 · Амулет виден на волке (выложено на тестовый Render 26.12.2026 22:17 UTC, `ce14946`)

- Надетый амулет был только в ячейке, теперь он висит и на груди волка: слой `amulet` в `wolf-gear.mjs`, на экране героя и в лагере. Рисунок взят из значка амулета.
- Кольцо и артефакт на волке не рисуются, только в ячейках.

## 26.12.2026 · Новые значки мечей, шлемов и щитов (выложено на тестовый Render 26.12.2026 22:00 UTC, `128feb0`)

- 15 значков `assets/items/weapon|helmet|shield` собраны из тех же рисунков, что надеты на волке. Броня, сапоги, перчатки и украшения прежние.

## 26.12.2026 · Лагерь без табличек, внизу одна кнопка «Лагерь» (выложено на тестовый Render 26.12.2026 21:43 UTC, `fcf9158`)

- Решение владельца: таблички убраны, нажимается сам предмет. Он подсвечивается по контуру (`scenes/glow/<предмет>.webp`, волк и рюкзак светятся сами) и через 0,3 с открывает раздел. Доска и знамя показывают «скоро».
- Охота: глаза зверей в лесу за волком. При входе предметы один раз по очереди мерцают. Метки «!» и подарок остались.
- Нижнее меню из шести кнопок заменено одной «Лагерь». Подсказки «Как играть» говорят про предметы.
- С картин 0–2 убран повторяющийся шов на земле слева от бревна.

## 26.12.2026 · Старые картинки больше не задерживаются (выложено на тестовый Render 26.12.2026 21:28 UTC, `6e89e5e`)

- Картинки отдаются с `ETag` и `max-age=60`: телефон сверяется с сервером и качает заново только изменившиеся. Раньше после выкладки до часа показывались старые рисунки под теми же именами.

## 26.12.2026 · Новые мечи, шлемы и щиты (выложено на тестовый Render 26.12.2026 21:16 UTC, `f2dae63`)

- Лагерь: меч настоящего размера (около половины роста волка) прислонён к рюкзаку, отдельный слой поверх рюкзака `scenes/wolf/weapon_<редкость>`. Шлем и щит в лагере не показываются (решение владельца).
- Экран «Волк»: меч в лапе, шлем и щит `gear/<форма>/weapon_…|helmet_…|shield_…`. Под шлемом берётся тело без головы (`body-h`, `armor_<редкость>-h`), поэтому шлем по размеру головы.
- Необычный комплект перекрашен из редкого в зелёный с бронзой. Кольцо, амулет и артефакт не рисуются.

## 26.12.2026 · Волк сидит у костра (выложено на тестовый Render 26.12.2026 20:51 UTC, `32562e2`)

- В лагере волк сидит на бревне между доской заданий и костром; костёр перенесён между волком и наковальней на всех четырёх картинах `camp-0…3`.
- Слои в `assets/scenes/wolf/`: `<форма>-body|armor_<редкость>` (варианты `-b`, `-g`, `-bg` без лап под сапогами и перчатками), `<форма>-boots_…`, `<форма>-gloves_…`, общий меч `weapon_…`, поверх рюкзак этой картины `bag-0…3`. Правила в `campLayers` (`wolf-gear.mjs`).
- Надетые броня, сапоги, перчатки и оружие пяти редкостей видны в лагере. Доспехи волчицы сделаны из рисунков чёрного волка.

## 26.12.2026 · Снаряжение видно на волке (выложено на тестовый Render 26.12.2026 20:51 UTC, `32562e2`)

- Новичок в простой одежде, без брони и меча. Броня, сапоги, перчатки и оружие видны в лагере, на экране «Волк» и при создании персонажа (там без вещей).
- Каждая вещь отдельная картинка на общем холсте: `assets/characters/wolf/gear/<форма>/<вещь>.webp`. Правила в `wolf-gear.mjs`.
- Уровень теперь даёт только звание; прежние облики по уровням остались в файлах и в демо. Украшения не рисуются.

## 26.12.2026 · Логово до 10 уровней (выложено на тестовый Render 19:32 UTC, `609f797`)

- Только логово растёт до 10; лесопилка, склад и казармы до 5. Цены уровней 2–5 прежние, 6–10 в `server/clan-empire/lair/rules.mjs` (предварительный баланс).
- Время строек увеличено (логово 4–10: 8 ч, 1, 3, 7, 14, 21, 30 дней); начатые стройки сохраняют свой срок.
- Ускорение: команда `speed:ЗДАНИЕ:УРОВЕНЬ`, 1 кристалл за каждые начатые 30 минут. Продажи кристаллов нет.
- Фон лагеря: не построено и 1-й уровень поле, 2–3 хижина, 4–9 зал, 10 крепость. Для 7–9 ждём картинку большого зала (1024 × 1536).

## 26.12.2026 · Размерная сетка (на тестовом Render, `fba8077`)

- Правила: `release/clan-empire-preview/SIZES.md`; шаг 4 px, сцена лагеря 1024 × 1536 с клеткой 32. Все новые и изменённые размеры берутся оттуда.
- `sizes.test.mjs` не пропускает отступы, шрифты, скругления и кнопки не из сетки.

## 26.12.2026 · Свои таблички и значки (на тестовом Render, `c54cb5c`)

- `camp-art.mjs`: таблички из дерева, кожи, железа, ткани, пергамента и знамени, рисуются кодом (SVG); единый набор значков вместо смайликов в лагере, верхней панели и нижних кнопках.
- `camp-scene.mjs`: лагерь целиком на одном экране, без листания. Фон по логову: поле → хижина (логово 1–2) → зал с частоколом (3–4) → крепость (5); картинки `assets/scenes/camp-0…3.webp`.
- У костра стоит волк нужной формы (см. раздел «Волк сидит у костра»).
- Новая табличка «Отдых» у костра открывает отдых в логове.

## 26.12.2026 · Главный экран (на тестовом Render)

- Главный экран — нарисованный лагерь (`assets/scenes/camp.webp`, листается вбок): `camp-scene.mjs`, `home-scene.mjs`, `home.css`.
- Предметы на картинке открывают окна; координаты — в пикселях рисунка 1280×720 в `SPOTS`. Таблички закрывают нарисованные подписи и переводятся.
- «Задания» и «Клан» помечены «Скоро»: серверной части для игроков у них нет.
- Прежняя сцена логова открывается из ратуши без изменений.
- Разделы не переписаны, а показываются по одному: `body[data-view]`. Снизу Лагерь, Ратуша, Волк, Охота, Крафт, Магазин; в верхней панели Стая, Настройки и подарок, пока он ждёт.
- Ежедневная награда больше не забирается сама: на бревне подарок, внутри кнопка «Забрать».
- Здание в ратуше открывается листом поверх сцены; «Назад» в Telegram возвращает на главный экран.
- Сервер и база не менялись, кроме списка разрешённых файлов.

## 26.12.2026 · Вход по ссылке (на тестовом Render)

- Ссылка из «Пригласить волка» содержит код и пускает новичка сразу (`server/clan-empire/access.mjs`). Код подписан Telegram внутри `start_param`, вычисляется из секрета сервера и не хранится в репозитории.
- Кто уже создал волка, входит всегда, даже без списка. Закрыть вход можно только через `ALPHA_BLOCKED_TELEGRAM_IDS`.
- Новичков по ссылке пускают, пока игроков меньше 50. Число берётся из статистики PostgreSQL и приблизительное. Место без созданного волка освобождается через час.
- `ALPHA_INVITE_VERSION`: новое значение (латиница и цифры) меняет ссылку, `off` закрывает её. Миграции нет.

## 26.12.2026 · Пригласить волка (на тестовом Render)

- Кнопка рядом со счётчиком игроков открывает выбор чата в Telegram с готовым текстом и ссылкой на тестового бота. Награды за приглашение нет, сервер и база не меняются.

## 26.12.2026 · Тест на 50 игроков (на тестовом Render)

- До 50 номеров Telegram в `ALPHA_ALLOWED_TELEGRAM_IDS` и `ALPHA_ADDITIONAL_TELEGRAM_IDS` вместе. `ALPHA_BLOCKED_TELEGRAM_IDS` (через запятую) закрывает вход, прогресс при этом сохраняется.
- Не приглашённый игрок видит свой номер Telegram и кнопку копирования.
- Лимиты запросов считаются в памяти сервера (`memory-rate-limiter.mjs`): 60 в минуту на игрока, 3000 на всех. Базовый лимит 300 на всех больше не используется на Render. Верно, пока сервер работает одним процессом.
- Имена новых персонажей проверяет `nickname.mjs`. Старые имена не меняются.
- «Как играть»: первые пять шагов по реальному прогрессу (`guide-view.mjs`).
- Нагрузка: `render-alpha-load.integration.mjs`, только локальная временная база.

## 26.12.2026 · Сколько игроков в игре (на тестовом Render)

- Под шапкой строка «🟢 Сейчас в игре: N». Открытая игра раз в минуту вызывает `presence/ping`; сервер считает разных игроков за последние 2,5 минуты и отдаёт только число.
- Данные только в памяти (`server/clan-empire/presence.mjs`), база не меняется. Счёт верен, пока сервер работает одним процессом.

## 26.12.2026 · Командиры (на тестовом Render)

- Правила: `server/clan-empire/lair/leaders.mjs`; команды `recruit:КОМАНДИР` и `raid:МЕСТО:КОМАНДИР`. Опыт хранится в `characters.lair_state`, миграции нет.
- Ветер ускоряет вылазку, Гранит даёт защиту и меньше раненых, Рык даёт атаку, Седая лечит раненых быстрее. Гранит и Рык требуют победы над боссом: её проверяет роль охоты по собственным `hunt_receipts` игрока.
- Карточка казарм разделена на вкладки «Вылазки», «Воины», «Командиры». Свободные командиры нарисованы у костра.

## 26.12.2026 · Наглядное логово (на тестовом Render)

- `lair-scene.mjs` рисует сцену SVG по уровням зданий (без внешних картинок), `lair-screen.mjs` ставит поверх HTML-кнопки зданий и показывает карточку выбранного здания, `army-view.mjs` наполняет карточку казарм. Отдельный раздел «Казармы и отряд» убран.
- Раздел стоит сразу под героем, выше инвентаря и магазина.
- Сервер, цены, правила и база не менялись; список отдаваемых модулей в `render-alpha.mjs` дополнен.
- Картинка разбирается один раз на набор уровней; анимирован только свет костра и только прозрачностью, при `prefers-reduced-motion` выключен.

## 26.12.2026 · Казармы и отряд (на тестовом Render)

- Правила: `server/clan-empire/lair/army.mjs`, команды `build:barracks:N`, `train:ВОИН:ЧИСЛО`, `raid:МЕСТО`, `return` в `lair/service.mjs`, экран `release/clan-empire-preview/army-view.mjs`.
- Отряд хранится в том же поле `characters.lair_state`: новой миграции и ключа владельца базы не нужно. При откате на прежний сервер данные отряда сохраняются; пока идёт стройка казарм, прежний сервер скроет только раздел логова.
- Герой усиливает отряд: сила/2 % к атаке, защита % к защите, выносливость/5 мест (с предметами). Условия вылазки фиксируются при отправке.
- Воины не погибают: раненые возвращаются через 3 часа. Боёв между игроками, командиров и карты на этом этапе нет.

## 26.12.2026 · Личное логово (на тестовом Render)

- Правила и цены: `server/clan-empire/lair/rules.mjs`, сервис `lair/service.mjs`, экран `release/clan-empire-preview/lair-view.mjs`, маршрут `/v1/lair/act`.
- Три постройки по 5 уровней: логово (отдых лечит 25–50% раз в 6 часов), лесопилка, склад. Одна стройка одновременно, время считает сервер при чтении, фоновых процессов нет.
- Хранение: одно поле `characters.lair_state` (`render-alpha-lair.sql`), без новых таблиц и ролей, поэтому проверка на 29 таблиц не меняется и прежняя версия сервера продолжает работать. Дерево хранится внутри логова, а не в `material_stock`.
- До миграции раздел скрыт. На тестовом Render шаг `lair` применён 26.12.2026: `RENDER_ALPHA_UPGRADE_OK: applied lair; player rows unchanged`, временные ключи удалены. На телефонах ещё не проверено.
- Черновики `fortress-*.sql` и клановые здания не тронуты и не подключены.

## 26.12.2026 · Сложность охоты

Тестер сообщил, что охота слишком лёгкая. Расчёт подтвердил: в снаряжении обычная охота выигрывалась всегда, даже одними ударами. Теперь враг растёт вместе с игроком (`HUNT_SCALE`, `scaleEnemy` в `hunt-encounter.mjs`): здоровье зависит от силы и снаряжения, укус от здоровья уровня, разброс урона ±33%. Рост начинается со 2 уровня и полон с 6. Награды за обычную охоту до +50% (`huntValue`). В дикой охоте первые две сложности злее (`growth` в `wilds/animals.mjs`). Боссы и сложности 3–5 не изменены. Миграция не нужна.

## 26.12.2026 · Запуск на тестовом Render без резервной копии

Владелец разрешил запуск без резервной копии. `render-alpha-upgrade.mjs` одной транзакцией применяет все недостающие миграции (зелья, продажа, сохранение боя, боссы, дикая охота), сверяет хеши всех 29 таблиц до и после и только затем запускает обычную игру в отдельном процессе без секрета владельца. Любая ошибка откатывает всё, прежний сервер продолжает работать. Повторный запуск безопасен.

Порядок на Render (служба `lone-wolf-clan-empire-test`):

1. Environment: добавить `ALPHA_OWNER_INTERNAL_URL` (Internal Database URL), `ALPHA_DB_PRIVATE_ACK=BLOCKED_EXTERNAL_IPS`, `ALPHA_UPGRADE_CONFIRM=UPGRADE_EMPIRE_ALPHA_WITHOUT_BACKUP`. Сохранить без развёртывания.
2. Start Command: `node server/clan-empire/render-alpha-upgrade.mjs`.
3. Manual Deploy → Deploy latest commit. В журнале нужны `RENDER_ALPHA_UPGRADE_OK` и `RENDER_ALPHA_RUNTIME_OK`.
4. Удалить три переменные из пункта 1. Команду запуска можно оставить.

После успешной миграции старая версия `6f65c65` не пройдёт проверку при перезапуске: возврат к ней невозможен, ошибки исправляются только новой версией. **Выполнено 26.12.2026, 09:36 UTC:** версия `486f62f` работает на тестовом Render. Журнал: применены potions, battle, bosses, wilds (sale уже была установлена), строки игроков не изменились, `RENDER_ALPHA_RUNTIME_OK`. Осталось: владелец удаляет переменные из пункта 1, затем нужно новое развёртывание; проверка на реальных телефонах.

## 26.12.2026 · Дикая охота закрытой альфы

Ветка `claude/rpg-wild-hunt` (поверх `claude/rpg-bosses`). На Render не развёрнуто, миграция не применялась.

Устройство (`server/clan-empire/wilds/`):

- `animals.mjs`: 24 зверя, повадки (намерения зверя до и после тяжёлой раны), добыча, 5 сложностей, местность, погода, состояние зверя.
- `quests.mjs`: 54 сценария и 16 случайных событий. Всё описано данными: шанс, последствия удачи и неудачи.
- `engine.mjs`: правила без базы и времени. 7 действий: удар, мощный удар, защита с контрударом, уклонение, прицеливание, ловушка, отступление.
- `service.mjs`: один незавершённый поход на персонажа, списание энергии, награды, квитанция. `view.mjs`: единственное место, где решается, что видит игрок.
- Клиент: `wild-client.mjs`, `wild-view.mjs`, тексты `wilds/text-ru|uk|en.mjs`.

Как добавить зверя: строка в `animals.mjs` и имя в трёх файлах текста. Как добавить квест: запись в `quests.mjs` и рассказ `@id` в трёх файлах текста. Новая миграция не нужна. Тест `wilds.test.mjs` найдёт пропущенный текст, ссылку или повтор.

Правила: энергия (10/12/15/18/25) списывается при начале похода; возврат до первого решения стоит 2. Поход хранится в `characters.wild_state` и продолжается после перезапуска и на другом устройстве. Пока он идёт, обычная охота, боссы и зелья закрыты. Мясо служит приманкой (+20%) и едой, когти дают дополнительные ловушки, трофей меняется на золото. Опыт охотника открывает сложности 3, 4 и 5 (ранги 1, 2 и 4).

Миграция: `render-alpha-wilds.sql`, запуск `install-wilds.mjs`, только после сохранения боёв и боссов. До неё раздел не виден и действия отклоняются.

Проверено: тесты каталога, правил и сервиса, 6000 случайных походов, PostgreSQL 17 с двумя устройствами, браузер в трёх размерах. Не проверено: реальные телефоны; баланс получен расчётом, а не игрой.

## 26.12.2026 · Боссы закрытой альфы (ветка claude/rpg-bosses, без deploy)

- Пять боссов (уровни 5, 15, 30, 60, 100) идут через пошаговый движок охоты: те же квитанции, кошелёк, роли, сохранение боя и запрет зелий в бою. Новых таблиц и ролей нет, аудит runtime прежний.
- Бой стоит 20 энергии. В пошаговом бою у босса здоровье ×2 и урон ×1,5 от таблицы `BOSSES`; ниже половины здоровья он в ярости и чаще бросается вперёд. Награды прежние из черновика: золото, опыт, эссенция и клыки. Цифры подобраны симуляцией, живым плейтестом не подтверждены.
- Победы над боссами засчитываются в задания и достижения охоты; в летописи это `boss_win` / `boss_loss`.
- Нужна миграция владельца `render-alpha-bosses.sql` через `install-bosses.mjs`, на Render **не применена**. До неё сервер пишет `BOSSES_MIGRATION_REQUIRED`, раздел боссов скрыт. Миграция заменяет список врагов в `hunt_receipts` проверкой формата, поэтому новые обычные враги миграции не потребуют.
- Старые `boss-service.mjs` / `boss-store.mjs` / таблица `boss_receipts` не подключены и не нужны этому пути.
- Порядок на Render после backup 20.01.2027: зелья, продажа (если ещё не применена), сохранение боя, боссы, затем deploy.
- Иллюстраций боссов нет. Физические телефоны не проверены.

## 25.12.2026 · Мобильные исправления и проверка продажи (ветка claude/rpg-mobile-fixes, без deploy)

- Код 51c7e86..6f65c65 добавил пошаговую охоту, продажу из рюкзака, календарь входа с 10 кристаллами за 7-й день, музыку, полный экран и дополнительный список тестеров.
- `feature/clan-empire-v0.1` уже указывает на `a223849` (зелья). Не деплоить до backup и миграции: аудит ждёт 10 ролей, до миграции их, по этому файлу, 9, и сервер не запустится. После миграции старый код тоже не запустится.
- По решению владельца backup не выполняется до 20.01.2027. Бесплатная база Render истекает 23.01.2027.
- Исправлены экран создания персонажа на телефоне, сохранение языка и кнопка «Назад».
- Продажа проверена локально на одноразовом PostgreSQL 17 в режиме fresh: одновременная продажа начисляет золото один раз; чужой и надетый предмет не продаются; повтор старой покупки не возвращает предмет. Режим upgrade с этой проверкой не запускался. Применена ли миграция продажи на Render, неизвестно.
- Бой и разведка могут сохраняться в базе (`characters.active_hunt`) и переживать перезапуск. Нужна отдельная миграция `render-alpha-battle.sql` через `install-battle-save.mjs`, на Render **не применена**; до неё сервер работает по-старому и пишет `BATTLE_SAVE_MIGRATION_REQUIRED`. Проверено на одноразовом PostgreSQL 17 с перезапуском сервера посреди боя.
- Известно: бой, брошенный на 30 минут, сгорает без потери энергии. Android и повторный вход на iPhone не проверены.

## 25.12.2026 · Зелья закрытой альфы — отдельная тестовая ветка

Ветка `feature/clan-empire-potions-test` от `6f65c65`. Здоровье — 100 золота, энергия — 200; каждое восстанавливает 50% максимума (округление вверх), лимит 10 каждого типа. Магазин/инвентарь RU/UK/EN, серверные атомарные операции, существующий UUID receipt/journal, отдельная scoped DB-роль. Выносливость — постоянный боевой stat, не расходуемая шкала: третье зелье требует решения владельца, не добавлено. На первом враге награда 10 золота за победу (10/20 побед соответственно); цены предварительные, не подтверждены длительным плейтестом. Локально 33 целевых теста прошли; полная сборка и CI PostgreSQL требуют проверки. До начала работы исходный Actions уже имел четыре падающих Node-теста. Для существующей изолированной Render БД подготовлен отдельный SQL draft; не выполнять повторную установку. Ни удалённая база, ни Render, ни main/HQ не изменены. Не развёртывать до CI и проверки миграции.

**Уточнение 25.12:** владелец подтвердил оставить только здоровье и энергию, выносливость остаётся постоянным боевым параметром. В `d970b93` исправлены ожидаемые суммы и состязание 3 покупок после смены цены. CI: конкурентные зелья, потерянные ответы и изолированная репетиция Render прошли; полное прежнее задание правил имело 4 ошибки охоты (старый протокол, дублирующее чтение экипировки). Точечно исправлено: проверенные поля команд, чтение экипировки под блокировкой только для нового боевого хода, актуальные проверки scouting, повторов и UI зелий RU/UK/EN. Локальная полная проверка не содержит исходных 4 ошибок, но 3 теста ассетов невозможны без бинарных WebP/MP3; требуется повторный GitHub Actions с полным репозиторием. Не развёрнуто, удалённая БД не изменена.

**Репетиция обновления 25.12:** `403ef0e`, [Actions 51794757033](https://github.com/Denys877/lone-wolf-hq/actions/runs/51794757033). Прежний CI `d522817` — все 4 задания зелёные, 542 Node-теста. Новый отдельный matrix upgrade (точный исходник реально развёрнутого `6f65c65`) и fresh прошли. Журнал upgrade 160124072204: сохранены два персонажа, XP, кошельки и квитанции; pg_dump/pg_restore в отдельную локальную БД; идентичные количество и хеши данных 29 таблиц до/после; отказ на другой БД и при повторном применении; аудит новой роли, два одновременных сеанса и независимый игрок, покупка и употребление зелий. Итог 5/5 заданий success, включая accounts, rules, device-alpha-rehearsal, render-alpha-rehearsal (fresh) и (upgrade). 

**Блокирующее условие развёртывания:** Render test `lone-wolf-clan-empire-test` на бесплатном тарифе, deploy `6f65c65` live, автодеплой отключён. `empire_alpha_test` закрыта извне, SQL-коннектор только read-only и не может к ней подключиться. Реальная база не копировалась и не изменялась. Бесплатный Render не создаёт логические экспорты в Dashboard; нужен ручной защищённый pg_dump/PostgreSQL 17-клиент, проверка восстановления в локальном экземпляре, отдельное подтверждение владельца. Не расширять сетевой доступ до подтверждения и никогда не открывать всем. В частности, не выполнять старый пустой installer и не передавать owner URL в чате. После проверенного бэкапа применить только `server/clan-empire/render-alpha-potions-upgrade.sql` от владельца строго к тестовой БД, восстановить исходный закрытый IP allowlist, затем fast-forward только `feature/clan-empire-v0.1` при неизменном HEAD и ручной deploy прошедшего CI кода. Старый runtime при перезапуске не пройдёт аудит 10-й роли — согласовать обновление и возможность отката до миграции. Не изменять main/HQ/production Supabase. Проверка реальных устройств и баланс длительного плейтеста открыты. Бесплатная тестовая база имеет срок окончания 23.01.2027, необходимо заранее сохранить прогресс и решить дальнейший хостинг без платных ресурсов.

## 24.12.2026 · Сворачиваемые разделы закрытой альфы

Инвентарь (экипировка и её характеристики), рюкзак со счётчиком и магазин теперь независимые native details/summary. При открытии приложения все свёрнуты; состояние каждого сохраняется при перерисовке, фильтрации и обновлении снимка. Золотая стрелка и крупная область нажатия; RU/UK/EN. Изменения только интерфейса Closed Alpha, без новых серверных маршрутов, SQL, авторизации, экономики, main или HQ. Локально 520/520 Node-тестов. Добавлены браузерные проверки открытия/закрытия и сохранения состояния на пяти мобильных ширинах и трёх языках; публикация после CI.

## 24.12.2026 · Антропоморфные волк и волчица — v2

Пользователь утвердил новые концепты и отдельным сообщением разрешил установку в тестовое Telegram Mini App. 22 разных облика (11 для black, 11 для silver); 66 WebP 724×1086, 512×768, 256×384 с тёмным фоном, мобильный максимум 83 382 байта. Автоматический выбор по существующему серверному appearanceStage и сохранённому form; отдельный резерв для каждой формы, версионированный путь исключает старый кэш. Внешность не меняет статистику, экипировку, XP и клан. Локально 519/519 Node-тестов, проверены размеры, уникальность и точные пути 66 ресурсов. Локальный Chromium не запускается: отсутствует бинарный файл; мобильный browser CI ожидается. Не менялись база, SQL, авторизация, экономика, HQ, Render-переменные и main. Перед ручным деплоем в закрытый тест — дождаться проверок GitHub Actions. Реальные Telegram iPhone/Android остаются для проверки тестерами.

## Начало следующей сессии

Сначала прочитать этот файл, получить актуальную ветку `feature/clan-empire-v0.1` из GitHub и сверить HEAD, последние коммиты и результаты обоих заданий Clan Empire 0.1. Если удалённая ветка недоступна, остановиться. Сохранить незакоммиченные правки. Не сливать с main.

## 24.12.2026 · Визуальная эволюция волка — отдельная ветка

Ветка `feature/clan-empire-wolf-evolution-v1` от `25a4df9`, без merge и deploy. Созданы 11 оригинальных прозрачных портретов одного четвероногого волка; 33 игровых WebP (1024/512/256, sRGB, alpha; мобильные 32–61 КБ). PNG 2048×2048 подготовлены увеличением нативных 1254×1254 и размещением на прозрачном холсте; это экспорт, не нативная генерация 2048. В репозитории только оптимизированные runtime-ресурсы. Серверный appearanceStage 1–11 вычисляется из сохранённого XP; клиент сверяет ID с уровнем и использует allowlist путей. Прежние идентификаторы форм black/silver сохранены, обе формы в Closed Alpha используют общий набор портретов. Декоративная броня не меняет предметы, экономику или клан. Предусмотрены резерв уровня 1, кэширование изображений, загрузка следующей мобильной картинки перед новым диапазоном, анимация 2.5 с и reduced motion. Локально 518/518 Node-тестов, проверены размеры/alpha/уникальность всех 33 ресурсов и уровни 1–100. Локальный Chromium отсутствует (не удалось запустить); добавлен изолированный browser CI для ветки. Реальные iPhone/Android и Telegram WebView не проверены. Ни SQL, ни авторизация, ни рабочий HQ, ни Render/Supabase не менялись. Перед объединением нужны результаты CI и ручная проверка.

## Этап A · подтверждён ACTIVE, замена старейшего сеанса

Проверки 26699dd прошли. GitHub Actions 51661284308 и 51661284352. Журнал 159690864906 подтверждает замену старейшего сеанса и защиту от повторов в тестовом PostgreSQL. Изменений клиента нет. Следующий шаг — ручное обновление тестового Web Service и один вход из бота по [инструкции](release/clan-empire-render-device-check.md).

После развёртывания диагностики владелец получил LOGIN-409-AUTH-ACTIVE (250 минут) и разрешил замену старейшего сеанса. Только Render test driver при пяти активных сеансах одного игрока освобождает старейший слот и вызывает штатную выдачу в той же транзакции. Отказ откатывает отзыв. Сохраняются подпись, allowlist, одноразовый proof, 8 часов TTL, пять выдач за 10 минут и общий HTTP-лимит. Схема, права и персонажи не меняются. Нужен только deploy тестового Web Service. Локально 518/518. В CI проверяются ограничение, откат, конкуренция, отказ старому токену и сохранение персонажа. Проверка на iPhone после обновления открыта.

## Этап A · iPhone 21:14 · LOGIN-409-AUTH

Все проверки afc236e прошли. GitHub Actions 51659978304 (включая HTTP-конфликты на одноразовом PostgreSQL и нагрузку), 51659978215 и 51659978219. Для следующего входа требуется обновить только тестовый Web Service и один раз открыть игру из бота.

Владелец подтвердил запуск 20a0869 на Render и отказ после проверки Telegram до чтения персонажа. Конкретный SQL-лимит для этого запроса неизвестен. Добавлена диагностика только для отказа выдачи на Render. Внутри транзакции под блокировкой аккаунта проверяются повтор доказательства REPLAY, активные сессии ACTIVE и окно выдачи WINDOW. Клиент отображает только известную причину и округлённые минуты ожидания на RU/UK/EN. Нет повторных попыток, изменения сроков, миграций или новых прав. При неопределённости сохраняется прежний 409. Локально 518/518. В CI добавлен HTTP-тест трёх отказов. Проверка на устройствах открыта.

## Этап A · завершение сеанса

Исходные Actions ac63ca4 прошли (51629841733, 51629841734, 51629841815). При окончательном pagehide и ошибке чтения персонажа клиент закрытой альфы отзывает выданный токен. Только logout использует keepalive. Фоновый режим и BFCache сохраняют сеанс. Принудительное завершение WebView может пропустить событие. Лимит 5 выдач за 10 минут действует даже после выхода. Причина отказа iPhone требует кода с устройства. Локально Node 24 прошёл 516/516. БД и политика входа без изменений.

## Этап A · повторный вход и мобильный интерфейс

Node 24 прошёл 517/517. Локальный Chromium проверил 320/375/390/430/560 px × RU/UK/EN, сетки 2/4, высоту кнопок и ширину изображений. Ошибки входа переводятся при смене языка без повторного запроса. Для CI PostgreSQL добавлен отдельный тест пяти активных сеансов старше 10 минут, отказа шестому и входа после отзыва одного. Ожидается CI. Физические устройства не проверены.

## Этап A · CI f3a66c3 прошёл, проверка телефонов открыта

- [PostgreSQL 17 и правила](https://github.com/Denys877/lone-wolf-hq/actions/runs/51657617961), [браузер](https://github.com/Denys877/lone-wolf-hq/actions/runs/51657617941) и [SQL](https://github.com/Denys877/lone-wolf-hq/actions/runs/51657618016) прошли. Проверены ограничения активных сеансов и выдач, повторный вход с синтетической подписью, изоляция аккаунтов, отзыв, восстановление после потери ответа и конкурентные операции.
- Журнал accounts 159678759380. Тренировки 128 запросов / 64 квитанции, p95 166 мс. Снимки 224 запроса за 65,436 с / 56 уникальных квитанций, p95 16 мс. Без неожиданных HTTP-ошибок. Смешанный тест 54 запроса, один слот и одна ежедневная награда, без дублирования. Это CI, производительность Render не измерялась.
- Проверены подпись и свежесть Telegram (300 с, допуск вперёд 30 с), срок сессии 8 ч, проверка allowlist и повторов, ограничение origin и отзыв. При потере сети или принудительном закрытии отзыв не гарантирован. Продолжать запрещать повторное использование proof.
- На момент GET публичный closed-alpha-bootstrap.mjs Render совпадал с файлом 3d0042a и не содержал диагностики ac63ca4. Это не определяет версию всего сервера. Развёртывание не выполнялось. [Порядок проверки](release/clan-empire-render-device-check.md) после ручного обновления только тестового Render. Причина конкретного отказа и повторный вход iOS/Android пока не подтверждены.

## 24.12.2026 · Physical iPhone re-entry failure — diagnostic only (CI pending)

- Owner's 17:54 screenshot after reopening via Telegram shows “Доступ не подтверждён. Откройте игру заново из тестового бота.” The earlier successful iPhone smoke is not sufficient evidence for repeat-login reliability. Actual failed HTTP status and cause are not yet observed.
- Source review: this exact message only follows an error state from initial session login or character read after the isolated config passed. SQL session issuer rejects already-used Telegram proof hashes, more than five issued sessions in a ten-minute window, or five already active sessions (eight-hour lifetime). Normal WebView closure is not guaranteed to revoke a session. Exhaustion of active sessions is plausible after repeated launches, not confirmed; a 409 alone does not distinguish it from proof replay or issuance-window limits.
- Add a closed-alpha-only initial entry diagnostic: bounded fixed request stage + HTTP status or NETWORK + allowlisted client error category, localized RU/UK/EN. No raw proof, token, response body, raw exception, account identifier, automatic retry, session policy change, DB or permission change. This distinguishes session issue from character read. Existing same-origin gate and credential omission remain unchanged.
- Local available isolated Node tests 73/73 pass, including actual bootstrap with simulated 409/401 and character-read 503, safe diagnostic cases, and no retry on failed entry. Full CI pending; no mobile retest yet. Next: owner opens reviewed deployment once from test bot and supplies only diagnostic code; determine remedy, request separate approval before any remote test DB session update or migration. Do not remove allowlist, widen ACL or weaken signature/replay protection. Stage A OPEN.

## 24.12.2026 · Mobile shop layout browser gate PASS

- Executable 5f9cd9a: [51627652728](https://github.com/Denys877/lone-wolf-hq/actions/runs/51627652728) offline-browser completed success, Google Chrome 159.0.8154.58. Actual log confirms closed-alpha shop 2-column, backpack 4-column: 5 widths × 3 languages, square frames, no overflow, action callbacks. Existing browser navigation/missing art, three recovery profiles and six independent-tab tests also passed.
- [51627652782](https://github.com/Denys877/lone-wolf-hq/actions/runs/51627652782): rules 512/512, device-alpha-rehearsal and render-alpha-rehearsal success; accounts completed success. [51627652781](https://github.com/Denys877/lone-wolf-hq/actions/runs/51627652781) clan-sql success. Local 70/70; no local browser executable. No manual hosted deploy performed; confirm remaining accounts CI and then owner may deploy only the reviewed feature revision on existing test service and recheck actual iPhone. No gameplay or DB changes; Stage A OPEN.

## 24.12.2026 · Mobile shop layout correction (CI pending)

- Owner's physical iPhone screenshot shows full-width square shop placeholders and unstyled vertically stacked item cards. Confirmed root cause: closed-alpha.html omitted shop.css and Render's static asset allowlist omitted it as well; existing artwork CSS forces square full-width frames.
- Link and allowlist exactly shop.css (no wildcard, auth/API/DB changes), scope compact layout to closed-alpha: two shop cards per row, four backpack cells per row, reduced text/card padding, wrapped 44px shop and backpack action buttons; preserve rarity colors, item counts, pricing, level gates and missing-image behavior.
- Local isolated available Node tests 70/70 pass, including all 3 gateway tests and exact stylesheet delivery/no-store/404 for unknown CSS. Python regression syntax checked. Actual Chromium binary missing behind the installed wrapper (launch failure); do not claim local visual pass. Added browser CI regression for actual closed-alpha HTML and renderers, 5 widths (320/375/390/430/560) × 3 languages, square sizes, no overflow, button states and synthetic UI callbacks. Await CI and owner iPhone visual recheck before reporting resolution on hosted app.
- Previous docs-only 70206e0 [51626772182](https://github.com/Denys877/lone-wolf-hq/actions/runs/51626772182) clan-sql completed success. No changes to main, HQ, production, remote test DB, ACL or payments; Stage A OPEN.

## 24.12.2026 · First physical iPhone closed-alpha smoke (owner reported)

- Screenshots at 17:32 and 17:36 local show the dedicated Telegram Mini App on the owner's actual iPhone: registered level-1 character, health/energy initially 100/100, Russian interface, hunt/training/daily controls, level-locked hunts and crafting requirements. Missing wolf image is the intentional placeholder; the provisional layout still needs mobile visual polish (header partly covered by Telegram chrome in the first screenshot). No tester identifier or secret recorded here.
- Owner responded “Сделал все ок” after being asked to hunt, train, claim the daily reward twice, close/reopen and check progress. Record **initial iOS smoke PASS (owner self-report)**, not an independently measured economy/security test: no before/after XP, balances, duplicate receipt, network trace, exact iPhone/iOS/Telegram version, or runtime revision after the initial cb1b6cc screenshot supplied. Do not equate this with the entire physical-device gate.
- Previous docs-only HEAD 59db94b: [51625150368](https://github.com/Denys877/lone-wolf-hq/actions/runs/51625150368) clan-sql completed success; no executable changes in this evidence update.
- Next: capture numeric state before/after reopen, explicit repeat-claim result, equipment/shop/crafting where affordable; record iOS/Telegram versions, then real Android same test account sync and independent account isolation (only after approval/allowlist). Hosted health/negative API, independent ACL/HQ verification, backup/restore, final CI and security audit remain open. No broader invites or paid resources. **Stage A OPEN**. No agent changes to remote DB, main, production, HQ/MLBB, Supabase, hosted ACL or payments.

## 24.12.2026 · Hosted closed alpha runtime LIVE — owner device test next

- Owner's Render log screenshot, source `cb1b6cc`, local 17:28:28 start command `node server/clan-empire/render-alpha-runtime.mjs`; 17:28:29 `RENDER_ALPHA_RUNTIME_OK: private runtime audited; dedicated test bot verified; allowlist enabled.`; 17:28:34 service live. This is owner-provided hosted evidence for the actual guarded startup, TLS/catalog checks and test bot getMe; not independent HTTP/ACL verification or proof of working gameplay. Config intended for a single owner tester, ID not logged or committed. No agent remote SQL or owner secret use.
- Previous docs-only revision [51623723773](https://github.com/Denys877/lone-wolf-hq/actions/runs/51623723773) completed success. Executable d462154 CI results below. No code change in this evidence update.
- Owner instructed to configure only @LoneWolfClanEmpireTestBot with BotFather /setmenubutton and URL https://lone-wolf-clan-empire-test.onrender.com/clan-empire-test/. Menu is not confirmed configured yet. Next: verify health/config and actual iPhone login/character registration, train/hunt, close and reopen, compare saved progress; then independently test Android and unauthorized access, hosted ACL/HQ separation and backup/recovery. Do not invite more testers before initial checks; no changes to HQ bot/main/production/Supabase/ACL/payment. **Stage A OPEN**.

## 24.12.2026 · Runtime candidate CI complete; single-player activation allowed for device test

- Executable revision `d462154`: [51622923398](https://github.com/Denys877/lone-wolf-hq/actions/runs/51622923398) completed all four jobs success: rules **512/512, 0 failed**, accounts, device-alpha-rehearsal and render-alpha-rehearsal (159562963228); [51622923323](https://github.com/Denys877/lone-wolf-hq/actions/runs/51622923323) clan-sql success. Read-only catalog audit in real disposable PG17, HQ fixture rejection, plaintext TLS rejection, two independent authenticated sessions, separate account, one training receipt. The test only uses non-TLS on loopback with explicit test-only parameter; real TLS/audit/getMe remain to be verified on hosted start.
- Completed accounts logs: smoke 4 accounts/8 sessions, 224 HTTP/56 unique receipts, 65,933 ms, p50/p95 13/110 ms, no unexpected or mixed snapshots; training burst 8 accounts/16 sessions, 128 HTTP/64 receipts, 277 ms, p50/p95 162/263 ms, 0 unexpected errors (burst p95 **exceeds 250 ms candidate benchmark**; no production capacity claim). Shared-key 30 accepted/10 expected HTTP 429, one receipt. Mixed 5 concurrent transactions in 87 ms, 55 HTTP, p50/p95 9/76 ms, exactly one bag slot/daily claim, no mixed or duplicate effects, non-owner scoped RLS. Hunt parity 181 outcomes and 226 expected denials; local PostgREST JWT/account/training negative checks pass; deliberate unsafe public grant triggered expected SQL rejection, revoked afterward, final job success. Historical extended profiles remain separate; not re-run in this revision. Checkout Node20 deprecation warning nonblocking.
- Owner provided numeric Telegram ID privately for single-tester allowlist; do not record actual ID or credentials in repository. Instruct owner to add 4 runtime values in Render, use locked driver installation and explicitly select runtime script only after CI, verify `RENDER_ALPHA_RUNTIME_OK` and /healthz gameEnabled:true. Then configure only the dedicated bot via BotFather, no HQ changes. Normal dark gateway remains fallback. No claim of actual hosted activation, real bot, physical WebView, independent network ACL/HQ or final audit. Hosted backup and recovery verification still open; free database expires under provider terms. **Stage A OPEN**.

## 24.12.2026 · Hosted install confirmed; private runtime candidate (CI pending)

- Owner's Render log screenshot (17:07 local, source f546380) shows `RENDER_ALPHA_INSTALL_OK: 40 migrations; 45 templates; 0 accounts; game disabled`, then live dark gateway. Earlier missing confirmation and wrong internal URL refused before connection; owner corrected settings. Initialization authorized only for empire_alpha_test. Owner subsequently replied "Готово" to remove ALPHA_OWNER_INTERNAL_URL, ALPHA_PROVISION_CONFIRM, ALPHA_DB_PRIVATE_ACK, retain runtime password, and restore normal dark start command. Owner evidence only; not an independent hosted environment or ACL probe.
- New explicit `render-alpha-runtime.mjs`: exact Render service/branch/internal host/DB, dedicated non-owner render_alpha_login only, TLS, no DDL/migrations, no generic DB/Supabase/owner secrets, explicit opt-in, separate rate secret, up to 10 numeric Telegram IDs, fixed test bot getMe verification, read-only startup audit of 29 tables/RLS, nine role memberships, no direct grants, no foreign schema/public objects/extensions/HQ and private snapshot. Fail closed before listening. The normal dark gateway is still unmodified.
- Rate attribution uses verified signed Telegram identity or server-verified session. Bounded in-memory token-hash attribution cache (64, 5 min), independent session revalidation by existing handler; cold lookup 120/min and 4 concurrent, no reliance on forwarded headers. Existing PostgreSQL 30/min actor and 300/min shared limits remain. Public unauthenticated traffic may still impede cold re-entry; not a production DDoS guarantee. No external load test or physical device test yet.
- Local available unit tests 70/70 (18/18 targeted), no local PostgreSQL executable. Updated disposable PG17 managed-owner rehearsal exercises actual read-only audit, rejects HQ object and non-TLS, uses the new ingress with two independent sessions and separate account. New CI pending; do not activate until successful. Previous documentation HEAD clan-sql [51610792890](https://github.com/Denys877/lone-wolf-hq/actions/runs/51610792890) success.
- After CI success, owner sets only private Render environment variables ALPHA_ENABLE_GAME=ENABLE_CLOSED_ALPHA, ALPHA_BOT_TOKEN (test bot only), ALPHA_RATE_SECRET (Render Generate, distinct), ALPHA_ALLOWED_TELEGRAM_IDS (numeric IDs, up to ten), retains ALPHA_RUNTIME_PASSWORD, selects `node server/clan-empire/render-alpha-runtime.mjs`. Build uses locked postgres dependency (npm ci --prefix server/clan-empire --ignore-scripts --no-audit --no-fund). Keep auto-deploy off; verify runtime log and /healthz before configuring test bot menu URL. Do not send secrets to chat or GitHub.
- Stage A OPEN: need hosted runtime audit and origin/auth negative checks, independent ACL/HQ gate, backup/restore, actual iPhone/Android WebView, all CI, final security review. No production/HQ/main/Supabase/ACL/payment changes; no agent-initiated remote SQL.

## 24.12.2026 · Render settings confirmed and installers CI complete

- Owner screenshots show intended test PostgreSQL **17.12**, Available, Frankfurt, effective **0 external IP ranges**. Workspace-level 0.0.0.0/0 is shown separately; the DB-level screen reports zero allowed external ranges. This is dashboard evidence, not an independent network probe. No ACL changes performed by the agent.
- Executable revision 9c9e7ff: [51609374144](https://github.com/Denys877/lone-wolf-hq/actions/runs/51609374144) completed rules 507/507 (0 failed), accounts, render-alpha-rehearsal and device-alpha-rehearsal success; [51609374076](https://github.com/Denys877/lone-wolf-hq/actions/runs/51609374076) clan-sql success. Logs: managed PG17 install 40 migrations, 45 templates, empty start; separate player + two HTTP clients, one training receipt, reject owner and repeat. Smoke 224 HTTP/56 receipts, 65719 ms, p50/p95 13/50 ms, no unexpected or mixed snapshots; burst 128 HTTP/64 receipts, 247 ms, p50/p95 181/236 ms, 0 unexpected; mixed 5 concurrent actions in 68 ms, 54 HTTP, p50/p95 7/57 ms, no duplicate/mixed effects.
- Next: owner manually sets ALPHA_OWNER_INTERNAL_URL (only internal URL in Render Environment), ALPHA_RUNTIME_PASSWORD (private random 32–128 allowed characters), ALPHA_PROVISION_CONFIRM and ALPHA_DB_PRIVATE_ACK. Save only, then use reviewed install command on tested branch; remove owner secrets immediately after confirmed one-time install. Game remains dark. No actual hosted DB initialization yet, no phone test, no production or paid change. Stage A OPEN.

## 24.12.2026 · Managed-owner CI PASS, one-time install command prepared

- [51608846775](https://github.com/Denys877/lone-wolf-hq/actions/runs/51608846775), HEAD 43408d1: completed `render-alpha-rehearsal` job 159515743298 **success**, real isolated PostgreSQL 17.12. Log confirms 40 migrations, 45 templates, empty start; rejected synthetic HQ Members table, repeat install, direct character read and SET ROLE owner; two real independent HTTP sessions, separate player, duplicate training request one receipt. rules and device-alpha-rehearsal success; clan-sql [51608846840](https://github.com/Denys877/lone-wolf-hq/actions/runs/51608846840) success; accounts still running when recorded.
- Prepared explicit one-time `render-alpha-install.mjs`, not wired into the normal dark gateway. It refuses wrong Render service ID, repo/branch, preview, external URL, non-matching internal DB host/owner/database, URL options, absent owner initialization/private-network confirmations, weak-format or reused password; requires TLS and exact isolated PostgreSQL 17. Only owner temporarily initializes the schema, closes the connection, leaves the gateway dark; no remote SQL yet. 12/12 targeted local unit tests. New CI pending.
- Await owner confirmation that PostgreSQL version=17 and external inbound IP ranges=0; verify final CI before providing exact manual deployment procedure. Use Render Environment for sensitive owner Internal DB URL and separately generated high-entropy runtime password; never in this document, GitHub, screenshots, chat or build command. Do not select installer as ordinary start command after this one-time action. Refuse on nonempty database or any error; no generic fallback.
- Remaining gates: verify actual managed instance and post-install ACL/audit, remove owner secret, scoped runtime/Telegram allowlist, backup/restore, controlled rate-key/DoS exposure, physical WebView, all CI. Stage A OPEN. No remote DB, main, production, HQ, hosted ACL, public game or payments changed.

## 24.12.2026 · Render HTTPS подтверждён; подготовка постоянной БД

- Managed-owner rehearsal [51608614805](https://github.com/Denys877/lone-wolf-hq/actions/runs/51608614805) failed before any migration (SQLSTATE 22023: JSONB array encoded as scalar by postgres.js). Replaced variable JSON array binding with fixed server-owned allowlist predicates. 10/10 targeted local tests pass; real PostgreSQL rerun pending. No remote DB touched.
- Владелец передал адрес `https://lone-wolf-clan-empire-test.onrender.com`; живой HTTPS `/healthz` вернул `{"service":"clan-empire-test","gameEnabled":false}`. Игровые маршруты ещё не активированы. Владелец разрешил создание игровых таблиц и ограниченных ролей **только** в новой `empire_alpha_test`.
- Предыдущий gateway HEAD 8fa6d96: completed rules/accounts/device-alpha-rehearsal [51605803885](https://github.com/Denys877/lone-wolf-hq/actions/runs/51605803885) и clan-sql [51605804015](https://github.com/Denys877/lone-wolf-hq/actions/runs/51605804015) success.
- Подготовлены закрытый manifest 39 SQL drafts + отдельные роли (40 SHA-256), транзакционный provisioner с проверками имени БД, владельца, PostgreSQL 17, пустой схемы, чужих схем/HQ объектов/ролей и итогового аудита; отдельный persistent driver только `render_alpha_login` / `empire_alpha_test` без наследования/owner fallback. 10/10 локальных targeted unit-тестов. Новая CI job проверяет реальный disposable PostgreSQL 17 под CREATEROLE non-superuser, запреты, первый install, повтор, отдельные аккаунты/два сеанса через настоящий HTTP. Результат CI ещё не получен; запуск на Render запрещён до подтверждения.
- Не добавлено автоматическое подключение/инициализация в исполняемый Render CLI: он остаётся dark. Следующее: проверить завершившийся managed-owner CI, исправить только доказанные сбои, затем согласовать техническую процедуру безопасного одноразового bootstrap через Render secrets, только internal DB URL, без токенов/паролей в чате или GitHub, audit private ACL/HQ, резервное копирование/восстановление, отдельные runtime credentials, allowlist Telegram и проверка мобильных клиентов.
- **Stage A OPEN**. Никаких изменений удалённых баз, hosted ACL, рабочего HQ и main; никаких платных ресурсов. Закрытие внешнего доступа PostgreSQL по итоговому состоянию и реальное iPhone/Android WebView ещё не подтверждены.

## 24.12.2026 · Render: отдельный исполняемый шлюз в закрытом режиме

- Владелец создал отдельную бесплатную PostgreSQL `empire_alpha_test` на Render, Frankfurt; по скриншоту настройки подтверждены пользователем частично, закрытие внешних IP пока не проверено итоговым скриншотом. Нет доступа к её секретам; никаких удалённых SQL/изменений не выполнялось. Не применять CI SQL без отдельного согласия.
- Completed CI `3d0042a`: [51571801669](https://github.com/Denys877/lone-wolf-hq/actions/runs/51571801669) rules 498/498, accounts и device-alpha-rehearsal success; browser 51571801662 и clan-sql 51571801680 success. Smoke 224 HTTP/56 receipts, 65773 ms, p50/p95 19/32 ms; mixed 55 HTTP, 5 simultaneous mutations in 101 ms, p50/p95 11/59 ms, no duplicate/mixed effects. Burst 128 HTTP/64 receipts, 342 ms, p50/p95 243/323 ms, 0 unexpected HTTP errors (burst p95 выше ориентировочного 250ms; не production capacity). Real WebView не проверялся.
- Новый `server/clan-empire/render-alpha.mjs`: самостоятельный HTTP entry, не запускает HQ, слушает PORT на 0.0.0.0. CLI **всегда disabled** без DATABASE_URL/токена/SQL/автоинициализации; `/healthz` и `/` сообщают gameEnabled:false, игра и API недоступны. Подготовленный injectable gateway ограничивает ресурсы точным manifest, запросы API — точным allowlist, origin, 64KB, CSP/no-store и проверяемым rateKey; не доверяет клиентским forwarded headers. 3/3 локальных теста реального HTTP, новый CI ожидается.
- Render setup: Node, branch `feature/clan-empire-v0.1`, Frankfurt, Free only, root пустой, Build `node --test server/clan-empire/render-alpha.test.mjs`, Start `node server/clan-empire/render-alpha.mjs`. Health check /healthz, auto-deploy off, никакие секреты пока не вводить. Сервис, если создан владельцем, публично маршрутизируем, но не публикует игру/данные. Сначала подтвердить фактический deploy и disabled state. 
- Stage A OPEN: ещё требуется отдельно проверенный постоянный PostgreSQL runtime, инициализация пустой согласованной схемы и backup/restore, безопасный Render proxy/rate-key gate, Telegram allowlist/bot token, живые iPhone/Android WebView, сеть/HQ gate и новый CI. Рабочий HQ, main, Supabase, hosted ACL и платежи не изменены.

## 24.12.2026 · CI runtime подтверждён, отдельный вход Telegram подготовлен

- Проверены completed jobs ревизии `26c4442ecfe68ab6a3bb13d0ee0f254f09f8e0e0`: [CI 51570581126](https://github.com/Denys877/lone-wolf-hq/actions/runs/51570581126) rules 494/494, accounts и device-alpha-rehearsal success; [clan-sql 51570581038](https://github.com/Denys877/lone-wolf-hq/actions/runs/51570581038) success.
- Mixed V2: 5 подписанных клиентов + отдельный аккаунт, 55 HTTP, 5 конкурентных мутаций за 74 мс, p50 7 / p95 50 мс, ровно один слот/одна daily claim, две тренировки с одним UUID — одна квитанция. PostgreSQL отдельный non-owner login и RLS scope подтверждены; отрицательная INSERT material_stock отклонена по RLS. Без mixed snapshots/duplicate effects.
- Smoke 4 аккаунта/8 сеансов: 224 HTTP/56 квитанций, 65 619 мс, p50/p95 12/51 мс, 0 неожиданных HTTP errors или mixed snapshots. Burst 8 аккаунтов/16 сеансов: 128 HTTP/64 квитанции, 255 мс, p50/p95 180/242 мс, 0 unexpected; 30 accepted/10 ожидаемых 429 на общем ключе. 181 исход/226 отказов hunt parity и SQL/PostgREST account/role/rollback/replay PASS. Длительный профиль 10+ минут в этой ревизии не запускался (исторические extended отдельно).
- Добавлены отдельные `closed-alpha.html` и `closed-alpha-bootstrap.mjs`, только HTTPS /clan-empire-test/ и server-owned same-origin config, Telegram initData в памяти, никакого fallback, Supabase endpoint или внешних запросов с proof. Старый alpha-entry gate сохранён. V2, training и daily включены только в новом entry; базовые 9 common рецептов показывают реальные остатки и проверены против серверного RECIPES, UI не списывает ресурсы. 56/56 доступных локальных Node tests, 5/5 targeted; полный CI новой ревизии ожидается.
- **Stage A OPEN**: новый entry не опубликован и не является играбельным Telegram deployment. Нужен изолированный постоянный runtime (CI driver намеренно только disposable empire_ci), узкий HTTP static/API bridge, backup/restore, отдельный хост и выбранная сеть, реальные iPhone/Android WebView, полный ACL/HQ gate. Любые изменения удалённой тестовой БД требуют согласования; ни один внешний сервис не активирован. Main, production, HQ/MLBB, базы/ACL, платежи не изменены.

## 24.12.2026 · CI runtime с отдельным логином и account scope

- Актуальный HEAD `e4cbf2b976f4118d36f47539ad0a9a90a60b99db`: предыдущая подтверждённая сборка 8cf34aa (51560112004/51560112049) success, документационный коммит e4cbf2b clan-sql [51560915498](https://github.com/Denys877/lone-wolf-hq/actions/runs/51560915498) success.
- Новый closed-alpha-driver: только disposable empire_ci и отдельный ci_alpha_login NOINHERIT / NOSUPERUSER / NOBYPASSRLS, точные SQL allowlists на операцию, проверка current_user/session_user, блокировка сеанса и выбор account_id в одной транзакции. Отдельные mutation роли, запрещены несогласованные identity/account параметры. Restrictive RLS для hunt/inventory/craft/daily/training, разрешение на строки только установленного в транзакции account_id. Доверенный сервер управляет GUC; это не защита при компрометации самого серверного DB login.
- Mixed rehearsal теперь использует отдельное случайное подключение runtime, owner только создаёт синтетические данные и проверяет итоги. Отдельные проверки отсутствия scope, доступа к другому аккаунту, запрета SET ROLE postgres и прямого чтения базовым логином; V2 вместо v1, повтор тренировки с двух сеансов и одна квитанция. CI ещё ожидается. Локально 51/51 доступных Node tests и syntax, включая 3 новых теста driver. Пароль синтетический, только в процессе CI; отключение логина в finally.
- Stage A OPEN. Hosted DB/ACL, HQ, main, платежи не изменены. Внешний HTTPS-хост и реальный бот не настроены; до любого постоянного remote test DB требуется согласование. 

## Итог изолированной проверки 8cf34aa

CI 51560112004 rules 491/491, accounts, device-alpha-rehearsal success. Clan-sql 51560112049 success. Охота 181 исход и 226 ожидаемых отказов совпали. Smoke 224 HTTP, 56 квитанций, 65477 мс, p50/p95 11/19 мс, без неожиданных ошибок. Mixed под отдельными ролями 5 синтетических клиентов и другой аккаунт, 47 HTTP, 5 действий за 58 мс, p50/p95 4/30 мс, без двойной выдачи. Training RPC 8 повторов двух сеансов PASS. Длительный профиль в этой сборке не запускался.

Stage A OPEN. Тестовый драйвер использует административное подключение CI для SET LOCAL ROLE. Нужен отдельный runtime без административного доступа, аудит прав всех строк и границ доступа, проверка HTTPS и Telegram на реальных телефонах. Нет публикации, hosted Data API мутаций охоты и постоянной базы. Перед размещением согласовать отдельный хост и план БД, резервной копии и отката. Не переносить CI grants на общий Supabase.

## Подготовка меню тестового бота

CI 51559381789 после c5ef190 подтвердил SQL/JS 181 результата и 226 ожидаемых отказов. Offline prepareTestLaunch для LoneWolfClanEmpireTestBot, только заданный HTTPS origin, непустой список тестировщиков. 2/2 локальных теста. Бот и хост не изменены. Требуется отдельный согласованный HTTPS-домен и разрешение на persistent test DB. CI ролей ещё проверяется. Stage A OPEN.

## Ограничение ролей mixed CI

После проверки синтаксиса добавлены четыре отдельные NOLOGIN роли только в empire_ci. Убрано выполнение игровых мутаций через reset role владельца, проверяется current_user каждого действия. Тестовые права на таблицы ограничены по операциям, но охватывают все строки, включая UPDATE для FOR UPDATE. Не применять на hosted БД. Проверка CI ожидается. Stage A OPEN.

## Изолированный PostgreSQL API закрытой альфы

Добавлен выключенный по умолчанию closed-alpha.mjs с обязательным allowSubject и отдельными драйверами. Подключены существующие тренировка, охота с наградами/добычей, инвентарь, магазин, крафт, daily, снимки. Перед действием проверяется хэш сеанса под FOR SHARE в той же транзакции. Mixed CI использует этот обработчик. 46/46 локальных Node tests, включая запрет отозванных и посторонних сессий. Ждём реального SQL CI. Не переносить тестовый драйвер в hosted среду — часть операций использует владельца disposable DB. Это отдельный PostgreSQL путь, hosted Data API не включён. Stage A OPEN, нет разрешения на удалённые изменения и закрытый HTTPS ещё не подключён.

## Исправление передачи JSONB для охоты

6c963fd, CI 51553923079 accounts failed (22023, plan_data_hunt line 25). Rules, device-alpha-rehearsal и clan-sql 51553923134 success. Передаём объекты через tx.json вместо предварительного JSON.stringify, без изменения баланса. Node reference и syntax прошли, нужен повтор SQL CI. Stage A OPEN.

## 24.12.2026 · Data API hunt: проверка эквивалентности боевых правил

- HEAD `f7818854c6a02a4961f790857b04dfe473e4f7e5`: [CI 51550479204](https://github.com/Denys877/lone-wolf-hq/actions/runs/51550479204) rules 487/487, accounts, device-alpha-rehearsal success; [clan-sql 51550479274](https://github.com/Denys877/lone-wolf-hq/actions/runs/51550479274) success. Completed accounts logs: SQL role/energy recovery/title/achievement/replay/rollback PASS, реальный PostgREST training 8 concurrent replays / 2 sessions, shared snapshot, other account, revoked/wrong actor/UUID denial PASS. Smoke 224 HTTP/56 receipts, 65488 ms, p50/p95 11/19 ms; burst 128 HTTP/64 receipts, 179 ms, p50/p95 121/169 ms; 30 accepted/10 expected 429. Не hosted.
- Новый приватный `plan_data_hunt` (SQL IMMUTABLE/SECURITY INVOKER, только existing NOLOGIN hunt role, никакой публичной RPC, ни одного изменения игровых строк). Сверка 5 врагов, порогов уровней, здоровья/энергии/времени, 100-раундового боя, бонусов экипировки и mitigation, XP/золота/материалов с существующими JS-правилами. 407 детерминированных входов (181 результата: 112 побед/69 поражений; 226 ожидаемых отказов) в Node reference; локально 45/45 доступных тестов, синтаксис integration проверен. Новая реальная SQL/JS parity в disposable CI ожидается.
- Это промежуточный этап охоты, **не маршрут мутации**: после PASS добавить транзакцию session/character lock → расчёт по состоянию DB → receipt → XP/HP/энергия/wallet/material/loot/chronicle/achievements → commit, проверку конкурентности, replay, ошибки и rollback. Не менять вероятности добычи или игровой баланс. Не подключать incomplete hunt endpoint.
- Stage A OPEN: ещё нет hosted ACL/HQ gate/закрытого HTTPS/WebView iPhone+Android, новый CI не завершён. Main, production, удалённые DB/Auth/ACL, HQ/MLBB и платежи не изменены; не использованы платные ресурсы. Любое удалённое изменение тестовой БД предварительно согласовать.

## 24.12.2026 · Data API training (изолированный draft)

- HEAD `bb519c144a2641c13be0435e1d8f14c2ddc84e07`: [CI 51548311848](https://github.com/Denys877/lone-wolf-hq/actions/runs/51548311848) rules (486/486), accounts, device-alpha-rehearsal — success; [clan-sql 51548311973](https://github.com/Denys877/lone-wolf-hq/actions/runs/51548311973) success. Completed accounts logs: SQL empty allowlists и narrow grants PASS, реальный PostgREST JWT и регистрация, replay denial, concurrent registration, independent accounts/sessions, revocation, rate limiter PASS. Smoke 224 HTTP/56 receipts, 65546 ms, p50/p95 12/21 ms, 0 unexpected errors/mixed snapshots. Burst 128 HTTP/64 receipts, 338 ms, 163/247 ms, 0 unexpected, shared limiter 30 accepted/10 expected 429. Не hosted.
- Новый opt-in `training_resolve`: только хэш сеанса и UUID запроса; SQL проверяет actor + tester, держит share lock сеанса до commit, отдельная training NOLOGIN роль без прямого доступа к сеансам/HQ; блокировка персонажа, расход энергии, +5 XP и запись квитанции одним transaction, level/title/achievement/chronicle на тех же правилах. Сервис выключен по умолчанию (`enableTraining`), принципал Auth доверенный backend, не игрок. Ошибка нехватки энергии без расхода/receipt; никаких retries или legacy fallback.
- Локально 44/44 доступных Node tests, 7/7 targeted Data API. SQL parity/ACL/rollback и реальный gateway с 8 конкурентными replay двух сеансов внесены в CI; новый CI ожидается. Не считать hosted training готовым. Следующий шаг после CI — охота с ограниченной mutation ролью и квитанциями.
- Этап A OPEN: полный hosted ACL/HQ gate, тестовый HTTPS стенд, реальные iPhone/Android WebView и текущий CI ещё не завершены. Не изменены main, production, удалённые БД/Auth/ACL, HQ/MLBB, платежи. Перед remote test изменением необходимо согласование.

## 24.12.2026 · закрытый Data API: аккаунты и сеансы

- Проверен HEAD `4dbf393757d182d7aae0ee8d3b191a3be3944668`, [CI 51477036570](https://github.com/Denys877/lone-wolf-hq/actions/runs/51477036570): accounts, rules, device-alpha-rehearsal — success. Completed accounts logs подтверждают реальный локальный PostgREST JWT/signature/audience/expiry, actor, account, revoked session, private schema denial; SQL fixture success.
- Новый **неподключённый** серверный адаптер Data API: login/logout, регистрация, чтение персонажа, snapshot v2 и shared rate limiter; SQL закрыт двумя пустыми по умолчанию допусками (Auth actor + Telegram tester). NOLOGIN владельцы, read-only допуск игрока, серверная проверка Telegram HMAC, идентичность для регистрации определяется хэшем текущего сеанса, блокировка сеанса при регистрации, отозванный сеанс не может регистрировать персонажа. Никакого подключения к реальным Telegram/Supabase и никаких новых публичных маршрутов.
- Локально 43/43 доступных Node tests; в том числе 2 новых mock HTTP теста. Проверен синтаксис gateway shell/JS. SQL grant/gate и фактический HTTP PostgREST registration/replay/concurrency/account isolation внесены в CI; результаты нового CI ещё ожидаются. Следующий шаг — после CI добавлять отдельные игровые мутации (training, hunt и т.д.) с проверкой полномочий, повторов и квитанций.
- Stage A OPEN: ещё нет рабочего закрытого HTTPS стенда, реальные iPhone/Android WebView, hosted ACL/HQ gate и новый CI не завершены. Перед любым remote test изменением необходимо согласование владельца. Main, production, HQ, удалённые базы и ACL не изменены; платные ресурсы не использованы.

## 24.12.2026 · Data API proof-of-concept (без Render)

- Проверена актуальная ветка `296870e037faaea89bfe4999ac6789b95c24ea42`; прошлый [CI стенда](https://github.com/Denys877/lone-wolf-hq/actions/runs/51400184697) rules/accounts/device-alpha-rehearsal success. Отдельный тестовый бот создан владельцем: @LoneWolfClanEmpireTestBot, токен не запрашивался.
- Read-only аудит тестового Supabase: pg_net, 34 public таблицы, 6 активных cron, из них 2 сетевые; 0 RPG login roles. authenticated не имеет прямых прав на public таблицы/функции; anon/authenticated не имеют EXECUTE на public SECURITY DEFINER. Не делать вывод о прочих схемах и hosted API до полного аудита.
- Добавлен [неактивный Data API proof-of-concept](release/clan-empire-data-api-review.md): отдельный RPC только snapshot v2, пустой по умолчанию singleton допуска Auth-actor, NOLOGIN/NOBYPASSRLS owner, без прямого подключения, секретов проекта или service_role. SQL-черновик ограничен disposable DB, тестовые JWT claims синтетические; 4/4 локальных mock HTTP tests. SQL fixture в CI ожидается. Не считать hosted Data API готовым; реальный JWT/Auth, права других схем и мутации ещё не проверены.
- Дополнительный локальный gateway integration: отдельный PostgREST v14.17 в CI network, синтетические JWT/роль authenticator, фактическое HTTP-чтение и проверки подписи, audience/expiry, actor, отзыва, приватных схем. Синтаксис проверен; CI ожидается. Не считать hosted Data API готовым.
- Stage A OPEN. Удалённые БД, auth, main, HQ, hosted ACL/endpoint не изменены. Никаких платных ресурсов. Перед любым remote test изменением требуется согласование владельца.

## 23.12.2026 · итоговая сверка completed CI

Проверен HEAD `2ef7c2710fb17fc27c50c259496f1c91c2d22912` и completed job logs. Исторические записи ниже сохранены; их отметки «ожидается» заменены текущим итогом здесь.

| Ревизия / CI | job rules/accounts | Профиль | HTTP / уникальные квитанции | Длительность | p50 / p95 |
| --- | --- | --- | --- | --- | --- |
| [bd661c7](https://github.com/Denys877/lone-wolf-hq/actions/runs/51394986467) | success / success, 476/476 | extended | 480 / 84 | 609252 мс | 9 / 16 мс |
| [ff82f72](https://github.com/Denys877/lone-wolf-hq/actions/runs/51396098645) | success / success, 480/480 | extended final v2 | 480 / 84 | 609750 мс | 17 / 25 мс |
| [562032c](https://github.com/Denys877/lone-wolf-hq/actions/runs/51396652579) | success / success, 480/480 | smoke, opt-in extended skipped | 224 / 56 | 65434 мс | 10 / 18 мс |

- Все rules: 0 failures/cancelled/skipped. Во всех трёх accounts отдельный burst двух сеансов с одним ключом: 30 accepted, 10 ожидаемых HTTP 429, одна training receipt. Длительные тесты — 4 аккаунта/8 сеансов, 20 раундов; ноль неожиданных HTTP errors, mixed snapshots или нарушений проверяемых инвариантов. p95 ниже локального порога 250 мс. Это не production capacity; распределение lock waits/SQL timeouts в метриках длительного профиля отдельно не измерено.
- Дополнительные smoke bd661c7: 224/56, 65467 мс, p50/p95 10/17; ff82f72: 224/56, 65717 мс, 17/30. Mixed bd661c7: 5 мутаций, 53 мс, 47 HTTP, p50/p95 5/42; ff82f72: 84 мс, 47 HTTP, 7/54; 562032c: 46 мс, 47 HTTP, 5/26. Один свободный слот/одна daily claim, без mixed snapshots или duplicate effects. Пять подписанных сеансов + второй аккаунт.
- В каждом completed accounts успешно прошли PostgreSQL 17 schema/backup restore, Deno, аудит effective privileges (отрицательный grant regression), training/hunt/shop/quest/крафт/экипировка/награды, re-entry, UTC rollover, shared limiter, snapshot v1 и v2. Финальные v2 ff82f72/562032c: restricted role, authenticated account binding, committed/uncommitted materials/potions/daily/quest/achievement MVCC, revocation, неизменный v1. В логах PostgreSQL есть ожидаемые отрицательные проверки permission denied, forbidden, bag_full, request_conflict, insufficient_gold и другие; не интерпретировать как неожиданные сбои. Часть mutation adapters (включая daily) owner-only в disposable DB, это не hosted runtime audit.
- [Browser 562032c](https://github.com/Denys877/lone-wolf-hq/actions/runs/51396652705) success: Chrome 159.0.8154.58, 6 ширин, 3 языка, 10 форм/стадий, 429 legacy/v1/v2 до мутации/после commit, только явный replay, отсутствие фоновых повторов/split fallback; recovery с/без Web Locks. [Clan storage ff82f72](https://github.com/Denys877/lone-wolf-hq/actions/runs/51396098627) и [562032c](https://github.com/Denys877/lone-wolf-hq/actions/runs/51396652635) success.
- Новая отдельная offline DB rehearsal `2ef7c27`: [CI](https://github.com/Denys877/lone-wolf-hq/actions/runs/51400184697) job device-alpha-rehearsal **success**, rules 480/480, accounts ещё выполняется на момент сверки; [clan-storage](https://github.com/Denys877/lone-wolf-hq/actions/runs/51400184755) success. Лог: чистая disconnected RPG DB без HQ/pg_net/login ролей, отрицательные искусственные net и Members gates сработали, два аккаунта и общий снимок двух сеансов подтверждены. Это одноразовый стенд, не опубликованный тестовый сервис.
- **Stage A OPEN**: нужны реальный iPhone/Android Telegram WebView, полный network ACL/role/HQ gate на выбранной изолированной среде и допуск тестового хоста. Не активировать hosted endpoints. Удалённые БД, main, HQ, ACL, production, платежи не менялись.

## 23.12.2026 · подготовка закрытой альфы на физических устройствах

- Два длительных профиля **success**: [bd661c7](https://github.com/Denys877/lone-wolf-hq/actions/runs/51394986467) — 609252 мс, 480 HTTP/84 квитанции, p50 9/p95 16 мс; [ff82f72](https://github.com/Denys877/lone-wolf-hq/actions/runs/51396098645) — 609750 мс, 480 HTTP/84 квитанции, p50 17/p95 25 мс. По 4 аккаунта/8 сеансов, без неожиданных HTTP-ошибок и смешанных снимков; это изолированный профиль, не оценка production capacity. [562032c](https://github.com/Denys877/lone-wolf-hq/actions/runs/51396652579) rules/accounts success; browser success.
- Только чтение тестового Supabase: pg_net присутствует, 6 активных cron jobs, из них 2 с обращением к сетевым функциям. Не удалять pg_net, не менять ACL и не отключать задания HQ. Решение — отдельный plain PostgreSQL без HQ и pg_net; не использовать существующие проекты. Удалённые БД не изменялись.
- Добавлен отдельный offline disposable Docker rehearsal + preflight SQL с отрицательными проверками net/HQ, учётными записями и сессиями. CI device-alpha-rehearsal success (см. итоговую сверку выше). [Инструкция тестировщика и условия допуска](release/clan-empire-device-alpha.md). Стенд не опубликован; нужен отдельный разрешённый хост/HTTPS, тестовый Telegram bot, проверка ролей мутаций, согласование remote DB, реальные устройства. Stage A OPEN; main/HQ/production без изменений.

## 23.12.2026 · расширенное чтение этапа A и длительная нагрузка

- База: `ce78395`. `d9088ca` — приватный SQL v2 без активации: отдельные NOLOGIN / NOBYPASSRLS owner и runtime роли, одна STABLE-команда с v1 + material_stock + potion_stock + последний daily claim / UTC day. Аккаунт извлекается только из проверенного v1 результата. [CI d9088ca](https://github.com/Denys877/lone-wolf-hq/actions/runs/51331664773) rules/accounts success; [clan-storage success](https://github.com/Denys877/lone-wolf-hq/actions/runs/51331664720). Лог accounts подтвердил MVCC до/после commit, отрицательные права, отзыв, изоляцию и неизменный v1. Повторный mixed: 5 мутаций, 47 HTTP, p50 5 мс, p95 41 мс; sustained smoke: 224 HTTP/56 квитанций, 65 542 мс, p50 12 мс, p95 21 мс; 30 accepted/10 HTTP 429.
- Следующий коммит: отдельный непубличный адаптер v2 с валидацией ресурсов, UTC дня, суммы/ступени daily, проверкой токена и отсутствием fallback; локально 7/7 snapshot тестов. Расширены негативные проверки RLS/прав и реальный service adapter integration. В workflow добавлен opt-in профиль `[extended-soak]`: 20 раундов с 32-секундной паузой, 4 аккаунта/8 токенов, 480 HTTP, повтор UUID training/shop/daily, v2 чтения, 84 квитанции, итоговые DB-инварианты, p95 <=250 мс как локальный критерий. Это план запуска, результат ждать по CI; не считать завершённым до success. Дневная мутация в нагрузочном тесте owner-only на disposable DB.
- Ворота A остаются OPEN: задания/достижения и клиентский v2 transport, реальные Android/iPhone Telegram WebView, полный финальный аудит сетевых прав и HQ, длительная нагрузка до подтверждения. Удалённые БД, main, HQ, публичные API и production не изменялись. Не включать деплой. После CI сверить фактические показатели, затем реализовать bounded quest/achievement чтение и проверки клиента; реальные устройства требуют отдельного тестового окружения и людей с обоими устройствами.

### Расширенный v2: квесты, достижения и транспорт клиента

- `bd661c7`: [CI](https://github.com/Denys877/lone-wolf-hq/actions/runs/51394986467) rules success, accounts прошёл аудит effective privileges и расширенный v2 SQL/role/service integration; на момент записи выполняется 10+ минутная нагрузка. Не записывать success до завершения job.
- Следующий коммит доводит v2 до согласованного снимка заданий и достижений: ежедневные/недельные counts на общей UTC границе, четыре текущие квитанции claim, максимум восемь achievement IDs, серверный questStatus из того же MVCC. Проверены bounded поля и отрицательные права, тест reader до/после общей транзакции daily + quest + ресурсы + XP + достижение. Новая опциональная private handler route `/v1/snapshot/read-v2` не активирована в runtime/edge, по умолчанию 404. Клиентский флаг enableAtomicSnapshotV2 по умолчанию false, v1 fallback запрещён, session/account/generation checks сохранены; отдельная проверка RU/UK/EN UI на реальных устройствах требует тестового доступа. 37/37 локальных snapshot/client/window/recovery тестов, синтаксис integration проверен. CI с `[extended-soak]` должен проверить финальный контракт и повторить 10-минутный профиль. Не считать текущий код прошедшим SQL/нагрузочный CI до получения результатов.
- Технический gate A остаётся OPEN: дождаться финального CI, проверить реальный iPhone/Android WebView и аудит network ACL/HQ. Известный [network blocker](release/clan-empire-network-blocker.md) запрещает подключение к удалённой тестовой БД до совместимого owner-level решения; не обходить или менять ACL самостоятельно. Все проверки только синтетические и изолированные; main, production, удалённые базы и HQ не менялись.

### Аудит и браузерный тест расширенного режима

- `ff82f72`: [rules/accounts CI](https://github.com/Denys877/lone-wolf-hq/actions/runs/51396098645) rules success, accounts выполняется; [browser CI](https://github.com/Denys877/lone-wolf-hq/actions/runs/51396098839) success (предыдущие браузерные сценарии), [clan-storage](https://github.com/Denys877/lone-wolf-hq/actions/runs/51396098627) success.
- Подготовлены расширенный сценарий Chrome для v2, отрицательный edge route regression и отдельный [отчёт аудита](release/clan-empire-stage-a-security-review.md). Python syntax passed; реальный browser v2 CI ожидается. Не меняет производственный код, схему или hosted endpoint. Финальные результаты обоих длительных профилей ещё ожидаются. Сетевой blocker и реальные устройства остаются обязательными незакрытыми воротами.

### Подтверждённые результаты финального кода

- `ff82f72`: [rules/accounts CI](https://github.com/Denys877/lone-wolf-hq/actions/runs/51396098645) **480/480 Node tests**, 0 падений и пропусков. Шаг расширенного SQL v2 (материалы/зелья/daily/quest/achievements, отрицательный role audit, настоящий service/HTTP adapter и MVCC) **success**. Весь accounts job ещё ожидает 10+ минутную нагрузку.
- `562032c`: [browser CI](https://github.com/Denys877/lone-wolf-hq/actions/runs/51396652705) **success**, Chrome 159.0.8154.58. Подтверждены legacy/v1/v2 (atomic=2) 429 до мутации и после commit, точный ручной replay и отсутствие split fallback, три языка/шесть ширин/десять форм/стадий, recovery вкладок с/без Web Locks. [Clan storage](https://github.com/Denys877/lone-wolf-hq/actions/runs/51396652635) success. [Rules/accounts](https://github.com/Denys877/lone-wolf-hq/actions/runs/51396652579) rules success, accounts ещё выполняется. Коммит содержит только тесты/документацию, код игры соответствует ff82f72.
- Оба длительных профиля [bd661c7](https://github.com/Denys877/lone-wolf-hq/actions/runs/51394986467) и [ff82f72](https://github.com/Denys877/lone-wolf-hq/actions/runs/51396098645) уже достигли соответствующего шага и выполняются; логи job недоступны до окончания. Не считать пройденными. После завершения прочитать метрики и при сбое исправить и повторить. Этап A **OPEN** из-за ожидаемой нагрузки и реальных устройств/сетевого gate/HQ.

## 23.12.2026 · интегральные проверки этапа A

Начало с `d20f84b`. [Последний CI fdb1f20](https://github.com/Denys877/lone-wolf-hq/actions/runs/51325640559): rules/accounts и Clan storage success, 471/471; 224 HTTP/56 квитанций за 65,8 с. Этапы A/B открыты. В этой сессии снова фокус на конкурентности и согласованности этапа A.

### Цикл 1: исправление регенерации здоровья в атомарном снимке

- `cbf7cc8`: воспроизведено локальным регрессионным тестом 0 HP после истечения минуты, хотя authoritative hunt-cycle допускает восстановление. Снимок возвращал сырое здоровье, поэтому интерфейс мог ошибочно блокировать охоту после поражения. В draft SQL добавлено чтение health_at; snapshot-service применяет существующую restoreHealth на том же серверном времени, что и energy; без записи в БД. Raw healthAt обязателен, будущий timestamp отвергается. Формат API v1 неизменен; legacy character/read не изменялся. Build package включает health.mjs. Приёмочный integration проверяет восстановление 1 HP и 51 энергии при неизменных сохранённых 0 HP и 50 энергии.
- До исправления регрессия упала (0 !== 1); после — локально 87/87 доступных Node 24 тестов, 0 падений. [CI cbf7cc8](https://github.com/Denys877/lone-wolf-hq/actions/runs/51327217828) rules/accounts success, 472/472; Clan storage success. Не применять draft к удалённой БД.
- Далее: одновременно выполнить покупку, охоту, крафт, экипировку и daily через независимо подписанные сеансы и атомарный клиентский снимок; проверить потери ответа и сходимость.

### Цикл 2: смешанная конкурентность пяти подписанных устройств

- `897312b`: mixed-snapshot.integration.mjs и workflow. Пять независимых подписанных Telegram-сеансов одного аккаунта и второй изолированный аккаунт; одновременно покупка, охота, крафт, экипировка и daily. Один незанятый слот, проверка согласованности XP/энергии/кошелька/инвентаря, потерянный ответ после ежедневной награды и повтор UUID, одновременный повтор между устройствами, logout одного сеанса, отсутствие split-read fallback. Snapshot и shop работают через ограниченные роли, прочие mutation adapters в одноразовой CI БД от owner; это не подтверждает hosted grants.
- Синтаксис Node 24 проверен. [CI 897312b](https://github.com/Denys877/lone-wolf-hq/actions/runs/51328090688): rules/accounts и clan-storage success. Реальный лог: пять конкурентных мутаций за 55 мс, 46 HTTP запросов, p50 6 мс / p95 55 мс, один слот и одна daily выплата, нет смешанных снимков и повторных эффектов. Повторный soak 65 895 мс, p50 13 мс / p95 74 мс, 224 HTTP и 56 квитанций.

### Цикл 3: технические критерии и повторная попытка браузерной проверки

- `051e764`: актуализирован release/clan-empire-stage-a-technical-gates.md: реализованный v1, доказательства CI, ограничения данных v1 и проект bounded v2, предлагаемый 10+ минутный изолированный профиль нагрузки, обязательные незакрытые ворота. Повторный soak на cbf7cc8: 224 HTTP/56 квитанций, 65 539 мс, p50 12 мс, p95 21 мс; 30 accepted / 10 HTTP 429 из 40 запросов с общим ключом, одна training receipt.
- `c72584a`: отдельный workflow .github/workflows/clan-empire-browser.yml исключительно для feature ветки; существующий browser-recovery.py использует установленный Chrome runner с pinned Python dependencies, перехват всех browser requests, service workers блокируются во всех контекстах. Не требуется hosted API или база. Локально /usr/bin/chromium — wrapper, /usr/lib/chromium/chromium отсутствует (exit 127); Playwright загрузка завершилась HTTP 403. Запуск существующего suite локально не состоялся. [CI браузера c72584a](https://github.com/Denys877/lone-wolf-hq/actions/runs/51328645144): Chrome 159 запустился, шесть размеров/три языка/10 этапов образов и private view/online/журналы PASS. Упал assert после 429 replay; UI отображает обновлённый снимок до асинхронного удаления journal. `5c4e570`, `4cfb088`: проверка ожидает фактическую квитанцию и очищение журнала, прежние точные assertions UUID и количества сохранены; повторный CI ожидается. Реальные Android/iOS WebView недоступны.
- Далее: проверить CI смешанных действий и браузера, исправить упавшие проверки, подтвердить итоговую ревизию. Следующий функциональный этап — согласованный расширенный снимок v2 и профиль нагрузки; A остаётся открыт, B не активируется публично.

### Цикл 4: реальная гонка вкладок в Chromium

- [CI 4c1c7ba](https://github.com/Denys877/lone-wolf-hq/actions/runs/51329105314) подтвердил browser UI, legacy И atomic refresh: HTTP 429 до мутации и после commit, точный UUID повторного запроса, нет split reads/fallback и фоновых повторов. Однако на ширине 390 с Web Locks обнаружено два разных успешных запроса покупки из двух вкладок при конкурентном захвате журнала. Диагностика: blocked=null, requests=2, второе действие завершилось. Это подтверждённая гонка, не просто timeout.
- `0aaa546`: v04-session/controller/recovery.test и browser-recovery. Отдельный account-scoped nonqueued Web Lock с ifAvailable удерживается от начала мутации до завершения refresh и журнала; короткий journal lock сохранён. Другой tab получает action_pending/refreshRequired без отправки нового UUID. Включено для execute/retry и equipment. Same-tab повтор подавляется. Без Web Locks остаётся прежняя совместимость и серверная идемпотентность, не утверждается кросс-вкладочная взаимная исключительность в старом WebView. Никакого изменения серверного API, лимитов, экономики или удалённой схемы.
- Локально 88/88 доступных Node 24 тестов: новая регрессия со специально несогласованными renderer storage проверяет отсутствие второго dispatch и отказ в equip, освобождение lock и повторный refresh. [Browser CI 0aaa546](https://github.com/Denys877/lone-wolf-hq/actions/runs/51329628285) **success**: шесть ширин/три языка/10 образов, private view, 429 legacy и atomic, восстановление покупки при закрытии вкладки в 320/390/430 с Web Locks и без них (без locks проверка восстановления, не гонки). Регрессия Web Locks на всех трёх ширинах PASS. [Rules/accounts CI](https://github.com/Denys877/lone-wolf-hq/actions/runs/51329628315) rules/accounts success, 473/473, 0 падений и пропусков; [Clan storage success](https://github.com/Denys877/lone-wolf-hq/actions/runs/51329628299). Финальный accounts: 30 accepted/10 HTTP 429; soak 224 HTTP/56 уникальных квитанций, 65 907 мс, p50 15 мс, p95 80 мс, 0 неожиданных ошибок; mixed 5 мутаций / 80 мс, 47 HTTP, p50 7 мс, p95 191 мс, один слот/одна daily выплата, нет смешанных снимков и повторных эффектов. Этап A открыт. Далее расширенный snapshot и нагрузочный профиль. Не активировать public API.

### Итог интегральной сессии

Финальная проверенная ревизия кода `0aaa546`, все три CI success (базы только disposable, браузер только offline). Два подтверждённых дефекта исправлены: неверное HP в снимке и конкурентные покупки в вкладках. Реальный браузер теперь доступен на runner, не локально. Этап A открыт: настоящие Android/iOS Telegram WebView, расширенный снимок (материалы/зелья/задания/достижения/daily), длительный профиль нагрузки 10+ минут и финальный аудит доступа/регрессии HQ. Следующий конкретный шаг — изолированный read-only v2 для ресурсов и daily с тестом MVCC, не менять v1 и не выдавать hosted grants. Затем продолжить B в черновой RPG схеме. Не изменены main, рабочий сервер, обе удалённые базы, MLBB HQ, публичные API и платежи.

## 23.12.2026 · реализация атомарного снимка (этап A)

Владелец согласовал разработку и тестирование API снимка, но не удалённые миграции и публичный доступ. Начало с `cf34398`. [CI предыдущего кода aeede27](https://github.com/Denys877/lone-wolf-hq/actions/runs/51320372102) rules/accounts success, 464/464; clan storage success.

### Цикл 1: выключенный по умолчанию read-only API

- `09974e0`: добавлены `release/sql-draft/clan-empire-v04-snapshot.sql`, `server/clan-empire/snapshot-service.mjs`, `snapshot-service.test.mjs`, `atomic-snapshot.integration.mjs`; изменены `character-api.mjs` и CI workflow. Одна STABLE SQL-команда читает персонажа/кошелёк/предметы по единому MVCC снимку; energy рассчитывается в единый серверный момент, здоровье сохраняет семантику текущего read API. Server вычисляет бонусы кузницы и боевые характеристики. API принимает только proof; повторная проверка hash токена, subject и срока/отзыва в SQL. Лимит 29 предметов, SQL читает до 30 для обнаружения превышения; ошибочный снимок целиком отклоняется. Роли owner/runtime без LOGIN/BYPASSRLS; runtime только EXECUTE, owner только чтение, RLS ограничен owner; membership не выдаётся. Не подключено к edge/runtime по умолчанию.
- Локально 82/82 доступных Node 24 теста, 0 падений. [CI 09974e0](https://github.com/Denys877/lone-wolf-hq/actions/runs/51323079181) rules/accounts success, 467/467, 0 падений и пропусков. Логи подтвердили реальные SQL проверки. Интеграционный тест проверяет реальные session store и SQL role, отрицательные права, два независимых сеанса, чтение незавершённой покупки, экипировку без изменения золота, регенерацию энергии без записи и отзыв.
- Далее: опциональный браузерный транспорт и интеграция remote-state без скрытого fallback; затем подтверждение CI. Ресурсы, квесты и хроника не входят в v1 снимка. Main, оба удалённых Supabase, public APIs, платежи не изменены.

### Цикл 2: клиентский атомарный refresh

- `072b39b`: добавлены snapshot-client и тесты; обновлены game-entry, remote-state, request-window, v04-session, alpha-entry. Флаг enableAtomicSnapshot по умолчанию false. В opt-in режиме один read вместо раздельных четырёх, строгая валидация версии, формата, инвариантов характеристик и gameId, отсутствие fallback при ошибке, подавление устаревшего ответа по generation/сеансу. 401 и 429 обрабатываются существующим transport. Подтверждённое действие не повторяется из-за неудачного чтения.
- 86/86 доступных локальных тестов, 0 падений. [CI 072b39b](https://github.com/Denys877/lone-wolf-hq/actions/runs/51323458724) rules/accounts success. Следующее: локальное соединение с реальным runtime/driver, запрет hosted opt-in, затем работа над этапом B без объявления A закрытым.

### Цикл 3: подключение к runtime только на локальном стенде

- `f1e2b88`: runtime принимает optional snapshotQuery, проверяет отдельную роль и разрешённую SQL команду; postgres-driver выдаёт snapshotQuery только при localTest=true и строго локальной БД, в read-only транзакции и с таймаутом. Edge routes не изменены, hosted opt-in запрещён. В CI временное право локальному login выдаётся и отзывается, тест проверяет реальный runtime, 404 без opt-in, отказ произвольного SQL и hosted flag. Build package включает зависимости, но не включает endpoint.
- Локально 86/86, синтаксис integration проверен. [CI f1e2b88](https://github.com/Denys877/lone-wolf-hq/actions/runs/51323847555) rules/accounts success, 471/471 тестов, 0 падений и пропусков. Подтверждена проверка реального runtime/driver в CI.
- Этап A не объявляется закрытым: физические WebView, браузер, длительный soak и аудит перед запуском открыты. Владелец разрешил работу над B параллельно с документированными блокерами A. Начать со вступления в клан и проверки полномочий в отдельной RPG схеме, без HQ и без активации API.

### Цикл 4 (B): вступление в клан и полномочия

- `b3eb059`: `server/clan-empire/clan-membership.sql`, `clan-membership.integration.mjs`, workflow. В RPG схеме добавлен журнал заявок, UUID на игрока и одна pending заявка на игрока. Повтор того же UUID возвращает прежнюю запись, конфликт payload отклоняется. Решения leader/officer проверяют текущую роль, обычный member и чужой клан не могут принять чужую заявку. Принятие создаёт только member; отказ и отзыв сохраняются. Общая блокировка account с create_clan/donate предотвращает двойное членство. RLS включён, runtime/public grants отсутствуют. Никаких изменений существующего HQ.
- Синтаксис интеграции проверен локально, [CI b3eb059](https://github.com/Denys877/lone-wolf-hq/actions/runs/51324262067) rules/accounts success; логи подтвердили сценарии. Тесты: 8 конкурентных одинаковых заявок, 8 одобрений, отрицательные права, повтор отказа/отзыва, гонка создания своего клана против принятия в другой.
- Следующая задача: полномочия назначения и снятия офицеров с идемпотентной квитанцией, запрет самоназначения, затем личная/клановая крепость и ресурсы. A открыт только с документированными ограничениями, B начат в черновой схеме; публичные API и удалённые базы не изменены.

### Цикл 5 (B): назначение офицеров без повторного изменения роли

- `8f6a4fb`: `server/clan-empire/clan-role-changes.sql`, `clan-role-changes.integration.mjs`, workflow. Только текущий leader данного клана может назначать/снимать officer; роль leader менять нельзя. Адресат из того же клана, не сам инициатор. Квитанция actor/request UUID сериализуется advisory lock; повтор прежней команды возвращает её квитанцию, но не отменяет более новое изменение. Конфликт payload отклонён, транзакция атомарна. RLS включён, runtime/public grants не выдавались.
- Синтаксис теста проверен локально, [CI 8f6a4fb](https://github.com/Denys877/lone-wolf-hq/actions/runs/51324580597) rules/accounts success. Тесты: 8 конкурентных назначений, снятие роли и старый повтор, запрет officer/чужого клана/самоназначения, разные адресаты при одном UUID.
- Следующее: независимые личные/клановые крепости, по одной на владельца, начальный уровень без изменения HQ или экономики. Баланс стоимости улучшений отдельно.

### Цикл 6 (B): личная и клановая крепость

- `c45687a`: `server/clan-empire/fortress-storage.sql`, `fortress-storage.integration.mjs`, workflow. Отдельные RPG таблицы personal_fortresses и clan_fortresses, ровно одна крепость на игрока/клан, стартовый уровень I, допустимые уровни I–V как черновая структура. Provisioning бесплатный и без наград (решение для начального прототипа), не меняет gold, PTS, клыки или казну HQ. Создание клановой крепости ограничено текущим leader; officer/member не получают эту власть. Повторные запросы возвращают существующую запись. RLS включён, публичные и runtime grants отсутствуют.
- Синтаксис интеграции проверен локально, [CI c45687a](https://github.com/Denys877/lone-wolf-hq/actions/runs/51324883051) rules/accounts success. Проверки: 8 конкурентных созданий каждого типа, чужой клан и officer запрещены, независимые крепости, неизменные личный кошелёк/казна/ledger, отсутствие grants.
- Следующая задача B: отдельный immutable набор правил сооружений и атомарные upgrades, экономический ledger казны, права на операции и тести на гонки, затем private API/интерфейс после аудита. До этого уровни лишь schema boundary, улучшения не реализованы. Не переносить экономику HQ в RPG. Этап A открыт (WebView, длительный soak, security review); stage B черновой, не публичный.

### Цикл 7 (A): устойчивый профиль atomic snapshot

- `03248c9`: `server/clan-empire/snapshot-soak.integration.mjs`, workflow. 14 раундов с паузой 5 секунд (не менее 65 секунд), 4 аккаунта, 8 отдельных тестовых токенов, 224 HTTP запроса, 56 уникальных квитанций. Настоящие SQL limiter, session store, restricted training role и snapshot role. Проверяется сходимость XP/энергии после каждого раунда, отсутствие лишних квитанций; измеряются elapsed/p50/p95. Не сбрасывает лимиты, не вызывает удалённые базы и не претендует на production capacity.
- Синтаксис проверен локально, [CI 03248c9](https://github.com/Denys877/lone-wolf-hq/actions/runs/51325260423) rules/accounts success. Логи: 65 569 мс, p50 13 мс, p95 21 мс, 224 HTTP и 56 уникальных квитанций, 0 неожиданных ошибок или смешанных снимков. Повтор на финальном коде fdb1f20: 65 805 мс, p50 14 мс, p95 50 мс, те же инварианты. Это ограниченный smoke/soak, длительный alpha-профиль ещё открыт.

### Цикл 8 (B): атомарное повышение уровня крепости

- `fdb1f20`: `server/clan-empire/fortress-upgrades.sql`, `fortress-upgrades.integration.mjs`, workflow. Таблица серверных стоимостей по kind/from_level оставлена пустой — выбор игровых цен не утверждён; test fixtures используют отдельные цены только в одноразовой БД. Личное улучшение списывает RPG gold через apply_wallet_event; клановое — из RPG казны только текущим leader, квитанция является debit ledger. Проверка expected_level и UUID до списания; гонка двух запросов с одного уровня даёт только одно повышение, старый UUID возвращает прежнюю квитанцию. Недостаток золота откатывает всё. RLS включён, runtime/public grants не выдавались.
- Синтаксис интеграции проверен локально, [финальный CI fdb1f20](https://github.com/Denys877/lone-wolf-hq/actions/runs/51325640559) rules/accounts success, Clan storage success; **471/471**, 0 падений и пропусков. Логи accounts подтвердили атомарные upgrades, откат при нехватке средств и reconciliation. Тест: отказ без правил, конкурентные повторы и разные UUID, отказ officer, stale level, нехватка золота и сверка личного ledger и клановой казны. Не изменять production или HQ.
- Следующая задача: версия и баланс правил/сооружения крепостей; затем отдельные restricted session API для клана и крепостей и локальный RU/UK/EN интерфейс. Не давать public grants до аудита; не подключать оплату. Этапы A и B открыты.

### Итог сессии

8 циклов, финальная проверенная ревизия кода `fdb1f20`. Снимок API/клиента/runtime проверен, флаг выключен и hosted driver не разрешает snapshot opt-in. B: транзакционные черновики вступления, роли, создание и повышение личной/клановой крепости, без HTTP/UI и без цен в рабочей экономике. Физические устройства/Chromium и аудит доступа перед альфой остаются открытыми. Сессия не объявляет A/B закрытыми. Следующее: версионированный каталог сооружений, серверные цены/баланс и private API с least-privilege roles; затем RU/UK/EN UI, регрессии HQ, длительная нагрузка и реальные устройства. Никаких изменений main, рабочего сервера, удалённых Supabase, MLBB HQ, публичных API, платежей. Все операции только feature branch и одноразовые CI среды.

## 23.12.2026 · независимые устройства и строгая согласованность (этап A)

Начало с `62622c0`. [CI предыдущего цикла 5a352cc](https://github.com/Denys877/lone-wolf-hq/actions/runs/51318558088): rules и accounts success. Этап A открыт.

### Цикл 1: конкурентные сеансы и ограниченный нагрузочный сценарий

- `2f02cea`: `server/clan-empire/recovery.integration.mjs` расширен: два независимых синтетических токена, конкурентная установка экипировки одного слота через настоящий HTTP handler и SQL store, последующая сверка инвентаря обоими сеансами. Затем пакет 32 конкурентных HTTP повторов одного UUID ежедневной награды, проверка ровно одной новой квитанции, неизменного золота, опыта и количества предметов. Время измеряется в CI, не является оценкой production capacity. Предыдущие сценарии конкуренции покупки, кузницы, охоты и крафта сохранены.
- Локально 79/79 доступных Node 24 тестов; синтаксис интеграционного сценария проверен. [CI 2f02cea](https://github.com/Denys877/lone-wolf-hq/actions/runs/51319575815) rules/accounts и Clan storage success; **464/464** Node-теста на полном репозитории. По логам accounts 32 HTTP повтора за 36 мс, одна квитанция и ноль новых наград. Два сеанса пришли к одинаковой экипировке. Rate-window: 30 принятых, 10 HTTP 429 и одна квитанция тренировки на общем ключе.
- Тестовый HTTP handler использует синтетическую авторизацию и разрешающий rate limiter, не претендует на проверку ограничений сети. Отдельный существующий rate-window сценарий проверяет реальные HTTP 429; ограничения не изменялись.
- Далее: доказательство атомарного чтения в изолированном PostgreSQL, техническое решение без изменения API и критерии завершения этапа A.

### Цикл 2: атомарный снимок и технические ворота

- `66cc2b4`: `server/clan-empire/snapshot.integration.mjs` тестирует read-only REPEATABLE READ на двух независимых соединениях. Конкурентная покупка после начала чтения оставляет прежний целостный снимок; следующий снимок уже включает покупку. Отдельно проверено изменение экипировки при неизменном золоте. [CI 66cc2b4](https://github.com/Denys877/lone-wolf-hq/actions/runs/51319726699) rules, accounts и Clan storage success; в логах подтверждены оба MVCC сценария и повторный burst 32 за 37 мс. Это тест прототипа от владельца одноразовой БД, не изменение API/прав/схемы.
- `c258a4d`: добавлен [дизайн строгого снимка и измеримые технические ворота A](release/clan-empire-stage-a-technical-gates.md). Требуется согласование контракта, least privilege role, независимая проверка RLS и чистого read path; реализацию до согласования не включать. Профиль длительной нагрузки и реальные WebView остаются открытыми.
- Далее: дополнить подписанными Telegram сеансами одного аккаунта в отдельных хранилищах устройств, подтвердить восстановление после потери ответа и независимый выход. Этап A открыт. Main, production, test Supabase, публичные API и платежи не изменены.

### Цикл 3: независимые подписанные устройства одного аккаунта

- `6beeec1`: `server/clan-empire/reauth.integration.mjs` добавляет две независимо подписанные синтетические Telegram initData и два отдельных storage. A теряет ответ после commit; B видит изменения только после своего чтения, проводит новую тренировку. A вручную обновляет и повторяет прежний UUID; затем устройства сверяют XP/энергию и отсутствие pending. Выход A не должен лишать B своего сеанса. Используется настоящий session store и ограниченная роль тренировки. Физических устройств нет.
- Синтаксис теста проверен локально, [CI 6beeec1](https://github.com/Denys877/lone-wolf-hq/actions/runs/51320183468) rules/accounts success. Логи подтверждают сходимость двух подписанных независимых сеансов после потери ответа и выход одного без прекращения другого.
- Следующая задача: расширить существующий rate-window сценарий многопользовательской нагрузкой на реальный limiter и restricted training store (не только синтетические чтения). Не менять лимиты.

### Цикл 4: многопользовательский нагрузочный burst

- `aeede27`: `server/clan-empire/rate-window.integration.mjs` теперь после реального минутного окна добавляет 8 уникальных аккаунтов, 16 синтетических сеансов, 128 конкурентных HTTP запросов, 64 уникальных UUID операций обучения. Реальный общий rate limiter и restricted training PostgreSQL role. Проверяются одинаковые квитанции у пар запросов, по 8 записей/40 XP/60 энергии у каждого аккаунта, 0 неожиданных статусов и измерение elapsed/p50/p95. Существующие пороги 30/300 и восстановление HTTP 429 сохранены.
- Синтаксис проверен, [CI aeede27](https://github.com/Denys877/lone-wolf-hq/actions/runs/51320372102) rules/accounts success. Полный набор 464/464, 0 падений и пропусков. Логи: 8 аккаунтов / 16 сеансов / 128 запросов / 64 квитанции, 186 мс суммарно, p50 127 мс, p95 176 мс, 0 неожиданных HTTP ошибок. Повтор ежедневной награды: 32 HTTP запроса за 35 мс, 1 квитанция, 0 дополнительных наград. Общий предел 300 и восстановление через реальную минуту подтверждены. Это bounded burst, не длительный soak test и не оценка пропускной способности production. Синтетическая авторизация; отдельно проверены подписанные тестовые Telegram сеансы. 
- Следующий конкретный этап: тестовый read-only snapshot adapter с отдельной минимальной ролью, проверка полного набора полей, единого времени регенерации и RLS в disposable PostgreSQL; реализация API-контракта только после согласования. Затем длительный нагрузочный профиль (фиксированные цели p95 и число игроков), реальная проверка Android/iOS WebView. Предыдущий Chromium download HTTP 403, не обходить сетевые ограничения. Новые тесты не выявили нарушения инвариантов; известных ограничений эвристического клиентского снимка не скрывать. Этап A открыт. Main, production, test Supabase, public APIs, платежи не изменены.

## 23.12.2026 · защита отправки при разрыве / смене сеанса (этап A)

Начало с `5432332`. [CI e0720f6](https://github.com/Denys877/lone-wolf-hq/actions/runs/51315759785) rules и accounts завершены успешно. Chromium повторно проверен: отсутствует бинарник в /opt/codex/browsers и кэше Playwright, локального пакета в apt-кэше нет; установленный ранее wrapper неработоспособен. Штатная предыдущая попытка скачивания — HTTP 403. Не обходить сетевые ограничения, не запускать публичные API.

### Цикл 1: отмена перед отправкой

- `27d8414`: при вызове игрового транспорта повторно проверяется точное соответствие уже захваченного токена живому сеансу. Если выход или истечение произошли после получения credentials, но до фактического fetch, запрос не отправляется. Уже отправленные операции по-прежнему восстанавливаются по UUID; протокол и серверная авторизация не изменены.
- `28083dd`: два детерминированных теста — выход и истечение между двумя микрозадачами. До исправления в обоих случаях 1 лишний вызов тренировки, после 0. Локально 71/71 доступных Node 24 тестов прошли. Изменены `release/clan-empire-preview/game-entry.mjs`, `server/clan-empire/game-entry.test.mjs`; новый полный CI проверить отдельно. 
- Следующая задача: привязать составные операции (охота/квест + дочитывание снимка) к непрозрачной метке сеанса, не показывать устаревшие квитанции и не считать подтверждённое начисление ошибочным только из-за потери ответа чтения. Этап A открыт. Main, production и обе удалённые базы не затронуты.

### Цикл 2: составные операции охоты и квестов

- `17d66c5`: проверка sessionStamp/epoch/gameId в обёртках всех игровых клиентов и при каждом переходе между действием и дочитыванием персонажа. Квитанция подтверждённой охоты/квеста сохраняется при обычной сетевой ошибке последующего чтения, но не возвращается старой панели при отзыве/замене сеанса. Автоматического повтора нет; не меняет серверные начисления.
- `92f1117`: три регрессии воспроизведены до исправления: 401 на дочитывании охоты, новый вход с тем же gameId до ответа дочитывания, потеря сети после подтверждённого квеста. После исправления 74/74 доступных Node 24 тестов. Файлы: `release/clan-empire-preview/game-entry.mjs`, `server/clan-empire/game-entry.test.mjs`.
- [CI первого цикла](https://github.com/Denys877/lone-wolf-hq/actions/runs/51316884291) rules и accounts success, Clan storage success. [CI второго цикла](https://github.com/Denys877/lone-wolf-hq/actions/runs/51317221462) выполняется, Clan storage success.
- Далее: проверить отмену перед отправкой на реальных подписанных сеансах disposable PostgreSQL CI; проанализировать безопасный лимит роста daily_login_receipts без смены контракта/миграций без согласования.

### Цикл 3: проверка отмены запроса на реальных аккаунтах

- `0b1a8fc`: в `server/clan-empire/reauth.integration.mjs` добавлен сценарий для двух подписанных Telegram аккаунтов. У одного игрока захваченные credentials отменены выходом непосредственно перед fetch, у другого одновременно проходит тренировка с тем же UUID. Проверяются 1 запрос по UUID, 0 квитанций и неизменные XP/энергия у вышедшего игрока, 1 квитанция и новый XP/энергия у активного. Синтаксис проверен; локально 74/74 доступных Node 24 тестов. Реальный SQL сценарий ожидает [CI 0b1a8fc](https://github.com/Denys877/lone-wolf-hq/actions/runs/51317604604), не считать выполненным до success.
- [CI второго цикла 92f1117](https://github.com/Denys877/lone-wolf-hq/actions/runs/51317221462) rules / accounts success; логи rules **459/459**, без пропусков. Повторный штатный запуск установки Chromium в текущей сессии опять завершился HTTP 403. Браузер и реальные устройства недоступны; не обходить это ограничение.

### Оценка роста квитанций ежедневной награды (решение владельца)

Текущая схема хранит отдельную квитанцию для каждого нового UUID, включая уже полученную награду. Глобальный и сетевой лимиты запросов ограничивают нагрузку, но не суммарный рост таблицы на аккаунт. Удалять по возрасту нельзя: повтор ранее принятого UUID на следующие сутки мог бы стать новой операцией. 
Рекомендация для рассмотрения: **16 новых UUID на аккаунт/сутки UTC** (не 16 наград; по-прежнему максимум одна выплата), все подтверждённые старые квитанции доступны без нового начисления, включая после смены суток. При максимуме это 5840 строк в год на аккаунт; нормальный сценарий 365. Транзакция: сервер блокирует персонажа, ищет ранее сохранённый UUID прежде лимита, получает день из серверной UTC логики, считает новые квитанции за этот день, при превышении возвращает однозначный отказ без записи/изменения кошелька. Для эффективного подсчёта понадобится проверенный индекс account_id/login_day и тест гонок. Нужен контракт отказа и клиентская обработка; при потерянном ответе на отклонённый (никогда не зафиксированный) UUID переход через полночь требует отдельной политики. Никаких SQL изменений, ограничений API или удаления квитанций не внесено. Требуется отдельное согласование перед реализацией/миграцией. 
Далее: проверить CI третьего цикла и продолжить независимое тестирование восстановлений/согласованности; согласовать атомарный снимок и квоту отдельно. Этап A открыт. Main, production и обе удалённые базы не изменены.

### Цикл 4: подтверждённая операция и последующий HTTP 401

- [CI третьего цикла 0b1a8fc](https://github.com/Denys877/lone-wolf-hq/actions/runs/51317604604) rules и accounts success. Проверка реальных PostgreSQL квитанций и подписанных независимых сеансов прошла: выход одного до отправки не мешает действию другого с тем же UUID.
- `b6a23e0`, `7c75d9e`: если мутация уже подтверждена, но последующее чтение отвергает авторизацию, сохраняется внутренний признак завершённости. Контроллер удаляет подтверждённую запись журнала и показывает authentication_required; если 401 получен на самой мутации и результат не подтверждён, сохраняется исходный UUID. Нет автоматического повторного начисления, никаких изменений HTTP-контракта.
- `195905e`: два теста с полными клиентскими цепочками; первый до исправления показывал action_completed_refresh_required вместо повторного входа. После исправления 76/76 доступных локальных тестов Node 24, 0 падений. Файлы: `release/clan-empire-preview/remote-state.mjs`, `release/clan-empire-preview/v04-controller.mjs`, `server/clan-empire/game-entry.test.mjs`. [CI четвёртого цикла](https://github.com/Denys877/lone-wolf-hq/actions/runs/51318065119) in_progress, результат ожидается.
- Следующее: проверить CI, затем проверить восстановление и синхронизацию экипировки между вкладками без автоматических мутаций. Решение владельца требуется только для изменения контракта квоты и строгого атомарного снимка. Chromium блокирует браузерную проверку, не серверную. Этап A открыт. Main, production, test Supabase, публичные API и платежи не изменялись.

### Цикл 5: синхронизация экипировки между вкладками

- [CI четвёртого цикла 195905e](https://github.com/Denys877/lone-wolf-hq/actions/runs/51318065119) rules / accounts success, полный набор **461/461**, 0 ошибок/пропусков.
- `2e96241`, `155b8f45`, `e965750`: экипировка не использует журнал UUID (установка состояния equip/unequip). Добавлен локальный BroadcastChannel на origin и gameId, который отправляет только строку equipment_changed после фактически начатой операции (включая неопределённый ответ). Соседняя вкладка того же аккаунта читает снимок, не повторяет мутацию; чужие аккаунты не получают сигнал по своему каналу. Busy/hidden откладывают чтение существующим watchProgress, закрытие освобождает канал. При неподдерживаемом/запрещённом BroadcastChannel тихая деградация до существующего lifecycle/manual refresh; токены, результаты и игровые операции в канал не передаются. Не является межустройственной realtime-синхронизацией.
- `aac4de2`, `5a352cc`: 3 теста: изоляция канала с синтетическими EventTarget, отложенный сигнал при busy и закрытие, fallback при недоступности канала, два попытанных equip/unequip с потерей ответа, отсутствие автоматического повтора, сохранение снимка и пустого журнала. Локально 79/79 доступных Node 24 тестов. Изменены `release/clan-empire-preview/watch-progress.mjs`, `watch-progress.test.mjs`, `v04-session.mjs`, `server-game-view.mjs`, `server/clan-empire/game-entry.test.mjs`.
- [CI пятого цикла 5a352cc](https://github.com/Denys877/lone-wolf-hq/actions/runs/51318558088) запущен. Браузерную проверку реального BroadcastChannel и мобильного WebView пока не считать пройденной: Chromium недоступен/скачивание HTTP 403. Следующий шаг: проверить full CI; проверить реальные браузерные сценарии при наличии среды, затем провести тестирование совместимости ручного обновления между устройствами. Продолжить независимые задачи, не включать API, main или базы. Решения владельца: квота новых ежедневных UUID и протокол атомарного снимка. Этап A открыт.

## 23.12.2026 · изоляция старой игровой панели (этап A)

Начало с `a9893be`. [CI ee1073d](https://github.com/Denys877/lone-wolf-hq/actions/runs/51313037477) завершил rules и accounts успешно. Попытка восстановления Chromium через штатный `python -m playwright install chromium` завершилась HTTP 403 (бинарника в среде нет); без обхода ограничений. Реальных Android/iOS нет.

Найдена регрессия: незакрытая панель V04 принимала новый сеанс после logout или истечения токена, если gameId остался тем же; могла отправить действие от нового сеанса. Теперь внутренняя непрозрачная метка Symbol создаётся при каждом успешном входе, панель сравнивает её с исходной. Токен не передаётся панели и не пишется в storage. Протокол API, серверные права и лимиты не изменены.
- `875b545`, `c87e0c15`, `aadca83`: метка и проверка панели.
- `93e6a4f`: два теста с настоящими клиентами и синтетическими HTTP ответами; до исправления обе регрессии воспроизведены. После исправления 67/67 доступных локальных тестов Node 24 прошли. Проверены отсутствие запросов/записей старой панели и рабочее действие новой.
- Файлы: `release/clan-empire-preview/telegram-session-client.mjs`, `game-entry.mjs`, `v04-session.mjs` (в том же каталоге), `server/clan-empire/game-entry.test.mjs`.
- Следующий цикл: одновременные операции разных аккаунтов с одним UUID, независимый прогресс и повтор через реальные SQL-квитанции в disposable CI. Затем проверка нового CI. Полного checkout и локального PostgreSQL нет; тесты из GitHub-зависимостей, не полный набор. Main и удалённые базы не затронуты. Этап A открыт.

### Второй цикл: конкуренция двух аккаунтов и потеря ответа

- `e1a6e84`: два независимых entry, одна браузерная storage, одинаковый UUID ежедневной награды. Настоящий HTTP обработчик в памяти, синтетическое хранилище. Ответ аккаунту A теряется после начисления, B получает квитанцию. После восстановления A повторяет только старый UUID по кнопке; баланс A 110 и B 210, по одной квитанции, журнал B не содержит запись A, токены не сохранены. 68/68 доступных локальных Node тестов прошли.
- `f58b876`: расширена `server/clan-empire/reauth.integration.mjs`: два подписанных Telegram аккаунта остаются активны одновременно, восемь тренировочных вызовов с одним UUID, по одной новой квитанции на аккаунт; проверка раздельных XP/энергии/инвентаря через актуальный снимок и SQL. Синтаксис проверен локально; выполнение на одноразовом PostgreSQL поручено штатному CI, результат пока ожидается. Не запускать на удалённых базах.
- Файлы: `server/clan-empire/game-entry.test.mjs`, `server/clan-empire/reauth.integration.mjs`.
- [CI первого цикла 93e6a4f](https://github.com/Denys877/lone-wolf-hq/actions/runs/51314725418) success, Clan storage success. [CI второго цикла f58b876](https://github.com/Denys877/lone-wolf-hq/actions/runs/51315049543) запущен. Этап A открыт. Следующий шаг: проверить accounts/rules этого CI, затем проверить конкурентные ежедневные награды с разными UUID в рамках одних суток. Согласование полного атомарного снимка отдельно; публичные API и платежи выключены.

### Третий цикл: конкуренция разных UUID ежедневной награды

- [CI f58b876](https://github.com/Denys877/lone-wolf-hq/actions/runs/51315049543) завершил rules и accounts успешно; из логов rules **453/453**, 0 ошибок, 0 пропусков. Реальный PostgreSQL сценарий двух подписанных Telegram аккаунтов и восьми тренировок с одним UUID прошёл.
- `fc98d21`: расширена `server/clan-empire/daily-login.integration.mjs`: 16 одновременных запросов двух свежих игроков (4 разных UUID у каждого, каждый повторён). Ожидаемые результаты на аккаунт: 1 день, 4 квитанции, 1 запись кошелька и хроники, 10 золота; каждый повтор возвращает прежнюю квитанцию. Синтаксис проверен и 68/68 доступных локальных Node тестов проходят, но PostgreSQL интеграция ожидает [CI fc98d21](https://github.com/Denys877/lone-wolf-hq/actions/runs/51315286952). Не объявлять сценарий выполненным до success.
- Следующий конкретный шаг: удостовериться в результате нового CI, продолжить проверку конкурентных мутаций и ограничения роста квитанций (без изменения контракта/удаления квитанций без решения владельца). Chromium остался недоступен. Не включать публичные API и не менять main, рабочий сервер или удалённый Supabase. Этап A открыт.

### Четвёртый цикл: смена сеанса при ожидании Web Lock

- [CI fc98d21](https://github.com/Denys877/lone-wolf-hq/actions/runs/51315286952) rules и accounts success. Конкурентный тест разных UUID ежедневной награды прошёл на одноразовом PostgreSQL: 16 запросов, две независимые выплаты, по четыре сохранённых квитанции на аккаунт.
- `058b96b`, `408a52d`: повторная проверка текущего сеанса внутри захваченной блокировки непосредственно перед записью журнала. Если сеанс заменён во время ожидания, операция не записывается и не отправляется; ошибка authentication_required, не ошибка storage. Передача метки только в памяти.
- `e0720f6`: детерминированная регрессия со сменой сеанса, пока запрошенная блокировка не получена. До исправления ожидаемый отказ отсутствовал; после исправления 69/69 доступных локальных Node 24 тестов прошли.
- Изменены `release/clan-empire-preview/v04-controller.mjs`, `v04-session.mjs`, `v04-recovery.test.mjs` (в том же каталоге). [Новый CI](https://github.com/Denys877/lone-wolf-hq/actions/runs/51315759785) in_progress, результат ожидается.
- Следующее: проверить полный CI четвёртого цикла, разобрать предел роста таблицы daily_login_receipts и предложить ограничение новых UUID на аккаунт/сутки, сохранив чтение всех старых квитанций и запрет повторной выплаты на следующий день. Не удалять квитанции и не менять контракт без согласования. Продолжить другие тесты восстановления и согласованности, пока Chromium недоступен. Полный атомарный снимок требует решения владельца. Этап A открыт. Main, production, test Supabase, публичные API и платежи не изменялись.

## 23.12.2026 · HTTP 429 и повторный вход (продолжение этапа A)

Старт с фактического HEAD `2b49be3` (10 коммитов после `0835681`). [CI 51305981390](https://github.com/Denys877/lone-wolf-hq/actions/runs/51305981390) успешно завершил rules и accounts, включая реальные PostgreSQL проверки общего HTTP лимита, повтор через минуту без второго списания, конкурентные события и RLS. [Clan storage 51305981472](https://github.com/Denys877/lone-wolf-hq/actions/runs/51305981472) также success.

- `55c5e25`: исправлена блокировка повторного входа после явного HTTP 429 до проверки Telegram-доказательства. Только подтверждённый 429 в действующем поколении сеанса освобождает ключ для ручной попытки. Потеря ответа, истечение, выход и отменённый вход сохраняют прежнюю защиту; автоматического повтора нет.
- `03f4438`: тесты повторного входа после 429 и позднего 429 после выхода.
- `9863cca`: тест полного клиентского входа после 60 секунд и двух независимых entry с настоящим HTTP-обработчиком в памяти: 30 принятых запросов, 2 HTTP 429, дополнительные запросы подавлены до окончания окна, ручной повтор с одним UUID, одна синтетическая награда. Лимитер и хранилище в этом тесте имитируются; реальная Postgres проверка уже есть в CI.

Файлы: `release/clan-empire-preview/telegram-session-client.mjs`, `server/clan-empire/telegram-session-client.test.mjs`, `server/clan-empire/game-entry.test.mjs`.

Локально Node 24: 2 новых регрессии воспроизведены до исправления; после исправления и дополнительного двухклиентского теста 62/62 тестов из полученного через GitHub набора зависимостей. Полный checkout недоступен из-за TLS ошибки; не объявлять это полным набором CI. Новый CI проверить отдельно. Реальные Android/iOS, PostgreSQL локально и публичный API не запускались. Main, production и обе удалённые БД не изменялись. Лимиты и серверная авторизация не изменены.

### Второй цикл: коалесценция чтений

- `e225e65`: ключ запросов учитывает полный адрес, тело, метод, заголовки и параметры транспорта. Запросы A/B/A к одному маршруту теперь объединяют A отдельно от B; chronicle/list включён в список чтений. Записи не объединяются, граница мутации очищает текущие ключи. Ключи только в оперативной памяти до завершения запроса.
- `ee1073d`: добавлены три сценария для повторяющихся разных тел, страниц хроники, разных адресов, методов и заголовков. До исправления получено 4 вызова вместо 2 и 1 вместо 4; после исправления 65/65 доступных локальных Node 24 тестов прошли. Проверена существующая логика паузы, ручного повтора и выхода. Лимиты безопасности не повышены.
- Изменены `release/clan-empire-preview/request-window.mjs`, `release/clan-empire-preview/request-window.test.mjs`. Новый полный CI на момент записи не завершён; не считать этап A закрытым.

Следующая задача: проверить обе задачи CI для `ee1073d` и повторить браузерные сценарии на Chromium с реальными размерами локального стенда. Затем проверить восстановление после потери соединения и раздельные аккаунты с одновременными операциями; строгий атомарный снимок согласовать отдельно. Этап A открыт, публичный доступ закрыт.


Дополнительная проверка: [CI первого цикла 9863cca](https://github.com/Denys877/lone-wolf-hq/actions/runs/51312764419) полностью success; [CI второго цикла ee1073d](https://github.com/Denys877/lone-wolf-hq/actions/runs/51313037477) rules success, accounts in progress. Clan storage для обоих прошёл. Попытка запуска шести сценариев Chromium остановилась до первого теста: `/usr/bin/chromium` ссылается на отсутствующий бинарник, а Playwright не имеет установленного браузера. Физические устройства недоступны; не считать это провалом игрового кода. Следующую сессию начать с проверки CI и доступности браузера; не обходить ограничения безопасности.

## Этап A · повторный вход, синхронизация и экономика (архив предыдущего цикла)

Начальная ревизия `4f344e7`. Последняя ревизия кода `0835681`. Публичный доступ и регистрация выключены. Изменения касаются изолированной RPG. В main и удалённые базы ничего не отправлялось.

| Коммиты | Проверенный результат |
| --- | --- |
| b3672ad, 874f20d | В двух вкладках Chromium проверено закрытие после списания, до получения ответа. Повтор покупки после перезагрузки сохранил UUID, остался один предмет и 400 из 500 золота. Проверены повреждённая запись и тихий отказ записи или удаления. |
| 01301de, bea58a2 | Ежедневная награда привязана к аккаунту и UUID. Дата определяется сервером. Повтор вчерашнего запроса возвращает прежнюю квитанцию. Восемь одновременных запросов с одним UUID дали одну выплату и одну запись в хронике. Проверены откат и разделение аккаунтов. |
| 9f3abb9 | Возврат на страницу, восстановление сети и изменение журнала игрока в другой вкладке запускают чтение данных. Во время действия сигналы объединяются до освобождения сессии. Повторы действий остаются ручными. |
| a96ef90 | В лесу показываются стоимость охоты и требования к уровню. Кнопки учитывают здоровье и энергию. Добавлено ручное обновление. Проверены подписи, ширина экрана 320 пикселей и размеры кнопок на RU, UK и EN. |
| d42bda6, 23b4de7 | Добавлены проверки результатов боя, дат и идентификатора созданного предмета. В частном клиенте появились журнал боя с боссом и результат ежедневной награды за конкретную дату UTC. Переключатели enableTraining, enableDaily, enableBosses по умолчанию выключены. |
| 891eff9, 42b8ee7 | До исправления магазин при нехватке золота отвечал HTTP 503. Теперь после поиска квитанции проверяется заблокированный баланс, сервер отвечает HTTP 409. Три одновременные операции на последние 100 золота дают одно списание. При конкуренции охоты, крафта и покупки за последнее место в рюкзаке сохраняется один новый предмет. |
| 1b7a98c | При отказе браузера в доступе к localStorage виден серверный снимок, действия заблокированы. После восстановления доступа можно обновить данные. При обнаружении истёкшей авторизации клиент скрывает данные персонажа и предлагает повторный вход. |
| 0835681 | Два соединения PostgreSQL воспроизвели покупку между чтениями. Раньше первый снимок содержал новый предмет и прежние 100 золота. Теперь клиент проверяет баланс до и после чтения персонажа и инвентаря. Устаревший снимок отбрасывается. Публикуется один предмет и 0 золота. На повторном изменении баланса клиент останавливается и предлагает обновление без повтора действия. |

### Результаты проверок

- Node 24, 435 из 435 тестов прошли без пропусков. В начале сессии прошли 420. Команда из корня репозитория — `node --test server/clan-empire/*.test.mjs release/clan-empire-preview/*.test.mjs`.
- PostgreSQL 17 в одноразовых локальных контейнерах. На чистой базе выполнены миграции, аудит прав и RLS, восстановление резервной копии и интеграционные проверки схемы. Повторно выполнены recovery, reauth, daily-login и snapshot с последней ревизией. Смена даты проверена на синтетической записи за предыдущие сутки UTC. Для проверки гонок используются разные независимые сеансы. Ряд адаптеров в тестах работает от владельца одноразовой базы.
- Локально выполнены восемь сценариев с Python Playwright 1.62 и Chromium 156. Команда — `python server/clan-empire/browser-recovery.py`. Нужны Playwright и локальный Chromium или Google Chrome. Шесть вариантов одной покупки покрывают ширины 320, 390, 430 с Web Locks и без них. Ещё два сценария проверяют синхронизацию интерфейса и вход с действиями на трёх языках. Запросы перехватываются локально, серверные ответы имитируются. Этот скрипт запускается отдельно от CI.
- GitHub Actions успешно проверил [bea58a2](https://github.com/Denys877/lone-wolf-hq/actions/runs/51300386373) и [23b4de7](https://github.com/Denys877/lone-wolf-hq/actions/runs/51301232020).
- [Проверка 1b7a98c](https://github.com/Denys877/lone-wolf-hq/actions/runs/51301782109) и [итоговая проверка 0835681](https://github.com/Denys877/lone-wolf-hq/actions/runs/51302203297) прошли. В последней сборке успешно завершены оба задания rules и accounts, включая проверку конкурентной покупки.

### Ограничения и следующая задача

1. **Следующая техническая задача** — измерить частоту HTTP 429 на локальном стенде при работе двух вкладок, проверить восстановление после окончания окна и объединение лишних чтений без изменения лимитов безопасности. Обычное обновление делает четыре запроса, при изменении баланса до семи. Повторный контроль баланса добавил один запрос. Он не обнаруживает операции с тем же итоговым балансом или изменения только опыта, энергии и экипировки. Для строгой согласованности нужен единый снимок или версия данных. Изменение протокола согласовать с владельцем.
2. Физических устройств с Telegram для Android и iOS нет. Скачивание WebKit дважды отклонено с HTTP 403. Не проверены реальные WebView, восстановление при выгрузке процесса ОС и работа на настольном Telegram. На старых WebView без Web Locks остаётся риск одновременной записи двумя вкладками. Тест без блокировок подтверждает последовательное восстановление после закрытия.
3. Журнал локален. После очистки данных устройства нельзя восстановить потерянный UUID из другой сессии. Повреждённая запись сохраняется до исправления. При успешном чтении кошелька старые ежедневные записи без UUID удаляются без нового начисления. Для повторов с UUID нужна таблица daily_login_receipts. Совместимость запросов без UUID сохранена для старого клиента, у него есть только ограничение одной наградой в сутки.
4. Черновики SQL проверены только локально. Для существующей схемы отдельно подготовить обновление функции кошелька и таблицы квитанций. Не применять исходные скрипты создания повторно на удалённых базах. Для квитанций оценить рост таблицы при многих разных UUID одного игрока за день.
5. Закрытая альфа не запущена. Перед активацией устранить [блокировку прав сетевого расширения](release/clan-empire-network-blocker.md), проверить роли и [критерии допуска](release/clan-empire-alpha-acceptance.md). Этап A открыт. На B и C остаются интеграция кланов и сетевого мира. Для D нужны реальные устройства, аудит и нагрузочные испытания. Платежи и этап E требуют отдельного решения владельца.

### Файлы текущей сессии

- `DEVELOPMENT_STATUS.md`
- `.github/workflows/clan-empire-v01.yml`
- `release/clan-empire-preview/alpha-actions.mjs`
- `release/clan-empire-preview/alpha-actions.test.mjs`
- `release/clan-empire-preview/alpha-entry.mjs`
- `release/clan-empire-preview/boss-names.mjs`
- `release/clan-empire-preview/boss-view.mjs`
- `release/clan-empire-preview/character.css`
- `release/clan-empire-preview/forest-actions.mjs`
- `release/clan-empire-preview/forest-actions.test.mjs`
- `release/clan-empire-preview/pending-operation.mjs`
- `release/clan-empire-preview/remote-state.mjs`
- `release/clan-empire-preview/remote-state.test.mjs`
- `release/clan-empire-preview/server-game-view.mjs`
- `release/clan-empire-preview/v04-action-panel.mjs`
- `release/clan-empire-preview/v04-action-panel.test.mjs`
- `release/clan-empire-preview/v04-client.mjs`
- `release/clan-empire-preview/v04-client.test.mjs`
- `release/clan-empire-preview/v04-controller.mjs`
- `release/clan-empire-preview/v04-recovery.test.mjs`
- `release/clan-empire-preview/watch-progress.mjs`
- `release/clan-empire-preview/watch-progress.test.mjs`
- `release/sql-draft/clan-empire-v02-wallet-mutation.sql`
- `release/sql-draft/clan-empire-v02-wallet-mutation.test.sql`
- `release/sql-draft/clan-empire-v04-daily-receipts.sql`
- `release/sql-draft/clan-empire-v04-security.test.sql`
- `server/clan-empire/browser-recovery.py`
- `server/clan-empire/character-api.mjs`
- `server/clan-empire/daily-login-store.mjs`
- `server/clan-empire/daily-login.integration.mjs`
- `server/clan-empire/recovery.integration.mjs`
- `server/clan-empire/shop-store.integration.mjs`
- `server/clan-empire/snapshot.integration.mjs`
- `server/clan-empire/v04-api.test.mjs`

## Архив проверок до 4f344e7

### Восстановление прогресса · этап A

Начальная ревизия `7715652`. Последняя ревизия кода `e65dc46`. Закрытая альфа не запущена.

| Коммит | Результат |
| --- | --- |
| 980e6fd | Крафт с нехваткой материалов, покупка зелья и улучшение без золота возвращают подтверждённый отказ. Кузница ищет квитанцию перед проверкой баланса под блокировкой. Изменён SQL-черновик для чистой базы. |
| 202fb65 | Клиент проверяет поля результата и соответствие действию. Неизвестная ошибка сервера не может имитировать локальное подтверждение операции. |
| 0b253de | Для семи действий проверены потеря ответа после фиксации транзакции, новый сеанс, восстановление из локального журнала и двойное нажатие повтора. Проверены две независимые сессии одного игрока. |
| 123bcb8 | Ответы привязаны к сеансу. HTTP 401 сбрасывает только отвергнутый токен. Проверены поздние ответы 200 и 401 при повторном входе тем же персонажем. |
| ee2373c | Журнал проверяет число аргументов. Выход не перечитывает хранилище. Панель показывает текущее состояние после повтора тренировки и подсказку для повторного входа на RU, UK и EN. |
| 6777fdb | Подписанные синтетические данные Telegram прошли через клиент входа, обработчик, сервис сессий и PostgreSQL. Проверены закрытие без выхода, запрет повторного входа со старым доказательством, смена аккаунта и отзыв прежнего токена. |
| 7861d1f | Инвентарь сохраняет серверный ранг 0–5. Предмет +3 остаётся улучшенным после повторного входа и экипировки. |
| e65dc46 | Web Locks упорядочивает запись и удаление операций одного аккаунта в общем хранилище вкладок. Повтор из устаревшей вкладки отклоняется. Проверены конфликт записей и выход в ожидании блокировки. |

### Проверки

- [Итоговая сборка e65dc46](https://github.com/Denys877/lone-wolf-hq/actions/runs/51299106124) прошла. Оба задания rules и accounts завершены успешно.

- Исходные [GitHub Actions](https://github.com/Denys877/lone-wolf-hq/actions/runs/51290176727) прошли. Локально на Node 24 было 408 тестов. После правок прошли 420 из 420 без пропусков. Команда из корня репозитория — `node --test server/clan-empire/*.test.mjs release/clan-empire-preview/*.test.mjs`.
- На чистом локальном PostgreSQL 17 проверены схема, RLS, аудит прав, резервирование и восстановление синтетических данных, откат транзакций и интеграционные сценарии. Deno проверялся в GitHub Actions. [Сборка 123bcb8](https://github.com/Denys877/lone-wolf-hq/actions/runs/51298106103) и [сборка 6777fdb](https://github.com/Denys877/lone-wolf-hq/actions/runs/51298515256) прошли. [Сборка 7861d1f](https://github.com/Denys877/lone-wolf-hq/actions/runs/51298723462) также прошла. Локально оба интеграционных сценария дополнительно выполнены с Web Locks из Node 24.
- В `recovery.integration.mjs` тестовые сеансы проходят через настоящие HTTP-обработчики мутаций в памяти. После тренировки, охоты, покупки, улучшения, покупки зелья, крафта и босса получены 10 115 XP, 65 энергии, 355 золота и три предмета. Проверены расход материалов, награды и одно зелье. Повтор старой тренировки вернул исходные 60 энергии, актуальный снимок содержал 55. При конкуренции за последние 5 энергии прошла ровно одна тренировка.
- В `reauth.integration.mjs` настоящий клиент использует синтетическую подпись и отдельный серверный сеанс для каждого входа. На втором аккаунте отсутствуют чужая операция и предмет. У первого после восстановления 5 XP и 95 энергии. Сценарии запускаются последними в задании accounts на одноразовой базе. Часть адаптеров использует владельца локальной базы. Эти тесты не подтверждают права всех будущих ролей на удалённом сервере.

### Изменённые файлы

- `.github/workflows/clan-empire-v01.yml`
- `release/clan-empire-preview/game-entry.mjs`
- `release/clan-empire-preview/inventory-client.mjs`
- `release/clan-empire-preview/inventory-view.mjs`
- `release/clan-empire-preview/pending-operation.mjs`
- `release/clan-empire-preview/pending-operation.test.mjs`
- `release/clan-empire-preview/server-game-view.mjs`
- `release/clan-empire-preview/telegram-session-client.mjs`
- `release/clan-empire-preview/v04-action-panel.mjs`
- `release/clan-empire-preview/v04-action-panel.test.mjs`
- `release/clan-empire-preview/v04-client.mjs`
- `release/clan-empire-preview/v04-client.test.mjs`
- `release/clan-empire-preview/v04-controller.mjs`
- `release/clan-empire-preview/v04-recovery.test.mjs`
- `release/sql-draft/clan-empire-v04-forge.sql`
- `server/clan-empire/crafting-service.test.mjs`
- `server/clan-empire/crafting-store.integration.mjs`
- `server/clan-empire/crafting.mjs`
- `server/clan-empire/crafting.test.mjs`
- `server/clan-empire/forge-store.integration.mjs`
- `server/clan-empire/game-entry.test.mjs`
- `server/clan-empire/inventory-client.test.mjs`
- `server/clan-empire/potion-store.integration.mjs`
- `server/clan-empire/potions.mjs`
- `server/clan-empire/potions.test.mjs`
- `server/clan-empire/reauth.integration.mjs`
- `server/clan-empire/recovery.integration.mjs`
- `DEVELOPMENT_STATUS.md`
