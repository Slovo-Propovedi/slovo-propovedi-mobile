# Страница «Проповедники плейлиста»

**Маршрут:** `/listen/playlist-preachers?playlist=<id плейлиста>` (стек «Слушать») и зеркало `/search/playlist-preachers?playlist=<id плейлиста>` (стек поиска)
**Файлы:** `app/(tabs)/listen/playlist-preachers.tsx` и `app/(tabs)/search/playlist-preachers.tsx` → `export { PlaylistPreachersScreen as default }` из `pages/playlist-preachers` (`src/pages/playlist-preachers/ui/PlaylistPreachersScreen.tsx`, строка — `ui/PlaylistPreacherRow.tsx`)
**Статус:** готов

## Что делает

Показывает список проповедников одного плейлиста. Открывается нажатием на заголовок блока «Проповедники в этом плейлисте» (или на карточку проповедника в этом блоке) в конце [экрана плейлиста](./playlist.md). Для каждого проповедника показывается полное имя строкой; выбор строки открывает страницу проповедника ([preacher-playlist.md](./preacher-playlist.md)).

## Что показывается

- Прозрачная нативная шапка стека (`headerTransparent: true`, `title: ''`) с кнопкой «Назад» (`HeaderBackButton`, фолбэк `/listen` в listen-стеке и `/search` в search-стеке); blur-подложка `BlurBackdrop` с `routeKey` текущего pathname (цель зарегистрирована в `shared/ui/glass/blurTargets.ts` как `playlistPreachers: '/listen/playlist-preachers'`), боковые safe-area инсеты — `InsetSyncView` с `edges={INSET_SYNC_LATERAL_EDGES}` (см. [../features/inset-sync.md](../features/inset-sync.md)).
- Список уникальных проповедников: строки `PlaylistPreacherRow` на `ListItemBase` — только полное имя (`artist` как есть, без сокращения/инициалов и без слота обложки), `marginHorizontal: INDENTS.middle`.
- Фон — `currentTheme.background`, статус-бар — по теме (`isLight ? 'dark' : 'light'`).
- Нижний отступ списка — `bottomChromeHeight + INDENTS.low` из `useScreenChromePadding()` (последнюю строку не перекрывают таб-бар и мини-плеер).
- Строки подключены к общей roving-модели `useListFocusRows` (`elementsPerRow: 1`, `enableHeaderFocusEscape: true`); клавиатура/Tab и D-pad — по общей модели [../features/tv-navigation.md](../features/tv-navigation.md). Детальный порядок фокуса на TV — проверить на устройстве после установки релиза.

## Откуда данные

- `playlist` из параметров маршрута (`useLocalSearchParams`); экран использует `usePlaylistScreenSource` (`src/pages/playlist/lib/usePlaylistScreenSource.ts`) — тот же резолв, что у [экрана плейлиста](./playlist.md) → «Откуда данные»: локальный `myPlaylistsAtom` → navigation handoff → live `dynamicSectionsAtom` → per-id snapshot → legacy sections snapshot → `GET /playlists/{id}`, а также импорт по параметру `custom`.
- Список строит `getPlaylistPreachers(playlist?.sermons ?? [])` (`src/pages/playlist/lib/playlistPreachers.ts`): уникальные непустые `artist` в порядке появления в списке проповедей плейлиста (дубли схлопываются, пустые/пробельные имена пропускаются). В строке показывается полное имя `artist`.

## Куда можно перейти

- Нажатие на строку проповедника → `navigateToPreacherPlaylist(artist)` (`useListenNavigation`) → `/listen/preacher-playlist?artist=<имя>` — страница проповедника-плейлиста ([preacher-playlist.md](./preacher-playlist.md)).
- «Назад» → предыдущий экран стека; при пустой истории — фолбэк `HeaderBackButton` (`/listen` или `/search`).

## Состояния

- Загрузка: `ActivityIndicator` (`size='large'`, `currentTheme.primary`), пока `usePlaylistScreenSource` резолвит плейлист.
- Пусто: `EmptyState` «В этом плейлисте нет проповедников» — для пустого/не найденного плейлиста и когда у всех проповедей пустой `artist`.
- Офлайн: отдельного сетевого кэша у экрана нет; работают те же локальные/кэшированные tiers плейлиста, что у экрана плейлиста (если плейлист уже сохранён в локальном/секционном/per-id кэше — список доступен; иначе резолв уходит в `GET /playlists/{id}` и завершается `notFound` → пустое состояние).
- Ошибка: сетевой резолв завершается `notFound` → пустое состояние; отдельных сообщений/ретрая на экране нет.

## Связанные документы

- [playlist.md](./playlist.md) — блок «Проповедники в этом плейлисте» и переход на страницу
- [preacher-playlist.md](./preacher-playlist.md) — страница проповедника-плейлиста
- [../features/navigation.md](../features/navigation.md) — маршруты и параметры
- [../features/tv-navigation.md](../features/tv-navigation.md) — фокус клавиатуры и D-pad
