# Страница «Проповедники плейлиста»

**Маршрут:** `/listen/playlist-preachers?playlist=<id плейлиста>` (стек «Слушать») и зеркало `/search/playlist-preachers?playlist=<id плейлиста>` (стек поиска)
**Файлы:** `app/(tabs)/listen/playlist-preachers.tsx` и `app/(tabs)/search/playlist-preachers.tsx` → `export { PlaylistPreachersScreen as default }` из `pages/playlist-preachers` (`src/pages/playlist-preachers/ui/PlaylistPreachersScreen.tsx`; строки и скелетон — виджет `widgets/playlist-list`, см. [playlist-list.md](./playlist-list.md))
**Статус:** готов

## Что делает

Показывает список проповедников одного плейлиста. Открывается нажатием на заголовок блока «Проповедники в этом плейлисте» в конце [экрана плейлиста](./playlist.md). Для каждого проповедника показывается полное имя; выбор строки открывает страницу проповедника ([preacher-playlist.md](./preacher-playlist.md)).

## Что показывается

- **Макет — копия страницы списка плейлистов** ([playlist-list.md](./playlist-list.md)): `InsetSyncView` с боковыми safe-area инсетами (`INSET_SYNC_LATERAL_EDGES`), `BlurBackdrop` с `routeKey` текущего pathname (цель зарегистрирована в `shared/ui/glass/blurTargets.ts` как `playlistPreachers: '/listen/playlist-preachers'`, в стеке поиска ключ — pathname `/search/playlist-preachers`), прозрачная нативная шапка стека (`headerTransparent: true`, `title: ''`) с кнопкой «Назад» (`HeaderBackButton`, фолбэк `/listen` в listen-стеке и `/search` в search-стеке).
- **Тело — общий виджет `PlaylistList`** (`widgets/playlist-list`): схлопывающийся контентный заголовок «Проповедники в плейлисте <название плейлиста>» (если название плейлиста неизвестно/пустое — просто «Проповедники», без хвоста «в плейлисте») (`useCollapsingHeader` + `useCollapsingNavbarDriver`), центрированный с боковыми полями 24 (`INDENTS.high`), full-bleed hairline под заголовком и `paddingTop: headerHeight + TITLE_TOP_GAP`, поэтому контент стартует ниже шапки/статус-бара, как на странице списка плейлистов (а не под системной строкой состояния).
- **Строки — `PlaylistListItem` на `ListItemBase`** (тот же ряд, что в списке плейлистов): слот обложки + колонка текста, плоская самополярная строка (`marginHorizontal: 12` + `paddingHorizontal: 12`), разделитель `PlaylistListSeparator` с текстовой колонки. Название — полное имя проповедника (`name`); подписи нет. Слот обложки — круглая аватарка `AvatarArtwork` (`shared/ui/AvatarArtwork.tsx`, `size = getListItemCardArtworkSize(useLayoutBaseWidth())`, `borderRadius = size / 2`): при наличии `avatar` — круглая картинка, при `avatar: null` — **размытая брендовая заглушка** как у плитки `PlaylistLetterAvatar` (брендовая обложка `APP_ICON_URI` из `shared/lib/app-icon.ts` → `BRAND_IMAGE_SOURCE` из `shared/brand.ts` под нативным `BlurView` и тематической вуалью, общий фон `BrandedBlurBackdrop`) и декоративными инициалами `getPreacherInitials(name)` (до двух инициалов имени/отчества без точек, `entities/sermon/lib/preacherDisplay.ts`; стиль как у буквы `PlaylistLetterAvatar`: `currentTheme.text`, кегль `size * AVATAR_CONTENT_SIZE_RATIO`, вес 600; `accessible={false}` — имя строки уже озвучивается). Плитка-буква `PlaylistLetterAvatar` не используется.
- Список виртуализирован: `PlaylistList` рендерит `Animated.FlatList` (`initialNumToRender: 12`); нижний отступ — `bottomChromeHeight + INDENTS.low` из `useScreenChromePadding()` (последнюю строку не перекрывают таб-бар и мини-плеер).
- **Загрузка — скелетоны, не спиннер:** пока плейлист резолвится, рендерится `PlaylistList.Skeleton` (Composition API: статик на виджете, как `TracksListItem.Skeleton` / `AdminSermonRow.Skeleton`). Скелетон повторяет геометрию списка — тот же верхний отступ хедера, заголовок-бар (с теми же боковыми полями 24) и hairline, строки `PlaylistListItem.Skeleton` (пульсирующие бары: слот обложки стандартного размера `getListItemCardArtworkSize`, полосы названия и подписи) с теми же разделителями.
- Строки и контейнер подключены к общей roving-модели виджета (`usePlaylistListFocus` → `useListFocusRows`, D-pad-гейт, чип подсказок `PLAYLIST_TRACK_HINTS`); клавиатура/Tab и D-pad — по общей модели [../features/tv-navigation.md](../features/tv-navigation.md). Детальный порядок фокуса на TV — проверить на устройстве после установки релиза.

