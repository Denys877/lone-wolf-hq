# Clan Empire — технические ворота этапа A

Статус: **OPEN**, 23.12.2026. Чек-лист для разработчиков, не разрешение на публикацию.
Все испытания только на локальном стенде или disposable PostgreSQL GitHub Actions.
Ни main, ни MLBB HQ, ни удалённые Supabase не изменять.

## 1. Реализованный приватный атомарный снимок v1 (локальный opt-in)

При legacy refresh четыре отдельных чтения, включая контроль кошелька, могут не заметить
изменения экипировки/XP либо две противоположные операции с тем же балансом.
Контроль кошелька — временная эвристика, а не гарантия атомарности.

Реализован один приватный read-only запрос `snapshot/read` со снимком персонажа, кошелька,
инвентаря/экипировки и вычисленных характеристик; расширение на ресурсы,
зелья, задания и достижения — только после проверки размера и наличия
согласованного серверного read path. Никаких записей, выдачи наград или
продления сеанса внутри снимка.

- Проверять токен, origin, лимит запросов, аккаунт и отзыв сеанса так же,
  как действующие приватные операции. Account ID берётся только из
  подтверждённой серверной идентичности. Клиент не может выбрать чужой аккаунт.
- Одна короткая транзакция PostgreSQL REPEATABLE READ READ ONLY (либо
  одна SQL команда с единым MVCC снимком). Зафиксировать единый серверный
  момент времени для регенерации и календаря UTC; получать правила и
  вычисленные значения на той же версии данных. Существующие блокирующие
  SELECT FOR UPDATE и read paths с записями нельзя просто переиспользовать:
  нужны отдельно проверенные чистые чтения, без блокировки строк для изменения.
- Минимальные права отдельной runtime роли, RLS и ограничения доступа.
  Никаких новых публичных grants, service-role credentials в клиенте,
  SECURITY DEFINER без аудита либо изменения production. Привилегированная
  тестовая роль в proof-of-concept не является разрешённой runtime ролью.
- Ответ bounded, версионированный, no-store; валидировать типы, размер
  массивов, аккаунт, лимиты слотов, отсутствие лишних полей. Ошибка любой
  части отклоняет весь снимок. Клиент устанавливает только актуальный для
  его sessionStamp снимок, не смешивает его с предыдущими чтениями.
- Не использовать время ответа или баланс как универсальную версию данных.
  Параллельные refresh не должны перезаписывать результат нового refresh.
  Независимые устройства читают при возвращении online/visible и вручную,
  с ограниченной частотой; WebSocket/пуш не требуется для первого этапа.
- После мутации сохранять текущую идемпотентную квитанцию; обновлять только
  чтение. Никогда не создавать новый UUID и не повторять начисление из-за
  сбоя чтения. Отзыв авторизации скрывает данные и требует входа.

Реализация согласована владельцем для разработки и тестов, не для публикации.
`atomic-snapshot.integration.mjs` тестирует действующий приватный обработчик, одну STABLE SQL-команду, ограниченную роль, привязку/отзыв сеанса, незавершённую покупку, экипировку при прежнем балансе и регенерацию без записи. Клиент/драйвер opt-in только на локальном стенде; флаг по умолчанию false, hosted opt-in запрещён. Ресурсы, зелья, квесты, достижения и состояние daily не входят в v1. До закрытия A для них требуется согласованный способ чтения и тесты сходимости, не просто смешение legacy reads с v1.

Возможный v2: отдельная версия контракта со строго ограниченными массивами известных material/recipe/quest/achievement ID; серверный UTC day и derived eligibility из одного MVCC снимка; read-only projection без получения наград, обязательная проверка bounds и RLS каждой новой таблицы, отсутствие fallback при ошибке. Проверить конкуренцию crafting/hunt/claims, UTC rollover, отзыв и несовместимость версий. Не расширять grants и не включать hosted API без аудита.

## 2. Обязательные ворота A (все должны быть подтверждены)

