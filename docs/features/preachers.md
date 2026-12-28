# Проповедники (preachers)

**Слой:** `entities/preacher` (домен) + `pages/admin-preachers` (админ-CRUD), `pages/preacher-playlist` / `pages/playlist` (страницы), `features/sermon-search` (поиск), `pages/admin-sermon-form` (мультивыбор в форме проповеди)
**Статус:** готов

Проповедник — серверная сущность с UUID, ФИО и аватаркой-обложкой. Связь с проповедями — многие-ко-многим через таблицу `sermon_preacher` (поле `SermonEntity.preachers`); строковое поле проповеди `artist` остаётся как есть и не переписывается при изменении/удалении проповедника.

## Домен (`entities/preacher`)

- **`PreacherItem`** (`src/entities/preacher/model.ts`, zod-схема `preacherItemSchema`) — `{ id: string; name: string; avatar: string | null }`. `id` — UUID v7 с сервера, `name` — ФИО (до 200 символов), `avatar` — публичный URL аватарки (проекция `cover.fileUrl`), `null` — аватарка не назначена (заглушку выбирает UI: `APP_ICON_URI` + `BRAND_PLACEHOLDER_BLURHASH`).
- **`mapPreacherEntityToPreacherItem`** — маппер `PreacherEntity → PreacherItem`; `avatar` проходит как есть (`null` остаётся `null`).
- **`usePreachers(search?)`** — каталог проповедников (`GET /preachers?search=`). Эндпоинт не поддерживает серверную пагинацию: принимает только `search` и отдаёт весь набор совпадений (`AllPreachersResponse { count, preachers }`), поэтому окно страниц раскрывается **на клиенте**: первая «страница» — первые `PREACHERS_PAGE_SIZE = 20` строк, `loadMore` докидывает следующий срез без запроса (`isLoadingMore` всегда `false`), `hasMore = visibleCount < allPreachers.length`. Поиск дебаунсится 300 мс (`useDebounce`), пустой/пробельный запрос уходит без `search`; устаревший ответ прошлого запроса отбрасывается счётчиком поколений. Ошибка — `reportError('Не удалось загрузить проповедников')`; при первичной/поисковой загрузке (не refresh) также `isError = true`; `refresh` перезапрашивает каталог, не сбрасывая текущий список (`isRefreshing`).
- Потребители хука: каталог админки (`AdminPreachersScreen`), мультивыбор в форме проповеди (`PreacherPicker`), поиск в форме проповеди.

## Источники данных (эндпоинты)

| Назначение | Эндпоинт (generated-обёртка) | Где используется |
| --- | --- | --- |
| Каталог, поиск, фолбэк по имени | `GET /preachers` (`{ search? }`) → `AllPreachersResponse` (`preacherControllerFindAll`) | `usePreachers` (`entities/preacher`), группа «Проповедники» поиска (`fetchPreacherSearchPage`), точный фолбэк по `artist` на странице проповедника (`usePreacherPlaylistSource`) |
| Один проповедник | `GET /preachers/{id}` → `PreacherEntity` (`preacherControllerFindOne`) | загрузка сущности в редакторе (`useAdminPreacherEntity`), резолв UUID на странице проповедника (`usePreacherPlaylistSource`) |
| Создание / правка / удаление | `POST /preachers`, `PATCH /preachers/{id}`, `DELETE /preachers/{id}` (`preacherControllerCreate/Update/Remove`) | админка (`PreacherForm`, `PreacherDeleteAction`) |
| Проповеди проповедника | `GET /preachers/{id}/sermons` (`preacherControllerFindSermons`, `{ take, cursor? }`) → `AllSermonsResponse` | страница проповедника по UUID (`usePreacherSermonsById` / `fetchPreacherSermonsByIdPage`: `take: 20`, keyset-курсор `nextCursor`, `mapAllSermonsResponse`); `artist`-фолбэк по-прежнему ходит в `GET /sermons?search=` с клиентской фильтрацией (см. [preacher.md](../screens/preacher.md)) |