## Откуда данные

- **Быстрое открытие через handoff:** `navigateToPlaylistPreachers` (`src/pages/listen/lib/useListenNavigation.ts`) при навигации кладёт уже разрешённый плейлист в session-scoped `playlistHandoffAtom` (`entities/playlist/playlistHandoff.ts`). Вызывающий экран может передать полный `PlaylistData`; если передан только id (текущий вызов со страницы плейлиста), хелпер находит плейлист в живых in-memory tiers (`dynamicSectionsAtom`, тёплый per-id кэш `cachedPlaylistsAtom` через `peekCachedPlaylist`) и кладёт его в handoff. Экран читает handoff первым tier'ом `usePlaylistById` и рисует список на первом кадре, без сети. Маршрут выбирается по текущему pathname: из стека поиска (`/search/...`) — зеркало `/search/playlist-preachers`, иначе `/listen/playlist-preachers`.
- **Фолбэк для холодного старта/диплинков (без handoff):** экран использует `usePlaylistScreenSource` (`src/pages/playlist/lib/usePlaylistScreenSource.ts`) — тот же резолв, что у [экрана плейлиста](./playlist.md) → «Откуда данные»: локальный `myPlaylistsAtom` → navigation handoff → live `dynamicSectionsAtom` → per-id snapshot (+ фоновая ревалидация) → legacy sections snapshot → `GET /playlists/{id}`, а также импорт по параметру `custom`.
- Список строит `buildPlaylistFooterSummary(playlist).preachers` (`src/pages/playlist/lib/playlistScreenSummary.ts`): для серверных плейлистов — серверный агрегат `playlist.preachers` (`{avatar, id, name}`), для локальных/legacy-кэшей — `getPlaylistPreachers(sermons)` (уникальные непустые `artist` в порядке появления, без id, `avatar: null`). Идентификатор строки — `id` проповедника, а для локальных плейлистов без id — имя. В строке показываются полное имя и круглая аватарка (`AvatarArtwork`); при `avatar: null` — круглая размытая брендовая заглушка (как у `PlaylistLetterAvatar`: `APP_ICON_URI` под `BlurView` и тематической вуалью) с инициалами проповедника (не плитка-буква).

## Куда можно перейти

- Нажатие на строку проповедника → `navigateToPreacherPlaylist(target)` (`useListenNavigation`): при наличии `id` серверного агрегата — `/listen/preacher-playlist?preacher=<uuid>`, без `id` (локальный/legacy) — `?artist=<имя>` — страница проповедника-плейлиста ([preacher-playlist.md](./preacher-playlist.md)).
- «Назад» → предыдущий экран стека; при пустой истории — фолбэк `HeaderBackButton` (`/listen` или `/search`).

## Состояния

- Загрузка: `PlaylistList.Skeleton` — скелетон-строки в раскладке списка плейлистов (без спиннера и пустого экрана), пока `usePlaylistScreenSource` резолвит плейлист.
- Пусто: `PlaylistList` с `emptyText` «В этом плейлисте нет проповедников» — для пустого/не найденного плейлиста и когда у проповедей нет проповедников (нет связей `sermon_preacher` / пустой `artist` в локальном плейлисте).
- Офлайн: отдельного сетевого кэша у экрана нет; работают handoff и те же локальные/кэшированные tiers плейлиста, что у экрана плейлиста (если плейлист уже сохранён в локальном/секционном/per-id кэше — список доступен; иначе резолв уходит в `GET /playlists/{id}` и завершается `notFound` → пустое состояние).
- Ошибка: сетевой резолв завершается `notFound` → пустое состояние; отдельных сообщений/ретрая на экране нет.

## Связанные документы

- [playlist.md](./playlist.md) — блок «Проповедники в этом плейлисте» и переход на страницу
- [playlist-list.md](./playlist-list.md) — страница-образец макета, общий виджет `widgets/playlist-list` и его скелетон
- [preacher-playlist.md](./preacher-playlist.md) — страница проповедника-плейлиста
- [../features/navigation.md](../features/navigation.md) — маршруты и параметры
- [../features/tv-navigation.md](../features/tv-navigation.md) — фокус клавиатуры и D-pad