| Ворота | Измеримый критерий |
| --- | --- |
| Сборка | На финальной ревизии rules/accounts и clan-storage success, 0 падений; отчёт о версиях среды, тестах и пропусках. |
| Персонаж | Обе формы, уровни 1–100, пороги 1/10/25/50/100, опыт/здоровье/энергия и ограничения; отказ в недопустимых действиях; сервер авторитетен. |
| Экономика | Охота/PvE, экипировка, лавка, кузница, алхимия, крафт, боссы, задания, достижения, ежедневная награда: успех, нехватка ресурса, границы, откат; отсутствие отрицательных ресурсов и лишних предметов. |
| Конкурентность | Два независимых токена одного аккаунта и второй аккаунт: покупки/крафт/охота за один ресурс/слот, смена экипировки, повтор UUID и разные UUID, повторы награды и UTC rollover. Финальные DB-инварианты и отсутствие влияния на другой аккаунт. |
| Связь | Потеря ответа до/после commit, повтор с тем же UUID, истечение/отзыв/смена сеанса, работа после reconnect, подтверждённая мутация с неудачным чтением. Нет автоматических повторов мутаций, нет утечки чужих данных. |
| Снимок | Искусственное изменение между частями чтения (в том числе без движения баланса) не даёт смешать версии; следующий refresh сходится на обоих устройствах. Тест актуальной реализации, не только prototype. |
| Нагрузка | Изолированный burst и длительный тест по утверждённому профилю; контролировать HTTP 429 и восстановление, p50/p95 задержек, DB ошибки/lock waits, счётчик начислений. Ноль нарушений инвариантов. 32 повтора — smoke, не оценка числа реальных игроков. |
| Безопасность | RLS/API-роли/отрицательные тесты, токен, origin, replay, лимиты, размер тела, отсутствие credentials в журналах. Аудит сетевого ACL; доступ по умолчанию закрыт. |
| UI | RU/UK/EN, ширины 320/375/390/430/768/1280, управление, доступность, отсутствующие изображения — пустые placeholders. Telegram Android/iOS и desktop: реальные проверки или документированный открытый блокер; эмуляция не заменяет WebView. |
| Сохранность HQ | Отдельная схема и ветка, регрессии HQ/MLBB, роли, PTS, клыки, WOLF STREAK, уведомления и владения; прод не тронут. |

Критические ошибки безопасности/экономики/данных — 0. Не отмечать этап A
завершённым при непроверенных обязательных воротах. Нагрузочный профиль
(целевое число игроков, длительность и допустимые p95/ошибки) необходимо
зафиксировать прежде окончательной проверки; никаких платных ресурсов.
Закрытая альфа дополнительно требует отдельного
[чек-листа допуска](clan-empire-alpha-acceptance.md) и решения владельца.

## 3. Подтверждённые результаты и открытые ворота на 23.12.2026