Контракт эндпоинтов, поля DTO и связи — в [contracts/rest-api.md](../contracts/rest-api.md) → «Проповедники: сущность, агрегаты и связи проповеди».

## Каталог и редактор в админке

Экраны: [screens/admin-preachers.md](../screens/admin-preachers.md), [screens/admin-preacher-edit.md](../screens/admin-preacher-edit.md). Маршруты — `/admin/preachers` и `/admin/preachers/[id]/edit` (стековые экраны зоны `/admin`, вход — строка «Проповедники» блока «Дополнительно» на главной админки, доступна всем ролям админки).

- **Каталог:** `AdminPreachersScreen` на `usePreachers(search)` — серверный поиск по ФИО (дебаунс 300 мс, лимит запроса 200 символов), клиентское окно по 20 строк, строки `PreacherRow` (`TouchableItem` с `listFocus`-подсветкой; аватарка или брендовая заглушка + ФИО), скелетоны (`PreacherRow.Skeleton`), пустые состояния «Проповедников пока нет» / «Ничего не найдено» / «Не удалось загрузить проповедников» (ошибка), pull-to-refresh. При возврате фокуса на экран каталог тихо обновляется (`useSilentRefetchOnFocus` → `refresh`). Иконка «+» в шапке (`useAdminListHeaderActions`) открывает редактор с id-сентинелом `new`.
- **Редактор:** `id === 'new'` — создание, иначе загрузка сущности (`useAdminPreacherEntity`: `GET /preachers/{id}`, ошибка → «не найдено» + `reportError`). Поля: обязательное ФИО (`FormField`, лимит `INPUT_LIMITS.preacher.name` = 200) и обложка-аватарка через `CoverPicker`. «Сохранить» живёт в шапке (`useAdminFormHeader`) и отключена, пока форма не изменена (`omitEqualFields`), Enter отправляет форму (`FormScrollView`).
- **Тело запроса:** create — `{ name: trimmed, coverId: coverId ?? null }`; update — `{ name: trimmed }` плюс `coverId` только если обложку трогали (`undefined` — сервер сохраняет текущую обложку, `null` — снять). Правило повторяет общую семантику админ-форм ([conventions.md](../conventions.md) → «Семантика записи в API»).
- **Удаление** — только в режиме правки (`PreacherDeleteAction`): подтверждение «Удалить проповедника?» с предупреждением, что проповеди не удаляются, а связи с ними расвязываются; `DELETE /preachers/{id}` → тост «Проповедник удалён» и `router.back()`. Ошибка удаления — `reportError('Не удалось удалить проповедника')`. Сервер удаляет связи `sermon_preacher`; поле `artist` проповедей не меняется.

## Интеграция с поиском

- **Подсказки — из distinct-values.** `GET /sermons/distinct-values` возвращает `preachers: PreacherHint[]` (`{ id, name, avatar }`) рядом с `artists`/`books`; `distinctValuesAtom` (`features/sermon-search/model-distinctValues.ts`) хранит `preachers` как `PreacherItem[]`. Zod-схема кэша `cachedDistinctValues` (`features/sermon-search/lib/distinctValuesCache.ts`) теперь требует массив `preachers`, поэтому legacy-кэш `{ artists, books }` не проходит валидацию и читается как отсутствующий (кэш инвалидируется и перезапрашивается).
- **Подбор подсказок** — `getSuggestions(preachers, books, query, 8)` (`features/sermon-search/lib/suggestions.ts`): совпадения по началу строки, затем по вхождению; при равенстве проповедники идут раньше книг, внутри категории — по алфавиту. Подсказка-проповедник несёт `{ id, avatar, value: name, category: 'preacher' }` и рисуется с аватаркой (или брендовой заглушкой) и подписью «проповедник»; подсказка-книга — с иконкой лупы и подписью «книга». Тап по подсказке-проповеднику не заполняет запрос, а сразу открывает страницу проповедника по UUID (`onPreacherPress({ preacher: id })`); тап по книге заполняет запрос.
- **Группа результатов «Проповедники»** — `fetchPreacherSearchPage(query)` (`features/sermon-search/lib/searchSources.ts`) вызывает `GET /preachers?search=` и маппит в `PreacherItem[]`. Сервер отдаёт весь набор совпадений без пагинации, поэтому группа не догружается (`hasMore: false`, `loadMore` — no-op), а первая страница всех трёх групп (проповеди/плейлисты/проповедники) запрашивается параллельно после дебаунса 400 мс (`usePagedSearch`/`fetchFirstPage`). Строка — `SearchPreacherRow` на `TracksListItem` (аватарка или заглушка, ФИО, без меню «⋯»); тап открывает страницу проповедника по UUID.

