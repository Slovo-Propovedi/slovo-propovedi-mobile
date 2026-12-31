# Документация Слова.Проповеди

Папка `docs/` — **первоисточник знаний о проекте** для разработчиков и AI-агентов (opencode, Claude Code, Cursor). Цель — чтобы агент читал `docs/` перед реализацией и не исследовал кодовую базу повторно, экономя токены, и обновлял `docs/` при каждом изменении кода.

Приложение: React Native / Expo, «Слово.Проповеди» (`ru.slovopropovedi`), GPL-3.0-or-later. Стек, архитектура и команды — в [`AGENTS.md`](../AGENTS.md).

## Работа с документацией для агентов (ЖЁСТКИЕ правила)

Эти правила обязательны для любого агента, работающего над проектом.

1. **Перед реализацией фичи/фикса** агент ОБЯЗАН прочитать соответствующие документы:
   - экран → `screens/<экран>.md`;
   - функциональный модуль → `features/<модуль>.md`;
   - внешний протокол/контракт → `contracts/<протокол>.md`;
   - архитектурное решение → `architecture.md`.
     Если документ ещё не создан — прочитать код, затем создать/дополнить документ (см. правило 4).

2. **При изменении кода** агент ОБЯЗАН обновить затронутые документы `docs/` **в том же PR/коммите**. Изменение кода без обновления `docs/` считается неполным.

3. **Каждый срезанный угол** (TODO, hack, отложенное решение) → запись в `docs/debt.md` **в том же PR**. Формат записи:
   `- [ ] <что> — <где (пути файлов)> — <когда вернуться>`. **Закрытая запись удаляется** из `docs/debt.md` в том же PR, где закрыта (не помечается `[x]` и не копится) — файл хранит только открытый бэклог; знание переносится в профильный `docs/features|contracts`-документ, история — в git. См. [`conventions.md`](./conventions.md) → «Ведение документации docs/».

4. **Новые зависимости** — только через запись в `docs/decisions.md` (секция Approved stack) с объяснением «почему». Агент НЕ добавляет зависимости вне этого списка без обсуждения.

5. **Если в `docs/` нет нужной информации** — добавить её, исследовав код, чтобы следующий агент не делал это повторно. Неполная документация — тоже долг: добавь запись в `debt.md`.

## Структура docs/