| Проверка | Доказательство / ограничение |
| --- | --- |
| Сборка | [cbf7cc8 CI](https://github.com/Denys877/lone-wolf-hq/actions/runs/51327217828) — 472/472, rules/accounts и clan-storage success. Повторить на финальной ревизии. |
| HTTP 429 | 40 запросов, общий ключ двух сеансов: 30 accepted, 10 HTTP 429, одна training receipt; это сценарий изолированного CI, не hosted. |
| Снимок v1 | Реальный SQL/HTTP, purchase/equipment MVCC, регенерация energy и HP, ограниченная роль, отзыв и изоляция. Флаг выключен. |
| Смешанные действия | Добавлен mixed-snapshot.integration.mjs: 5 подписанных независимых журналов и второй аккаунт, 5 конкурентных мутаций, один свободный слот, потерянный ответ daily и повтор UUID. [CI 897312b](https://github.com/Denys877/lone-wolf-hq/actions/runs/51328090688) success: 5 мутаций / 55 мс; 46 HTTP, p50 6 мс, p95 55 мс, один слот/одна награда, нет повторных эффектов. |
| Ограниченная нагрузка | 4 аккаунта / 8 сеансов / 224 HTTP / 56 квитанций, 65 539 мс, p50 12 мс, p95 21 мс, 0 неожиданных ошибок или смешанных снимков (cbf7cc8). Не оценка production capacity. |
| Устройства и UI | [Browser CI 0aaa546](https://github.com/Denys877/lone-wolf-hq/actions/runs/51329628285) success: Chrome 159 на runner, 6 ширин, 3 языка, 10 образов, private view, online, 429 legacy и atomic, 6 вариантов восстановления вкладки; конкурентная блокировка проверена с Web Locks. Локальный Chromium отсутствует, загрузка 403; реальные Android/iOS/WebView открыты. Эмуляция не заменяет устройства. |
| Допуск | Открыто: расширенные операции и согласованные чтения v2, полный аудит ACL/RLS/runtime, профилирование долгой нагрузки, регрессии HQ и финальный smoke. |

Предлагаемый следующий изолированный профиль (не утверждённые production SLO): 10+ минут в рамках CI quota, 4–8 аккаунтов, минимум два сеанса на аккаунт; фиксированный seed, смешанные мутации и чтения, отдельный burst на 429, p95 HTTP не выше 250 мс в данной среде, 0 неожиданных 5xx и нарушений DB-инвариантов. Зафиксировать actual p95, lock waits, SQL timeouts и число повторов; ожидаемые 409/429 учитывать отдельно. Для closed alpha профиль выбирать по ожидаемой аудитории и реальной инфраструктуре.

**Кросс-вкладочная конкурентность:** в браузерном CI 4c1c7ba воспроизведены две покупки при несогласованных renderer journals. 0aaa546 добавляет отдельный nonqueued Web Lock на мутацию до квитанции/refresh: повтор в том же браузере во время операции блокируется. 473/473 rules, accounts и browser CI success, clan-storage success. Финальный [accounts CI 0aaa546](https://github.com/Denys877/lone-wolf-hq/actions/runs/51329628315): 224 HTTP/56 квитанций, 65 907 мс, p50 15 мс, p95 80 мс; mixed 5 мутаций за 80 мс, 47 HTTP, p50 7 мс, p95 191 мс, отсутствие неожиданных ошибок/повторных эффектов. Независимые устройства по-прежнему могут выполнять легитимные операции с разными UUID, серверные транзакции защищают экономику. Без Web Locks нельзя утверждать взаимную исключительность вкладок; восстановление с того же UUID проверено.


## 4. Расширенный снимок и длительный профиль — состояние

- [d9088ca](https://github.com/Denys877/lone-wolf-hq/actions/runs/51331664773) — SQL v2 (материалы/зелья/daily) успешно прошёл MVCC, изоляцию, отзыв и отрицательные права. Не подключён к hosted API, v1 не изменён.
- Непубличный адаптер v2 проверяет допустимые ключи, целые количества и согласованность UTC дня/ступени/награды; любое нарушение отклоняет весь снимок. Задания, достижения и транспорт клиента пока не включены.
- Опциональный длительный профиль запускается только по явно маркированному коммиту `[extended-soak]` feature-ветки. Не менее 608 секунд пауз, 4 аккаунта, 8 токенов, 480 HTTP, 84 уникальные квитанции; повтор покупки/тренировки/daily, v2 read, инварианты XP, инвентаря, золота, материалов и наград; p95 <=250 мс, ноль неожиданных ошибок. Дневная мутация owner-only в disposable DB. Отдельный предыдущий burst проверяет 429. Lock-wait метрики и production capacity не доказаны.
- Физические устройства: только отдельная допущенная тестовая среда, два независимых устройства iPhone и Android, одинаковый тестовый аккаунт, затем второй аккаунт. Проверить Telegram WebView, close/resume, потерю сети и ответа, повтор UUID, refresh, equipment, daily, локальное хранилище, три языка, отсутствие утечки; записать модели, версии ОС/Telegram, ревизию, результат и обезличенные логи. Не использовать production HQ или реальный баланс. Без этих доказательств ворота UI остаются OPEN.
- Аудит доступа: повторить отрицательные права всех v2 таблиц, role flags, токен, RLS, отсутствие прямого SELECT/мутаций и чужих данных. Не утверждать окончательный hosted security audit до проверки сетевого ACL/role grants и регрессии HQ.

### Финальный контракт v2 (CI пройден)

Четыре квеста и максимум восемь сохранённых achievement ID читаются из того же MVCC вместе с персонажем, инвентарём, wallet, материалами, зельями, UTC daily. Проверяются точные каталоги ID, UTC окна и суммы наград, статус claim не может быть complete=false, неверная версия/аккаунт отклоняется без split read. Клиентский transport и handler opt-in, отключены в hosted runtime. 37 локальных тестов пройдены; интеграционный аудит bd661c7, финальная ревизия ff82f72 и повтор 562032c прошли CI; два длительных профиля прошли. Для итоговой безопасности необходимы доказательства hosted ACL и сохранности HQ, а не только ограниченные роли в CI.

### Устройства — протокол ручной проверки (OPEN)

Только локальный preview либо отдельно разрешённая изолированная private alpha, не рабочий HQ. Для iPhone и Android зафиксировать commit, модель, ОС, версию Telegram, язык. На обоих: запуск из Mini App, регистрация тестового персонажа, повторный вход, тренировка/охота, покупка и экипировка, закрытие/открытие, авиарежим и reconnect; одинаковый аккаунт с двух независимых сеансов должен прийти к одному снимку после refresh. Проверить проигрыш и восстановление, повтор UUID после потери ответа, ежедневную награду, недоступные действия, 429/401 и выход. В другом аккаунте проверить отсутствие чужой информации. Приложить обезличенные результаты PASS/FAIL, не передавать session proofs, bot token или реальные данные. Реальные Android/iOS недоступны агенту; тестовый endpoint не включать при открытом network gate.

**Новые подтверждения:** [ff82f72 CI](https://github.com/Denys877/lone-wolf-hq/actions/runs/51396098645) rules 480/480, расширенный snapshot SQL/role/service/HTTP step success; длинный профиль завершился success (итог ниже). [562032c browser CI](https://github.com/Denys877/lone-wolf-hq/actions/runs/51396652705) Chrome 159, PASS atomic=2, 429/replay и no split fallback, RU/UK/EN, recovery. Это не результаты реальных Telegram WebView. [Аудит](clan-empire-stage-a-security-review.md) фиксирует оставшиеся обязательные блокеры.

## 5. Итог завершённых CI (23.12.2026)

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


## 24.12.2026 — Data API closed-alpha path

Account/session gate [51548311848](https://github.com/Denys877/lone-wolf-hq/actions/runs/51548311848) passed rules (486/486), accounts and device-alpha-rehearsal. Disposable local PostgREST logs confirm JWT validation, actor and tester allowlists, concurrent registration, isolation, replay and session revocation. These do not replace hosted ACL/HQ gates or actual devices. New training opt-in draft: local adapter tests passed, exact transactional SQL/HTTP gate queued. Stage A **OPEN**: hosted security, closed HTTPS, physical WebViews and latest CI still open. No remote changes.

## 24.12.2026 — training and hunt parity

Training CI [51550479204](https://github.com/Denys877/lone-wolf-hq/actions/runs/51550479204) and clan-sql 51550479274 passed. Actual local gateway and SQL logs confirm 8 concurrent replays across two sessions, isolated account, title/achievement, energy, rollback, revocation and wrong actor denial. 487/487 rules tests. Private immutable hunt plan has 407 JS reference inputs; SQL parity queued, no write RPC. Full atomic hunt, hosted ACL/HQ, closed HTTPS, physical WebViews remain open. Stage A **OPEN**.

## Итог изолированной проверки 8cf34aa

CI 51560112004 rules 491/491, accounts, device-alpha-rehearsal success. Clan-sql 51560112049 success. Охота 181 исход и 226 ожидаемых отказов совпали. Smoke 224 HTTP, 56 квитанций, 65477 мс, p50/p95 11/19 мс, без неожиданных ошибок. Mixed под отдельными ролями 5 синтетических клиентов и другой аккаунт, 47 HTTP, 5 действий за 58 мс, p50/p95 4/30 мс, без двойной выдачи. Training RPC 8 повторов двух сеансов PASS. Длительный профиль в этой сборке не запускался.

Stage A OPEN. Тестовый драйвер использует административное подключение CI для SET LOCAL ROLE. Нужен отдельный runtime без административного доступа, аудит прав всех строк и границ доступа, проверка HTTPS и Telegram на реальных телефонах. Нет публикации, hosted Data API мутаций охоты и постоянной базы. Перед размещением согласовать отдельный хост и план БД, резервной копии и отката. Не переносить CI grants на общий Supabase.

## 24.12.2026 · CI runtime с отдельным логином и account scope

- Актуальный HEAD `e4cbf2b976f4118d36f47539ad0a9a90a60b99db`: предыдущая подтверждённая сборка 8cf34aa (51560112004/51560112049) success, документационный коммит e4cbf2b clan-sql [51560915498](https://github.com/Denys877/lone-wolf-hq/actions/runs/51560915498) success.
- Новый closed-alpha-driver: только disposable empire_ci и отдельный ci_alpha_login NOINHERIT / NOSUPERUSER / NOBYPASSRLS, точные SQL allowlists на операцию, проверка current_user/session_user, блокировка сеанса и выбор account_id в одной транзакции. Отдельные mutation роли, запрещены несогласованные identity/account параметры. Restrictive RLS для hunt/inventory/craft/daily/training, разрешение на строки только установленного в транзакции account_id. Доверенный сервер управляет GUC; это не защита при компрометации самого серверного DB login.
- Mixed rehearsal теперь использует отдельное случайное подключение runtime, owner только создаёт синтетические данные и проверяет итоги. Отдельные проверки отсутствия scope, доступа к другому аккаунту, запрета SET ROLE postgres и прямого чтения базовым логином; V2 вместо v1, повтор тренировки с двух сеансов и одна квитанция. CI ещё ожидается. Локально 51/51 доступных Node tests и syntax, включая 3 новых теста driver. Пароль синтетический, только в процессе CI; отключение логина в finally.
- Stage A OPEN. Hosted DB/ACL, HQ, main, платежи не изменены. Внешний HTTPS-хост и реальный бот не настроены; до любого постоянного remote test DB требуется согласование. 

## 24.12.2026 · CI runtime подтверждён, отдельный вход Telegram подготовлен

- Проверены completed jobs ревизии `26c4442ecfe68ab6a3bb13d0ee0f254f09f8e0e0`: [CI 51570581126](https://github.com/Denys877/lone-wolf-hq/actions/runs/51570581126) rules 494/494, accounts и device-alpha-rehearsal success; [clan-sql 51570581038](https://github.com/Denys877/lone-wolf-hq/actions/runs/51570581038) success.
- Mixed V2: 5 подписанных клиентов + отдельный аккаунт, 55 HTTP, 5 конкурентных мутаций за 74 мс, p50 7 / p95 50 мс, ровно один слот/одна daily claim, две тренировки с одним UUID — одна квитанция. PostgreSQL отдельный non-owner login и RLS scope подтверждены; отрицательная INSERT material_stock отклонена по RLS. Без mixed snapshots/duplicate effects.
- Smoke 4 аккаунта/8 сеансов: 224 HTTP/56 квитанций, 65 619 мс, p50/p95 12/51 мс, 0 неожиданных HTTP errors или mixed snapshots. Burst 8 аккаунтов/16 сеансов: 128 HTTP/64 квитанции, 255 мс, p50/p95 180/242 мс, 0 unexpected; 30 accepted/10 ожидаемых 429 на общем ключе. 181 исход/226 отказов hunt parity и SQL/PostgREST account/role/rollback/replay PASS. Длительный профиль 10+ минут в этой ревизии не запускался (исторические extended отдельно).
- Добавлены отдельные `closed-alpha.html` и `closed-alpha-bootstrap.mjs`, только HTTPS /clan-empire-test/ и server-owned same-origin config, Telegram initData в памяти, никакого fallback, Supabase endpoint или внешних запросов с proof. Старый alpha-entry gate сохранён. V2, training и daily включены только в новом entry; базовые 9 common рецептов показывают реальные остатки и проверены против серверного RECIPES, UI не списывает ресурсы. 56/56 доступных локальных Node tests, 5/5 targeted; полный CI новой ревизии ожидается.
- **Stage A OPEN**: новый entry не опубликован и не является играбельным Telegram deployment. Нужен изолированный постоянный runtime (CI driver намеренно только disposable empire_ci), узкий HTTP static/API bridge, backup/restore, отдельный хост и выбранная сеть, реальные iPhone/Android WebView, полный ACL/HQ gate. Любые изменения удалённой тестовой БД требуют согласования; ни один внешний сервис не активирован. Main, production, HQ/MLBB, базы/ACL, платежи не изменены.


## 24.12.2026 · Render: отдельный исполняемый шлюз в закрытом режиме

- Владелец создал отдельную бесплатную PostgreSQL `empire_alpha_test` на Render, Frankfurt; по скриншоту настройки подтверждены пользователем частично, закрытие внешних IP пока не проверено итоговым скриншотом. Нет доступа к её секретам; никаких удалённых SQL/изменений не выполнялось. Не применять CI SQL без отдельного согласия.
- Completed CI `3d0042a`: [51571801669](https://github.com/Denys877/lone-wolf-hq/actions/runs/51571801669) rules 498/498, accounts и device-alpha-rehearsal success; browser 51571801662 и clan-sql 51571801680 success. Smoke 224 HTTP/56 receipts, 65773 ms, p50/p95 19/32 ms; mixed 55 HTTP, 5 simultaneous mutations in 101 ms, p50/p95 11/59 ms, no duplicate/mixed effects. Burst 128 HTTP/64 receipts, 342 ms, p50/p95 243/323 ms, 0 unexpected HTTP errors (burst p95 выше ориентировочного 250ms; не production capacity). Real WebView не проверялся.
- Новый `server/clan-empire/render-alpha.mjs`: самостоятельный HTTP entry, не запускает HQ, слушает PORT на 0.0.0.0. CLI **всегда disabled** без DATABASE_URL/токена/SQL/автоинициализации; `/healthz` и `/` сообщают gameEnabled:false, игра и API недоступны. Подготовленный injectable gateway ограничивает ресурсы точным manifest, запросы API — точным allowlist, origin, 64KB, CSP/no-store и проверяемым rateKey; не доверяет клиентским forwarded headers. 3/3 локальных теста реального HTTP, новый CI ожидается.
- Render setup: Node, branch `feature/clan-empire-v0.1`, Frankfurt, Free only, root пустой, Build `node --test server/clan-empire/render-alpha.test.mjs`, Start `node server/clan-empire/render-alpha.mjs`. Health check /healthz, auto-deploy off, никакие секреты пока не вводить. Сервис, если создан владельцем, публично маршрутизируем, но не публикует игру/данные. Сначала подтвердить фактический deploy и disabled state. 
- Stage A OPEN: ещё требуется отдельно проверенный постоянный PostgreSQL runtime, инициализация пустой согласованной схемы и backup/restore, безопасный Render proxy/rate-key gate, Telegram allowlist/bot token, живые iPhone/Android WebView, сеть/HQ gate и новый CI. Рабочий HQ, main, Supabase, hosted ACL и платежи не изменены.


## Render managed PostgreSQL — 24.12.2026

**OPEN.** HTTPS dark gateway подтверждён через /healthz (gameEnabled:false). Owner approved initialization only in new Render `empire_alpha_test`; no SQL executed on that remote DB. Provisioner/manifest and role-bound persistent driver are staged pending a disposable PG17 managed-owner rehearsal; 10/10 local targeted tests. Runtime activation, credentials, actual DB external ACL=0 verification, backup/restore, post-provision privileges, proxy/rate-key gate, bot allowlist, all CI and physical iOS/Android WebViews remain explicit gates. Do not initialize on startup or use owner credentials for serving requests. No production modification or public access.

Managed-owner rehearsal 43408d1 [51608846775](https://github.com/Denys877/lone-wolf-hq/actions/runs/51608846775) completed success on PG17.12, 40 migrations/45 templates, nonempty/repeat/owner access denied, two signed HTTP sessions and separate account, one training receipt. Explicit one-time installer guarded to the exact approved Render service and private database, normal start remains dark. 12/12 targeted local; final CI and actual owner-confirmed private networking/version, deployment audit and all prior gates remain **OPEN**.

Owner screenshots 24.12.2026: PostgreSQL 17.12 Available Frankfurt; effective 0 external inbound IP ranges, not independently probed. Executable rev 9c9e7ff completed 51609374144 (rules 507/507, accounts, render-alpha-rehearsal, device-alpha-rehearsal) and 51609374076 clan-sql all success. Managed PG17 rehearsal log confirmed; hosted install and activation, network/HQ audit, backup/restore and real WebViews remain OPEN.


### 24.12.2026 — Render hosted installation and runtime candidate

Owner-provided logs for f546380 at 17:07 confirm one authorized isolated install: 40 migrations, 45 templates, 0 accounts, game disabled. Owner reported removal of install-only variables and restored dark command. Dashboard earlier reported PostgreSQL 17.12 Frankfurt and 0 external allowed ranges; independent hosted network/ACL and HQ gate remain OPEN. New runtime candidate performs read-only startup audit, requires explicit test-bot identity and numeric allowlist, separate credentials, TLS and non-owner role. Authenticated actor rate key replaces trusted-proxy assumption; bounded cold lookups and hash cache do not replace underlying authorization. Local 70/70 available tests passed; new real PG17 rehearsal/CI pending. No reported actual runtime activation, real mobile test or final security audit; **Stage A OPEN**. No production/HQ/main/Supabase/ACL/payment changes.


### 24.12.2026 — runtime candidate CI complete

Executable d462154: [51622923398](https://github.com/Denys877/lone-wolf-hq/actions/runs/51622923398) all four jobs success, rules 512/512; [51622923323](https://github.com/Denys877/lone-wolf-hq/actions/runs/51622923323) clan-sql success. Isolated PG17 runtime audit rejects HQ fixture and non-TLS; two sessions, separate actor, one training receipt. Smoke 224 HTTP/56 receipts, 65,933 ms, p50/p95 13/110 ms; burst 128 HTTP/64 receipts, 277 ms, p50/p95 162/263 ms (over 250 ms candidate benchmark), 0 unexpected errors; shared-key 30 accepted/10 expected 429; mixed 5 mutations 87 ms, 55 HTTP, p50/p95 9/76 ms, no duplicate/mixed effects. Historical 10+ min records separate; hosted load and lock waits not established. Owner action required to configure test-only bot and allowlist, start explicitly guarded runtime, audit actual TLS/ACL/HQ and physical devices; no production/paid changes. **OPEN**.


### 24.12.2026 — hosted runtime live, owner-provided evidence

Render source cb1b6cc owner screenshot shows guarded runtime start at 17:28:28, RENDER_ALPHA_RUNTIME_OK at 17:28:29 and service live at 17:28:34. The message is emitted after TLS/catalog audit and dedicated bot verification, allowlist enabled. Independent external health/negative API/ACL checks not yet performed; button configuration and physical WebView gameplay not yet confirmed. Initial single-owner test only; do not record credentials or numeric Telegram ID. Actual phone results, network/HQ gate and hosted recovery remain OPEN. No agent remote SQL, production, HQ, main, Supabase, hosted ACL or payments changed.


## 24.12.2026 · First physical iPhone closed-alpha smoke (owner reported)

- Screenshots at 17:32 and 17:36 local show the dedicated Telegram Mini App on the owner's actual iPhone: registered level-1 character, health/energy initially 100/100, Russian interface, hunt/training/daily controls, level-locked hunts and crafting requirements. Missing wolf image is the intentional placeholder; the provisional layout still needs mobile visual polish (header partly covered by Telegram chrome in the first screenshot). No tester identifier or secret recorded here.
- Owner responded “Сделал все ок” after being asked to hunt, train, claim the daily reward twice, close/reopen and check progress. Record **initial iOS smoke PASS (owner self-report)**, not an independently measured economy/security test: no before/after XP, balances, duplicate receipt, network trace, exact iPhone/iOS/Telegram version, or runtime revision after the initial cb1b6cc screenshot supplied. Do not equate this with the entire physical-device gate.
- Previous docs-only HEAD 59db94b: [51625150368](https://github.com/Denys877/lone-wolf-hq/actions/runs/51625150368) clan-sql completed success; no executable changes in this evidence update.
- Next: capture numeric state before/after reopen, explicit repeat-claim result, equipment/shop/crafting where affordable; record iOS/Telegram versions, then real Android same test account sync and independent account isolation (only after approval/allowlist). Hosted health/negative API, independent ACL/HQ verification, backup/restore, final CI and security audit remain open. No broader invites or paid resources. **Stage A OPEN**. No agent changes to remote DB, main, production, HQ/MLBB, Supabase, hosted ACL or payments.