## Навигация по UUID и фолбэк `artist`

- **Тип цели** — `PreacherPressTarget` (`src/shared/routing/preacherPressTarget.ts`): `{ preacher: string } | { artist: string }`. UUID — основной вариант; `artist` остаётся фолбэком для локальных плейлистов и старых ссылок.
- **Переходы:** `navigateToPreacherPlaylist(target)` (`useListenNavigation`) пушит `/listen/preacher-playlist` с параметром `preacher` или `artist`; `useSearchNavigation.navigateToPreacher` пушит зеркало `/search/preacher-playlist` внутри маршрута поиска. UUID передают строки и подсказки поиска, а также карточки слайдера/списка проповедников плейлиста, когда серверный агрегат отдал `id`; для локальных/legacy-плейлистов без агрегатов цель — `{ artist: name }`.
- **Разбор параметров** — `parsePreacherTarget({ artist, preacher })` (`src/pages/preacher-playlist/lib/parsePreacherTarget.ts`): валидный UUID в `preacher` побеждает; иначе используется `artist` через `parseArtist` (`trim`, непустая строка, ≤ 200 символов). Если не валиден ни один — `null` → `EmptyState` «Проповедник не найден» без сетевых запросов.
- **Резолв имени и проповеди** — `usePreacherPlaylistSource(target)` (`src/pages/preacher-playlist/lib/usePreacherPlaylistSource.ts`): UUID резолвится через `GET /preachers/{id}` (`preacherControllerFindOne`) и даёт `name`; legacy `artist` — через `GET /preachers?search=<artist>` и точное совпадение имени (trim + lowercase), иначе `null`. Сетевая ошибка — `reportError('Не удалось загрузить проповедника')` и `null`; неразрешённая цель (404/ошибка/нет точного совпадения) даёт `EmptyState` «Проповедник не найден». Разрешённое имя становится заголовком и id виртуального плейлиста `preacher:<name>`. Проповеди: для UUID — `usePreacherSermonsById(preacherId)` (`GET /preachers/{id}/sermons`, курсорная пагинация `take: 20`/`cursor`, `mapAllSermonsResponse`) и стартуют только после резолва имени (неизвестный проповедник не шлёт второй падающий запрос); для `artist` — прежний `usePreacherSermons(name)` (`GET /sermons?search=<name>` + клиентский точный фильтр по `artist`). Оба источника живут на общем хуке `usePaginatedSermons` (смена цели сбрасывает список и отбрасывает поздний ответ предыдущего поколения).
- **Ссылка «Поделиться»** сохраняет прежний формат `${ENV.webUrl}/listen/preacher-playlist?artist=<encodeURIComponent(name)>`: старые ссылки продолжают открываться через точный фолбэк по имени.
- **Экран `/listen/preacher` (`PreacherScreen`) остаётся `artist`-only** (прямые ссылки/старый маршрут); поиск и карточки проповедников ведут на `/search/preacher-playlist` и `/listen/preacher-playlist` соответственно.

## Агрегаты плейлиста

