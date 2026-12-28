# Страница проповедника-плейлиста

**Маршрут:** `/listen/preacher-playlist?preacher=<UUID>` (основной; legacy `?artist=<имя проповедника>` — фолбэк) в стеке «Слушать» и зеркало `/search/preacher-playlist?preacher=<UUID>` (legacy `?artist=`) в стеке поиска
**Файлы:** `app/(tabs)/listen/preacher-playlist.tsx` и `app/(tabs)/search/preacher-playlist.tsx` → `export { PreacherPlaylistScreen as default }` из `pages/preacher-playlist` (`src/pages/preacher-playlist/ui/PreacherPlaylistScreen.tsx`; загрузочная шапка со скелетами — `ui/PreacherPlaylistLoadingView.tsx`; данные — `lib/usePreacherPlaylistSource.ts`, разбор параметров — `lib/parsePreacherTarget.ts`, обвязка контента — `lib/usePreacherPlaylistContent.ts`, ссылка шаринга — `lib/buildPreacherPlaylistShareUrl.ts`)
**Статус:** готов

## Что делает

Страница одного проповедника, повторяющая [экран плейлиста](./playlist.md): переиспользует `PlaylistScreenContent`/`PlaylistTrackList` и общие хуки плейлиста (hero-обложка со сворачивающейся шапкой, список проповедей с прогрессом/кэшем/избранным, поиск по списку, меню шапки, контекстное меню строк, добавление в плейлист, офлайн/кэш) поверх **виртуального плейлиста** `preacher:<name>` из всех проповедей этого проповедника. Отличия от страницы плейлиста:

- заголовок — полное имя проповедника (`title = name`) показывается в hero под обложкой; нативная шапка стека прозрачная и без заголовка — только кнопка «Назад»;
- обложка — брендовая заглушка (`artwork: null` → `CoverImage` рисует `IMAGE_PLACEHOLDER` на `BRAND_COLOR`, как у проповедей/плейлистов без обложки);
- между заголовком и описанием нет кнопок hero-контролов (`isHeroControlsHidden`): нет кнопок офлайн/play-пилюли/«Показать список проповедей»;
- в конце списка нет сводного блока «Итоги плейлиста» и блока «Проповедники в этом плейлисте» (`isSummaryFooterHidden`; нижний отступ-резерв списка сохраняется);
- меню шапки без публикации/очистки/удаления: виртуальный плейлист `preacher:<name>` не входит в «Мои плейлисты» (`useIsLocalPlaylist` → false), поэтому `canPublish`/`canClear`/`canDelete` ложны и карандаш редактирования скрыт; офлайн-пункты, «Добавить все проповеди в плейлист» и пункты истории остаются;
- шаринг страницы: `buildPreacherPlaylistShareUrl` → `${ENV.webUrl}/listen/preacher-playlist?artist=<encodeURIComponent(name)>` — прежний формат ссылки сохранён (открывается через точный фолбэк по имени; кнопка «Поделиться» в правом острове открывает общую QR/шеринг-модалку); билдер передаётся только когда виртуальный плейлист разрешён и загрузка завершена — пока страница грузится или проповедник не найден, кнопка неактивна.

## Что показывается

- Hero-шапка: заголовок — полное имя, описание отсутствует (у виртуального плейлиста нет `description`), обложка — брендовая заглушка; размытие/градиент/фейд-полоса, отступы и поведение при потягивании — как на экране плейлиста.
- Список проповедей (`PlaylistTrackList`, `PlaylistTrackItem`) и пилюля поиска по списку — как на экране плейлиста; пустой список — стандартное «Этот плейлист пустой», при активном фильтре — «Ничего не найдено».
- Hero-контролы скрыты (см. выше); сводного блока и слайдера проповедников нет.
- Шапка: на телефоне — прозрачная нативная шапка стека с левым островом «Назад» и правым островом (?, «Поделиться», меню); на широкой раскладке/desktop web/TV — плавающие острова (`PlaylistFloatingHeader`); стекло/инсеты — как на экране плейлиста.
- Нижний отступ списка (`bottomChromeHeight + INDENTS.low`), сворачивание нижнего бара и резерв под поиск — общие с экраном плейлиста.

