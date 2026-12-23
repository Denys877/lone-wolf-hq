# LONE WOLF · CLAN EMPIRE

## Начало следующей сессии

Сначала прочитать этот файл, получить актуальную ветку `feature/clan-empire-v0.1` из GitHub и сверить HEAD, последние коммиты и результаты обоих заданий Clan Empire 0.1. Если удалённая ветка недоступна, остановиться. Сохранить незакоммиченные правки. Не сливать с main.

## Этап A · повторный вход, синхронизация и экономика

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