- Серверная `PlaylistEntity` несёт `durationSeconds: number | null` (сумма длительностей проповедей; `null`, если у части проповедей длительность не заполнена) и `preachers: PreacherEntity[]` (уникальные проповедники проповедей плейлиста по связям `sermon_preacher`). Оба поля — серверные агрегаты, пересчитываются при изменении состава плейлиста/длительности проповеди.
- `mapPlaylistEntityToPlaylistData` переносит их в `PlaylistData` (`durationSeconds: ... ?? null`, `preachers: ... ?? []`); схема `playlistDataSchema` оставляет поля опциональными — локальные плейлисты и legacy-кэши их не несут. `mapSectionPlaylistToPlaylistData` агрегаты не переносит (`SectionPlaylist` их не содержит).
- **Решающее правило** — `buildPlaylistFooterSummary(playlist)` (`src/pages/playlist/lib/playlistScreenSummary.ts`): если `playlist.durationSeconds !== undefined || playlist.preachers !== undefined`, сводка берётся из серверных агрегатов (поля определены → серверный путь); иначе (локальные плейлисты, legacy-кэши) считается на клиенте по проповедям: `computePlaylistSummary` (длительность — всё-или-ничего) и `getPlaylistPreachers` (уникальные непустые `artist` в порядке появления, без id). Пустой плейлист → пустая сводка (блок не рендерится).
- Сводка и её потребители несут `avatar: string | null`: серверный путь переносит `playlist.preachers[].avatar`, локальный/legacy — `avatar: null`. Карточки слайдера «Проповедники в этом плейлисте» получают `{ avatar, id?, name }`: при наличии `avatar` рисуется круглая картинка-аватарка, при `null` (локальные плейлисты) — круглый `artworkIcon` с инициалами; при наличии `id` тап открывает страницу проповедника по UUID, без него — по `artist`. Строки страницы «Проповедники плейлиста» показывают аватарку, при `null` — брендовую заглушку (`APP_ICON_URI` + `BRAND_PLACEHOLDER_BLURHASH`). Инициалы/короткое имя карточки по-прежнему считаются из имени.

## Мультивыбор проповедников в форме проповеди

- Форма проповеди (`pages/admin-sermon-form`) хранит `selectedPreachers: PreacherItem[]` и флаг `preachersTouched: boolean`; в edit-режиме предзаполнение идёт из `sermon.preachers` (`preachersTouched: false`), в create — пустой выбор.
- Блок «Проповедники» (`PreacherPicker`) стоит между Писанием и медиа: сверху выбранные строки (аватарка/имя/снятие), поле «Поиск по ФИО» поверх `usePreachers(search)`, счётчик «Выбрано: N», чекбокс-список с аватарками и ФИО; выбранные идут первыми (`orderSelectedFirst`), а выбранные из предзаполнения, не попавшие в загруженное окно, подмешиваются в список (`mergeSelectedPreachers`) только при пустом запросе — при активном поиске показываются только результаты сервера (нет совпадений → «Ничего не найдено»); «Показать ещё» раскрывает следующее клиентское окно.
- `togglePreacherSelection` переключает выбор и поднимает `preachersTouched`; `buildPreacherIdsField` кладёт в DTO `preacherIds: selectedPreachers.map(id)` **только если пикер трогали** (явная очистка → `[]` — сервер полностью синхронизирует связи), а при нетронутом пикере поле опускается (связи не меняются). Поле уходит в оба DTO — `CreateSermonDto` и `UpdateSermonDto`.

## Связанные документы

- [contracts/rest-api.md](../contracts/rest-api.md) — эндпоинты `/preachers*`, агрегаты плейлиста, `preacherIds`
- [screens/admin-preachers.md](../screens/admin-preachers.md) — каталог проповедников в админке
- [screens/admin-preacher-edit.md](../screens/admin-preacher-edit.md) — редактор проповедника
- [screens/preacher-playlist.md](../screens/preacher-playlist.md) — страница проповедника (`preacher` UUID / `artist` фолбэк)
- [screens/playlist.md](../screens/playlist.md) — сводка и слайдер проповедников плейлиста
- [screens/search.md](../screens/search.md) — подсказки и группа «Проповедники» в поиске
- [screens/admin-sermons.md](../screens/admin-sermons.md) — форма проповеди с мультивыбором
- [features/navigation.md](./navigation.md) — маршруты, параметры, хелперы навигации
- [features/onboarding.md](./onboarding.md) — сценарий «Что нового»
