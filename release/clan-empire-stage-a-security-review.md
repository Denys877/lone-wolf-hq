# Этап A — аудит изолированного v2 и незакрытые ворота

23.12.2026. **Не допуск к рабочему серверу.** Проверялись черновики feature/clan-empire-v0.1, без запросов к удалённым БД.

| Контроль | Доказательство / предел |
| --- | --- |
| Авторизация | Snapshot v1/v2 SQL повторно проверяет hash токена, subject, срок, revoke; сервер сначала проверяет Telegram session, клиент не передаёт account_id. Тесты отдельных токенов, чужой identity и недействительного proof. |
| Доступ к данным | Новые роли owner/runtime NOLOGIN, NOINHERIT, NOSUPERUSER, NOBYPASSRLS, без login memberships. Runtime только EXECUTE snapshot v2, owner только выделенные SELECT/quest_counts; RLS, отрицательные grants, нет SELECT/UPDATE/DELETE/TRUNCATE для runtime, нет доступа к HQ. Проверка bd661c7 в disposable CI прошла; на ff82f72 повторяется для hunt_receipts, quest_claims, achievements. |
| HTTP | POST/OPTIONS, HTTPS origin allowlist, no-store, exact proof JSON, тело <=64 KiB, отказ cookie/Authorization, 401/429/404/503, нет fallback. Snapshot v2 handler опционален; `runtime.mjs` не передаёт v2 service, `postgres-driver.mjs` не содержит v2 capability, `edge-alpha.mjs` разрешает только account/session routes. Добавлена отрицательная edge regression для обоих snapshot routes и daily. |
| Клиент | Версия, sessionStamp, gameId, generation; отсутствие split fallback; mutation journal содержит UUID/args, не proof; Web Locks блокирует конкурентный dispatch вкладок. Без Web Locks остаётся риск конкурентных вкладок со stale journal; сервер проверяет идемпотентность и экономику. |
| Экономика | Ранее подтверждены реальные PostgreSQL конкурентные покупки/охота/крафт/экипировка/daily, один слот и одна выплата, replay, rollback, отсутствие влияния на второй аккаунт. Расширенный v2 read не меняет ни баланс, ни энергию, ни квитанции. |
| Нагрузка | Изолированный 65-секундный smoke и отдельный 429 burst пройдены. Профиль 10+ минут запущен на bd661c7 и ff82f72; результат должен быть прочитан из финального лога. Не production capacity. Hosted edge использует общий rateKey (30 запросов/мин на общий ключ); не повышать лимиты без security review. |
| Устройства | Chrome runner подтверждён; новый v2 browser scenario проверяет 429/replay и no fallback. Физические iPhone/Android WebView не были доступны. |
| Сетевые права | Известный [network ACL blocker](clan-empire-network-blocker.md): отсутствует поддерживаемое owner-level решение; PUBLIC права extension наследуются RPG ролями в тестовом managed DB. Производственная/удалённая gate не проверялась заново по запрету владельца. |
| HQ/MLBB | В production изменений нет; CI проверяет синтетический HQ sentinel и роли, но не полноценные живые уведомления, владения, PTS и WOLF STREAK. Требуется отдельная регрессия в допущенной тестовой среде. |

**Итог:** локальные контрольные проверки не заменяют реальный сетевой аудит. Критерий закрытия A: все CI success на финальном коде, 10+ минут без нарушений, реальные устройства и документированный сетевой ACL/HQ gate. В отсутствие этих доказательств статус OPEN. Не запускать миграции, регистрацию, публикацию или платные возможности.

**Подтверждённые обновления:** [ff82f72](https://github.com/Denys877/lone-wolf-hq/actions/runs/51396098645) 480/480 Node, расширенный v2 SQL/role/service/HTTP step success, включая квесты и достижения. [562032c Chrome](https://github.com/Denys877/lone-wolf-hq/actions/runs/51396652705) success: v2 429 before/after commit, same UUID, no split fallback. Длительные тесты остаются in progress. Ворота физических устройств и hosted ACL остаются OPEN.