## Откуда данные

- Параметры из `useLocalSearchParams<{ artist?: string; preacher?: string }>()` разбирает `parsePreacherTarget` (`src/pages/preacher-playlist/lib/parsePreacherTarget.ts`): валидный UUID в `preacher` побеждает (не-uuid значение отбрасывается), иначе берётся `artist` через `parseArtist` (`src/pages/preacher/lib/parseArtist.ts`: `trim`, непустая строка, ≤ 200 символов). Если невалиден ни один — `EmptyState` «Проповедник не найден» без сетевых запросов. Итоговый `PreacherPressTarget` — `{ preacher } | { artist }` (`shared/routing`).
- `usePreacherPlaylistSource(target)` резолвит имя проповедника: сначала handoff identity из `preacherHandoffAtom` (передаётся с навигацией из поиска/списков проповедников; попадание даёт имя на первом кадре и пропускает сетевой резолв); без handoff UUID — через `GET /preachers/{id}` (`preacherControllerFindOne`), legacy `artist` — через кэш `cachedPreacherIdentities`, при промахе через `GET /preachers?search=<artist>` и точное совпадение имени (trim + lowercase), иначе `null`; сетевая ошибка — `reportError('Не удалось загрузить проповедника')` и `null`. Пока имя не разрешено, страница в загрузочном состоянии (`isResolving`); разрешённое имя — заголовок и id виртуального плейлиста: `{ id: 'preacher:<name>', title: name, artwork: null, sermons: items }`.
- Проповеди: для UUID — `usePreacherSermonsById(preacherId)` (`src/pages/preacher/lib/usePreacherSermonsById.ts`, `fetchPreacherSermonsByIdPage.ts`): курсорная пагинация `GET /preachers/{id}/sermons` (`preacherControllerFindSermons(id, { take: 20, cursor? })`), сервер уже фильтрует по проповеднику; запрос стартует после резолва имени. Загруженные страницы кешируются по UUID (`cachedPreacherSermonsById`, `src/entities/preacher/lib/preacher-cache/`): при открытии снимок рисуется сразу (без спиннера/скелетона), первая страница перезапрашивается в фоне и заменяет снимок; `loadMore` дописывает страницу в снимок; ошибка фонового обновления оставляет кэш. Для `artist` — прежний фолбэк `usePreacherSermons(name)` (`src/pages/preacher/lib/usePreacherSermons.ts`): `GET /sermons` (`sermonControllerFindAll({ search: name, take: 20, cursor? })`), точная фильтрация по `artist` — клиентская (серверного фильтра по имени нет; SWR-кэш проповедей для него не ведётся). Оба источника построены на общем `usePaginatedSermons`: первая страница отдаётся сразу (`isLoading` — только пока она грузится), следующая догружается по достижении конца списка (infinity-scroll: `onEndReached` у `PlaylistTrackList` → `loadMore`, пока `hasMore` и не идёт загрузка; `isLoadingMore`) и сливается в список; смена цели (`preacher`/`artist`) сбрасывает список и отбрасывает поздний ответ предыдущего поколения и позднее чтение кэша. При ошибке страницы — `reportError('Не удалось загрузить проповеди проповедника')`: ошибка первой страницы без кэша даёт пустой список, с кэшем — оставляет кэш, ошибка догрузки оставляет уже загруженные проповеди; следующее достижение конца списка повторяет запрос.
- `usePreacherPlaylistContent` переиспользует хуки экрана плейлиста (`useArtworkPalette`, `usePlaylistSearchScreen`, `usePlaylistTrackActions`, `usePlaylistAddToPlaylist`, `usePlaylistHeaderChrome` и т.д.); палитра — брендовая (`artwork: null`/`cover` отсутствует), `buildShareUrl` — `buildPreacherPlaylistShareUrl`, но передаётся в `usePlaylistHeaderChrome` только при разрешённом (`resolvedPlaylist !== undefined`) и не загружающемся плейлисте, иначе `undefined` и шаринг недоступен.
- Загрузка: страница рисуется мгновенно — hero-шапка и заголовок видны сразу; пока грузится первая страница, под hero показываются 6 строк скелетона `TracksListSkeleton` (`PreacherPlaylistLoadingView`); следующие страницы догружаются по достижении конца списка (infinity-scroll) с маленьким inline-индикатором в `ListFooterComponent` списка (`PlaylistTrackList`, `isLoadingMore`); список проповедей виртуализирован (`Animated.FlatList` с существующим тюнингом).

