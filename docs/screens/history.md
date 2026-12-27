# Экран «История прослушивания»

**Маршрут:** `/history` (вне таб-группы, Stack.Screen)
**Файлы:** `app/history.tsx` (реэкспорт) → `src/pages/history/ui/HistoryScreen.tsx`, `src/pages/history/ui/HistoryRow.tsx`, `src/pages/history/ui/HistoryHeaderMenu.tsx`, `src/pages/history/ui/HistoryHeaderMenuDropdown.tsx`, `src/pages/history/ui/HistoryListHintChip.tsx`, общий хелпер и подписи — `src/entities/listening-history/lib/resolveEntryFallbackPlaylist.ts`, `src/entities/listening-history/lib/historyPlaybackCopy.ts`
**Статус:** готов

## Что делает

Показывает историю прослушивания проповедей — список записей, отсортированных по убыванию `lastPlayedAt`. Позволяет возобновить воспроизведение с места остановки или удалить записи из истории.

## Что показывается

- **Safe-area (боковые):** корень обёрнут в `InsetSyncView` с `edges={INSET_SYNC_LATERAL_EDGES}` — боковые края (вырез камеры слева, системный навбар справа) паддит обёртка, верх остаётся за нативной шапкой стека (двойного верхнего паддинга нет); низ — прежний `insets.bottom`. См. [../features/inset-sync.md](../features/inset-sync.md).

- `FlatList` записей истории; каждая строка — `HistoryRow` (`src/pages/history/ui/HistoryRow.tsx`), рендерящий `TracksListItem` (`entities/track-list`). Верхней hairline-линии над первой строкой у этого списка нет — экран исключён из общего стиля списков треков:
  - заголовок — название проповеди;
  - сабтайтл — `formatRelativeDate(lastPlayedAt)` (относительная дата прослушивания);
  - обложка — через `CoverImage` с фолбэком `IMAGE_PLACEHOLDER`;
  - тонкая полоса прогресса прослушивания (сохранённая позиция, stored); для завершённых записей — полный прогресс-бар (`storedProgress = 1`);
  - завершённые записи затемняются (`TracksListItemContent`: обложка opacity 0.5 + приглушённый заголовок, см. [features/listening-history.md](../features/listening-history.md) → «Затемнение завершённых»);
  - сердечко «в избранном» слева от «⋯» (`FavoriteSermonButton`; `HistoryRow` передаёт снапшот `sermon`; roving-цепочка строки `строка → ♥ → ⋯`, сердечко — `memberStops[0]`, меню — `memberStops[1]`) — клик сразу добавляет/убирает проповедь в «Избранных» без модалки (см. [features/my-playlists.md](../features/my-playlists.md) → «Точки переключения избранного»);
  - полоса обновляется **только по событиям** (старт, пауза/flush, переключение, завершение, удаление) — без live-тикания в реальном времени (live-чтение убрано);
  - `HistoryRow` презентационный: `onPress(entry)` приходит пропом с экрана, строка ничего не резолвит и не воспроизводит сама.
- **Клавиатура и D-pad.** Список обёрнут в `ListFocusContainer` (измеренный вьюпорт, рамка фокуса, TV-чип), строки roving (`строка → ♥ → ⋯`, `↑`/`↓` с заворотом, `Tab` пропускает список). На web при клавиатурной фокусировке в списке над ним показывается региональный чип `HistoryListHintChip` — «Tab — к кнопке назад · ↑/↓ — по списку» (`BACK_LIST_HINTS`, якорь у вьюпорта списка); он скрыт при pointer-модальности и под развёрнутым полноэкранным плеером.
- Тап по строке — выбор контекста воспроизведения через `usePlaybackChoice` (`src/features/playback-choice/`, см. [features/playback-choice.md](../features/playback-choice.md)): диалог открывается, когда проповедь входит хотя бы в один плейлист (исходный плейлист записи, локальные плейлисты из «Моих»; офлайн-пункта в истории нет), и его первая строка «Слушать без плейлиста» играет проповедь вне контекста. Полный плейлист резолвится **до** `openChoice` (`resolveEntryFallbackPlaylist`: live `dynamicSectionsAtom` → sections-cache → снапшот), поэтому выбор плейлиста в диалоге играет полный плейлист, а не однотрековый снапшот записи. Диалог «Где воспроизвести проповедь?» показывает реальные плейлисты, где есть эта проповедь (исходный плейлист записи первым, локальные плейлисты из «Моих»). Плейлист записи подсвечивается и получает подпись «Плейлист, в котором было прослушано» (`originLabel`). Офлайн-пункта нет, «история как плейлист» не предлагается. Выбор играет проповедь в выбранном плейлисте с места остановки; завершённая запись начинается заново. Очередь строится из выбранного плейлиста: локальный плейлист и разрешённый полный плейлист записи дают полную очередь с авто-переходом; однотрековая очередь возможна только из снапшота записи ([`buildManualPlaylist`](../features/listening-history.md) — синтетический контекст из одной проповеди), то есть когда полный плейлист не нашёлся и снапшот сыграл последним резервом. **Кандидатов нет** → фолбэк резолвит полный плейлист записи по секциям: live `dynamicSectionsAtom` → sections-cache → снапшот записи (`resolveEntryFallbackPlaylist`, `src/entities/listening-history/lib/`). Если полный плейлист найден, очередь и авто-переход сохраняются; снапшот — последний резерв. Ошибка запуска — try/catch → `reportError` («Не удалось воспроизвести проповедь из истории»).
- Контекстное меню (три точки / long-press; на десктоп-вебе с мышью (`useHasFinePointer`) вместо долгого зажатия — правый клик мыши (`contextmenu`); на тач-устройствах остаётся long-press с тактильным откликом) — пункты из `buildHistoryMenuActions` (`entities/listening-history`): **«Добавить в плейлист»** (иконка `add-circle`, первым — открывает модалку мультивыбора, см. [features/add-to-playlist.md](../features/add-to-playlist.md); модалка одна на экран через `useAddToPlaylistModal`), **«Пометить прослушанной»** (только для незавершённых, `!isEntryCompleted`) и **«Удалить из истории»** (всегда, `inHistory: true`).
- Шапка (header): иконка меню (три точки) → `HistoryHeaderMenu` (`src/pages/history/ui/HistoryHeaderMenu.tsx`) → пункт «Очистить историю» → `ConfirmDialog`:
  - заголовок: «Очистить историю?»;
  - описание: «Вся история прослушивания будет удалена. Прогресс прослушивания проповедей сбросится.».