| Файл                                                                   | Назначение                                                                  |
| ---------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| [`README.md`](./README.md)                                             | Карта документации и правила для агентов (этот файл)                        |
| [`architecture.md`](./architecture.md)                                 | Архитектура «почему»: FSD, expo-router, Reatom, платформенные реализации    |
| [`conventions.md`](./conventions.md)                                   | Процессные договорённости: git, MR, работа с агентами, DoD                  |
| [`decisions.md`](./decisions.md)                                       | Стек и решения: approved / rejected / superseded                            |
| [`debt.md`](./debt.md)                                                 | Технический долг, срезанные углы                                            |
| [`features/player.md`](./features/player.md)                           | Как работает плеер (модель, PlayerService, кэш аудио)                       |
| [`features/player-widget.md`](./features/player-widget.md)             | **План будущей фичи:** home-screen виджет плеера для Android (не реализовано) |
| [`features/listening-history.md`](./features/listening-history.md)     | История прослушивания, resume-логика, прогресс в UI                         |
| [`features/playback-choice.md`](./features/playback-choice.md)         | Выбор контекста воспроизведения («где воспроизвести»), локальные кандидаты   |
| [`features/my-playlists.md`](./features/my-playlists.md)               | Локальные («Мои») плейлисты: «Избранные», хранилище, секция на «Слушать»   |
| [`features/add-to-playlist.md`](./features/add-to-playlist.md)         | Добавление проповеди в плейлист: экшен сущности, модалка мультивыбора, поверхности |
| [`features/audio-cache.md`](./features/audio-cache.md)                 | Кэширование аудио и секций (offline)                                        |
| [`features/images.md`](./features/images.md)                           | Кэширование и рендеринг изображений (expo-image)                            |
| [`features/web.md`](./features/web.md)                                 | Web-платформа: PWA, Service Worker, офлайн-кеш аудио, десктопный layout     |
| [`features/menus.md`](./features/menus.md)                             | Выпадающие меню: ядро, модель, позиционирование, анимации, фокус            |
| [`features/navigation.md`](./features/navigation.md)                   | Навигация expo-router: табы, стеки, маршруты                                |
| [`features/preachers.md`](./features/preachers.md)                     | Проповедники: домен, админ-CRUD, поиск, uuid-навигация, агрегаты плейлиста  |
| [`features/tv-navigation.md`](./features/tv-navigation.md)             | Клавиатура/TV: модель фокуса списков, D-pad, Enter-патч, подсказка клавиш   |
| [`features/inset-sync.md`](./features/inset-sync.md)                   | Гибрид инсетов: JS-кэш по ориентации + нативный мост (`InsetSyncView`)     |
| [`features/deep-links.md`](./features/deep-links.md)                   | Android App Links: prod-only intent-filter, assetlinks.json, nginx, тестирование |
| [`features/state.md`](./features/state.md)                             | Reatom: атомы, экшены, `ctx`                                                |
| [`features/theme.md`](./features/theme.md)                             | Тема, цвета, Material You                                                   |
| [`features/offline-and-network.md`](./features/offline-and-network.md) | Сеть, офлайн, баннеры, авто-refresh токенов                                 |
| [`features/track-list.md`](./features/track-list.md)                   | Строки списков проповедей и скелетоны (entities/track-list)                 |
| [`features/error-handling.md`](./features/error-handling.md)           | Глобальный диалог ошибок, reportError, ErrorBoundary, информационный диалог |
| [`features/onboarding.md`](./features/onboarding.md)                   | Онбординг: кнопка «?», сценарии и спотлайт-тур                              |
| [`features/updates.md`](./features/updates.md)                         | Проверка обновлений и уведомления                                           |
| [`features/ci-orchestration.md`](./features/ci-orchestration.md)       | CI: Forgejo оркестрирует, GitHub-hosted исполняет                           |
| [`features/settings-backup.md`](./features/settings-backup.md)         | Резервная копия: экспорт/импорт настроек и локальных данных                 |
| [`features/book-reader.md`](./features/book-reader.md)                 | Чтение FB2-книг (в разработке)                                              |
| [`screens/listen.md`](./screens/listen.md)                             | Таб «Слушать» и его экраны                                                  |
| [`screens/playlist.md`](./screens/playlist.md)                         | Экран плейлиста                                                             |
| [`screens/playlist-preachers.md`](./screens/playlist-preachers.md)     | Страница «Проповедники плейлиста»                                           |
| [`screens/preacher-playlist.md`](./screens/preacher-playlist.md)       | Страница проповедника-плейлиста                                             |
| [`screens/playlist-edit.md`](./screens/playlist-edit.md)               | Экран редактирования локального плейлиста                                   |
| [`screens/playlist-list.md`](./screens/playlist-list.md)               | Экран списка плейлистов                                                     |
| [`screens/my-playlists.md`](./screens/my-playlists.md)                 | Экран «Мои плейлисты» (редактирование порядка)                              |
| [`screens/search.md`](./screens/search.md)                             | Страница поиска: состояния, области, недавние поиски, пагинация             |
| [`screens/read.md`](./screens/read.md)                                 | Таб «Читать» (заблокирован)                                                 |
| [`screens/more.md`](./screens/more.md)                                 | Экран «Ещё»                                                                 |
| [`screens/settings.md`](./screens/settings.md)                         | Экран «Настройки»                                                           |
| [`screens/about.md`](./screens/about.md)                               | Экран «О приложении»                                                        |
| [`screens/admin-login.md`](./screens/admin-login.md)                   | Вход в интерфейс администратора                                             |
| [`screens/admin-home.md`](./screens/admin-home.md)                     | Главная админки (дашборд, счётчики, быстрые действия)                       |
| [`screens/admin-preachers.md`](./screens/admin-preachers.md)           | Админ: каталог проповедников                                                 |
| [`screens/admin-preacher-edit.md`](./screens/admin-preacher-edit.md)   | Админ: редактор проповедника (создание/правка/удаление)                      |
| [`contracts/rest-api.md`](./contracts/rest-api.md)                     | REST API и сгенерированный клиент (Orval)                                   |
| [`contracts/storage.md`](./contracts/storage.md)                       | AsyncStorage: ключи, токены, позиция                                        |
| [`contracts/local-db.md`](./contracts/local-db.md)                     | Встроенная БД `src/shared/api/db/`                                          |
| [`contracts/native-modules.md`](./contracts/native-modules.md)         | Граница JS→натив: expo-audio, expo-asset, правила валидации                 |

> Файлы, помеченные «в разработке» или ещё не созданные, добавляются по мере работы. Таблица служит картой, а не обязательным списком существующих файлов.

## Соглашения по ведению

- Язык — **русский**; технические термины (атомы, hooks, expo-router, FSD, AsyncStorage) — английским как есть.
- Машино-проверяемые правила уже живут в ESLint + steiger (`check:fsd`) — docs объясняют «почему», а не дублируют правила.
- Ссылки на код — конкретные пути (`src/entities/player/model.ts`), ссылки между документами — относительные.
- Подробнее о процессе ведения: [`conventions.md`](./conventions.md).

## Краткий контекст продукта

Основной сценарий — прослушивание проповедей (секции → плейлист → плеер со скачиванием, кэшем и офлайн-фолбэком) — полностью рабочий, данные берутся с сервера через REST API (`sectionsApi.getSections()` в `src/pages/listen/model.ts`). Чтение книг (FB2) и авторизация — не реализованы. Раздел книг `/read` (таб заблокирован) использует встроенную локальную БД (`src/shared/api/db/`) как временный источник данных. Все тексты интерфейса на русском. Подробности и долги — в [`debt.md`](./debt.md).