## Куда можно перейти

- Тап по проповеди — стандартное действие строки страницы плейлиста (`usePlayNewSermon({ playlist, sermon })`, запуск в плеере и полноэкранный плеер); контекст-меню строки (избранное, «Добавить в плейлист», история, офлайн) и модалка добавления в плейлист — общие.
- «?» в правом острове — онбординг/обзор возможностей; «Поделиться» — QR/шеринг-модалка со ссылкой на страницу проповедника (`${ENV.webUrl}/listen/preacher-playlist?artist=<encoded>` — прежний формат, открывается через точный фолбэк по имени); меню (⋮) — доступные пункты без publish/clear/delete.
- «Назад» → предыдущий экран стека (фолбэк `/listen` или `/search`).
- App Links: путь `/listen/preacher-playlist` добавлен в `plugins/flavorManifests.ts` (prod-манифест `android/app/src/prod/AndroidManifest.xml` сгенерирован prebuild'ом), ссылка `https://app.slovo-propovedi.ru/listen/preacher-playlist?artist=...` открывает страницу в prod-приложении; для проверки нужна сборка/установка релиза пользователем (`yarn run:android`). См. [../features/deep-links.md](../features/deep-links.md).

## Состояния

- Загрузка: hero и заголовок видны сразу; пока грузится первая страница — 6 строк `TracksListSkeleton` под hero; следующая страница догружается по достижении конца списка (infinity-scroll) с маленьким inline-индикатором в `ListFooterComponent` списка (`PlaylistTrackList`, `isLoadingMore`); список виртуализирован (`Animated.FlatList`).
- Пусто: пустой список — «Этот плейлист пустой» (при фильтре — «Ничего не найдено»).
- Невалидные параметры (нет валидного UUID `preacher` и валидного `artist`): `EmptyState` «Проповедник не найден» без сетевых запросов.
- Проповедник не найден на сервере (UUID → 404/ошибка `findOne` или точное имя не совпало): `reportError('Не удалось загрузить проповедника')` при сетевой ошибке; виртуальный плейлист не разрешается — страница показывает то же `EmptyState` «Проповедник не найден» (а не пустой плейлист).
- Ошибка: первая страница — `reportError`, пустой список; догрузка — `reportError`, остаётся уже загруженный список (следующее достижение конца списка повторяет запрос, отдельной кнопки повтора на странице нет).
- Офлайн: для UUID последний загруженный снимок проповедей показывается из SWR-кэша (`cachedPreacherSermonsById`; ошибка фонового обновления оставляет кэш); artist-фолбэк отдельного кэша проповедей не имеет (как у [preacher.md](./preacher.md)); офлайн-кэш скачанных проповедей и их проигрывание — как на странице плейлиста.
- TV/Tab: общая модель плейлиста; детальный порядок фокуса на TV — проверить на устройстве после установки релиза.

## Связанные документы

- [playlist.md](./playlist.md) — базовый экран и общие детали
- [playlist-preachers.md](./playlist-preachers.md) — список проповедников плейлиста
- [preacher.md](./preacher.md) — исходный экран «Проповеди проповедника» и его источник данных
- [../features/navigation.md](../features/navigation.md) — маршруты и параметры
- [../features/deep-links.md](../features/deep-links.md) — App Links и шаринг
- [../contracts/rest-api.md](../contracts/rest-api.md) — `GET /sermons`, `GET /preachers/{id}`, `GET /preachers?search=` и пагинация
- [../features/preachers.md](../features/preachers.md) — UUID-навигация, фолбэк `artist`, агрегаты плейлиста