- Пустое состояние: «История пуста».
- Кнопка «?» в шапке (`OnboardingHelpRow`, слева от меню истории) — онбординг/обзор возможностей (см. [../features/onboarding.md](../features/onboarding.md)).

## История в полноэкранном плеере

В полном плеере та же история встроена второй страницей очереди («История»): открывается потягиванием очереди вниз у верхней кромки (на non-touch — focusable кнопкой «История» в полосе «Продолжение»), возврат — потягиванием вверх у нижней кромки списка истории (якоря инвертированного списка; драг и колесо вниз на истории листают к старым записям) или кнопкой «Очередь» (non-touch); на web колесо вверх у якоря возвращает очередь, колесо вниз листает к старым. Показываются те же записи по `selectHistoryPageEntries` (данные новые сверху, но список инвертирован по-чатски: новая запись внизу, открытие — на ней, драг вниз — к старым; текущая проповедь исключена), строки переиспользуют `PlaylistInlineRow`; «Очистить» открывает тот же `ConfirmDialog` → `clearHistoryAction`, но на пустой истории кнопка disabled (`opacity 0.4`). Список истории монтируется лениво — только после оседания морфа очереди (`useHistoryPrewarm`): до этого страница показывает закреплённую полосу и пустое тело, поэтому открытие очереди не готовит строки истории одновременно с ней. Пустая история открывается текстом «История пуста»; тап по строке идёт тем же путём `usePlaybackChoice` → `resolvePlaylistBySermon` → `playNewSermon`. Подробнее — [features/player.md](../features/player.md) → «История в очереди».

## Откуда данные

- Атомы и действия из `entities/listening-history` (см. [features/listening-history.md](../features/listening-history.md)).
- Прогресс строк — inline-вывод из записи (`completed ? 1 : min(positionMs/durationMs, 1)` в `HistoryRow`); live-чтения нет (`useLiveSermonProgress`/`useSermonProgress` удалены).

## Куда можно перейти

- Тап на запись → выбор контекста воспроизведения (`usePlaybackChoice`, см. «Что показывается»). В `HistoryScreen` (а не в строке) живут состояние диалога и обработчик: `handlePress(entry)` берёт `getEntrySermon(entry)`, **сначала** резолвит полный плейлист записи (`resolveEntryFallbackPlaylist(sermon, entry.playlist)` → `resolvePlaylistBySermon`: live `dynamicSectionsAtom` → sections-cache → снапшот) и вызывает `openChoice(sermon, resolved ?? entry.playlist)`. Поэтому строки диалога играют полный плейлист (очередь доигрывает дальше), а снапшот записи остаётся последним резервом, если плейлист не нашёлся.

## Состояния

- Загрузка: пока `isHistoryLoadedAtom` (`entities/listening-history`) ещё `false` и история пуста — скелетоны `TracksListSkeleton` (`entities/track-list`, 6 строк с разделителями); скелетон повторяет форму элемента списка (та же плоская строка с обложкой и двумя полосами текста, с теми же отступами), поэтому при загрузке ничего не сдвигается; после загрузки из AsyncStorage атом становится `true`.
- Пусто: «История пуста».
- Очистка: подтверждение через `ConfirmDialog`.

## Связанные документы

- [features/navigation.md](../features/navigation.md)
- [features/playback-choice.md](../features/playback-choice.md)
- [features/player.md](../features/player.md)
