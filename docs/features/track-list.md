# Список треков (entities/track-list)

Единый UI-модуль строк списка проповедей и их скелетонов. Живёт в `src/entities/track-list/` и используется всеми списками: плейлист (`pages/playlist`), история (`pages/history`), офлайн (`pages/offline`), инлайн-список очереди в полноэкранном плеере (`widgets/expandable-player`), поиск (`features/sermon-search`).

## Базовая строка `TracksListItem`

`TracksListItem` (`src/entities/track-list/ui/TracksListItem.ts`) — **единственная** базовая компонента строки проповеди. Все места рендерят её через тонкие обёртки (см. «Паттерн тонкой обёртки»).

### Контракт (что обязан передать вызывающий)

| Проп | Обязателен | Назначение |
| --- | --- | --- |
| `title` | да | Название проповеди. |
| `isPlaying` | да | Подсветка «это текущий трек» (резолвится вызывающим: `currentAudioId === id`). |
| `onPress` | да | Тап по строке (воспроизведение). |
| `cacheState` | да | Кэш-состояние строки (`TrackCacheState`), посчитанное вызывающим слоем через `entities/offline-cache` (`useTrackItemCache`). |
| `artwork` | нет | Обложка (`CoverImage`, фолбэк `IMAGE_PLACEHOLDER`). |
| `audioUrl` | нет | URL аудио; без него меню не открывается. |
| `isAudioPlaying` | нет | Звуковые бары «реально играет» (поверх подсветки). |
| `progress` | нет | Прогресс прослушивания 0..1 (тонкая полоса по нижней кромке; `1` затемняет строку). |
| `sermon` | нет | Полный снапшот проповеди (`SermonShape`). В дефолтном варианте включает сердечко «в избранном» слева от «⋯» (`FavoriteSermonButton`); без пропа сердечка нет. В варианте `playlist` сердечка нет. |
| `subtitle` | нет | Подпись под заголовком. |
| `leadingMenuActions` | нет | Пункты «ведущей» секции меню (вариант `playlist` ставит сюда избранное — прежнее сердечко было крайней левой кнопкой строки). Действие с `primaryLabel` и иконкой поднимается в сетку primary-плиток сверху (подпись плитки = `primaryLabel`); ведущие действия без `primaryLabel` остаются строками. |
| `menuActions` | нет | Кастомные пункты контекст-меню (`MenuActionItem[]` = `MenuItem` из `shared/ui/menu` + опциональные `onboardingTargetId`/`primaryLabel`/`section`; `section: 'playlist' \| 'history'` собирает пункты в группу, группы разделяются инсетным разделителем, пункты без секции — отдельная группа). Действие секции с `primaryLabel` и иконкой поднимается в сетку primary-плиток (секционные действия ведут сетку, чтобы плитки читались «Добавить · Избранное · Поделиться»); переполнение сверх трёх плиток остаётся строкой в своей секции. |
| `bindMenuOpener` | нет | Отдаёт владельцу управление дропдауном строки (`{ open, close }`) — чтобы тур мог открыть/закрыть живое меню, не импортируя онбординг в сущность. |
| `renderMenuItem` | нет | Обёртка каждой строки дропдауна (`(row, item) => ReactElement`) — например, в `OnboardingTarget` по `item.onboardingTargetId`. |
| `renderPrimaryAction` | нет | Обёртка каждой плитки primary-сетки (`(tile, action) => ReactElement`) — например, в `OnboardingTarget` по `action.onboardingTargetId` (плитка несёт его как plain data). |
| `cacheActionOnboardingTargetIds` | нет | Onboarding target ids встроенного кэш-действия (`{ add, remove }`) — действие всегда строка (во всех состояниях `cloud`/`cached`/`downloading`/`queued`): оборачивается в `add`-цель, пока строка не в кэше, и в `remove`-цель, когда в кэше. Строковые id как plain data; сущность онбординг не импортирует. |
| `rowGutter` | нет | Горизонтальный gutter строки (по умолчанию 12; поиск в широкой раскладке передаёт 24 — контент на 36; инлайн-очередь плеера передаёт 0 и обнуляет padding). |
| `style` | нет | Дополнительный стиль строки; базовый content inset и плоский фон строка задаёт сама. |
| `textColor` | нет | Цвет палитры для варианта `playlist` (заголовок, подпись с alpha 0.65, затемнение завершённых, заголовок играющего трека и закрытая иконка «⋯»); без пропа — `theme.text`. |
| `backgroundColor` | нет | Фон палитры для варианта `playlist`: плашка бейджа «играет/кэш» красится `textColor`, а глиф и столбики эквалайзера — этим цветом (инверсия как у play-пилюли). Без пропа бейдж остаётся темо-цветным. |
| `variant` | нет | `'default'` (все потребители, кроме плейлиста) или `'playlist'` (opt-in вид экрана плейлиста). |

### Геометрия строки

Строка плоская и **full-bleed**: фоновой заливки-карточки и радиуса нет, её контейнер (`ListRowShell`, `src/shared/ui/list-focus-container/ListRowShell.tsx`) — `PressableButton` от левого до правого края списка (`marginHorizontal` нет), а контент инсетится только внутренним `paddingHorizontal = gutter + 12` (`getListRowContentInset`). Gutter по умолчанию — 12 (`DEFAULT_ROW_GUTTER`), поэтому обложка начинается на 24 от края экрана, трейлинг-кнопка заканчивается на 24 справа, а текстовая колонка — на 86 (`TRACK_LIST_ITEM_SIZES.textColumnLeftOffset` = gutter 12 + padding 12 + обложка 50 + зазор 12). Необязательный проп `rowGutter` меняет gutter: `TracksListItem`, скелетоны и `SearchListItem` его принимают, поисковый поток передаёт 24 в широкой раскладке → обложки на 36 (ровно на левый край лупы поля), текстовая колонка и разделители на 98 (`getTextColumnLeftOffset`); остальные потребители проп не передают и живут на дефолтном gutter 12 (включая плейлист на любой ширине). Инлайн-очередь полноэкранного плеера передаёт `rowGutter={0}` и обнуляет `paddingHorizontal` через `playlistInlineRowStyle`, поэтому строка занимает ровно вьюпорт скролла.

Фокус-кольцо, подсветка фокуса и заливка открытого меню инсетятся от края full-bleed коробки на тот же gutter: кольцо фокуса `ListRowShell` рисует `FocusRing` в absolute-обёртке с `left/right: gutter` (на web и Android, на iOS кольца нет), подсветки — absolute-оверлей с `left/right: gutter` (`LIST_ROW_TINT_TEST_ID`). Фокусная подсветка — `withAlpha(theme.primary, 0.12)`; заливка строки с открытым меню в дефолтном варианте — `withAlpha(theme.text, 0.12)` (подсветка фокуса приоритетнее); вариант `playlist` строку **не заливает** — при открытом меню только иконка «⋯» красится в `theme.primary`. Полоса прогресса прослушивания живёт в absolute-хосте, инсетнутом на gutter, поэтому её 10dp-отступ от краёв контент-бокса не меняется. Разделитель — отдельный sibling строки (`marginLeft: gutter + 12 + 50 + 12`, `marginRight: 0`), поэтому линия доходит до правого края; его заливку задаёт тема, а экран плейлиста переопределяет её палитрой (`PlaylistTrackSeparator` → `separatorColor`). Только экран плейлиста дополнительно передаёт `separatorRightInset` (`SLIDER_REST_INSET`, 24): его линия останавливается на том же гуттере, что и контент, тогда как поиск/история/офлайн/инлайн-список плеера сохраняют дефолт до края. На Android у строки нет собственного drawable — это стандартный `Pressable` в `FlatList`; см. риск в [screens/search.md](../screens/search.md).

### Что строка владеет сама (общее для всех вариантов)

- **Кэш-состояние приходит сверху пропсом `cacheState`** (`TrackCacheState`: `isCached`, `isDownloading`, `isQueued`, `isSermonCachingEnabled`, `progressValue`, `visualState`, `isCacheDisabled`, `toggleCache`). Поле `isSermonCachingEnabled` — глобальная настройка «Кеширование проповедей»: по нему строка сама решает, рисовать ли индикатор кэша (`PlayingStatusOrChacheIcon`) и показывать ли кэш-пункт меню (`TracksListItemContextMenu`) — без прямого чтения `sermonCachingEnabledAtom`. Хук `useTrackItemCache`, который вычисляет состояние, живёт в соседней сущности `entities/offline-cache`; базовая строка остаётся «глупой» и не импортирует `entities/offline-cache`/`entities/player` (top-down inversion). Обёртка вызывает хук и передаёт результат вниз.
- **Индикатор кэша/очереди/облака** — `PlayingStatusOrChacheIcon` по `visualState` из `resolveCacheState` (`playing → downloading → cached → queued → cloud`).
- **Прогресс-бар скачивания** — поверх обложки при `isDownloading`.
- **Контекст-меню** — `TracksListItemContextMenu` (раскладка — `buildTrackMenuLayout`, `trackMenuLayout.ts`): сверху — **сетка primary-плиток** ровно в порядке «Добавить · Избранное · Поделиться» (до 3: «Добавить» из секционного действия add-to-playlist с `primaryLabel`, «Избранное» из ведущего действия с `primaryLabel`, «Поделиться» при наличии `shareSermon` — открывает `SermonShareModal`, см. [player.md](./player.md) → «Поделиться проповедью»). Кэш-действие офлайна плиткой не бывает — оно всегда строка во всех состояниях: `cloud` — «Добавить в офлайн», `cached` — «Удалить из офлайн», `downloading` — «Остановить добавление в офлайн», `queued` — «Убрать из очереди». Ниже — строки по группам с инсетными разделителями: секции `menuActions` (`section: 'playlist'` — «Удалить из плейлиста», `section: 'history'` — история), затем кэш-строка; ведущие действия без `primaryLabel` — строки перед секциями; переполнение сетки сверх трёх плиток остаётся строкой в своей секции. Последней строкой (после всех групп, только при наличии `shareSermon`-снапшота проповеди) идёт «Подробнее» с иконкой `information-circle-outline`: нажатие закрывает меню и открывает `SermonDetailsModal` (`shared/ui/sermon-details-modal`) с информацией о проповеди без запуска воспроизведения — описание, проповедник (`artist`), писание (`formatSermonReference` через `entities/sermon/@x/track-list`) и длительность (`formatDurationText`); полезную нагрузку строит `buildSermonDetails` (`sermonDetails.ts`), а `shareSermon` типизирован как `SermonShape` (см. [menus.md](./menus.md) → «„Подробнее“ в меню строки»). `iconFamily` (`'ionicons'` по умолчанию | `'material-community'`) выбирает семейство иконки: MCI-глифы (например `playlist-remove`) рендерятся тем же размером и цветом. Якорь меню измеряется **viewport-координатами** через `measureInWindow()` (не `measure()`): меню рендерится в viewport-fixed `Modal`-портале, а `measure()` на web отдаёт page-координаты со сдвигом на скролл — на прокрученной странице меню улетало бы. Подробнее — [web.md](./web.md) → «Позиционирование меню (дропдауны) на web».
- **Подсветка играющего** — заголовок/обложка primary + `AnimatedSoundBars` при `isAudioPlaying` (в варианте `playlist` — цвета палитры, см. ниже).
- **Сердечко «в избранном» (только дефолтный вариант)** — `FavoriteSermonButton` (`src/entities/track-list/ui/FavoriteSermonButton.tsx`) слева от «⋯»: `Ionicons heart` цвета `primary`, когда проповедь в «Избранном», `heart-outline` цвета `textMuted` — когда нет; `accessibilityLabel` — «Убрать из избранного» / «Добавить в избранное». Состояние и переключение даёт `useFavoriteSermon` из `entities/playlist` через `@x`-точку (`entities/playlist/@x/track-list`): клик пишет снапшот проповеди в локальный плейлист «Избранные» тем же `togglePlaylistSermon`, что и модалка добавления, без промежуточной модалки и подтверждений. Рендерится только при переданном пропсе `sermon`.

### Вариант `playlist`

Экран плейлиста передаёт `variant='playlist'` и `textColor` из палитры обложки; все остальные потребители остаются на `default` без изменений. Отличия варианта:

- обложка — скругление `RADIUSES.low / 2` (4) вместо `RADIUSES.low` (8);
- заголовок — `FONT_SIZES.lg` (18) обычным начертанием (`'400'`), одна строка с `ellipsizeMode='tail'`, вместо `MovingText` (marquee выключен); заголовок играющего трека остаётся `textColor` палитры (не `theme.primary`) — состояние «играет» показывает бейдж;
- подпись — тот же `FONT_SIZES.base`, цвет `withAlpha(textColor, 0.65)`; завершённая — `withAlpha(textColor, 0.6)`;
- «⋯» — иконка 26 вместо 20, тач-таргет по-прежнему ≥ `MIN_TOUCH_TARGET` (его задаёт `IconButton`); в закрытом состоянии иконка красится в `textColor` палитры (проп строки), при открытом меню — в `theme.primary`, строка без заливки; дефолтный вариант держит `theme.textMuted` в закрытом и `theme.primary` в открытом состоянии;
- бейдж «играет/кэш» — при переданном `backgroundColor` инвертируется от палитры: плашка `textColor`, глиф (`play`/`cloud`/`clock`) и столбики `AnimatedSoundBars` — `backgroundColor` (тот же контраст, что у play-пилюли); без `backgroundColor` остаётся `theme.primary`/белым (и чёрной плашкой кэша), как в дефолтном варианте;
- полоса прогресса прослушивания (`ProgressBar`) получает `color=textColor`: заливка — чистый цвет палитры, дорожка — `withAlpha(textColor, 0.3)`; дефолтный вариант оставляет `theme.primary`/`theme.textMuted`;
- сердечка в строке нет: избранное приходит плиткой `«Избранное»` primary-сетки (`leadingMenuActions` с `primaryLabel`) и строится на том же `useFavoriteSermon`.

### Web-специфика: строка-ссылка и кнопка меню (три точки)

На web react-native-web рендерит `accessibilityRole='link'` как `<div role="link" tabindex=0>` (без `<a>`-тега): строка получает Vimium-подсказки, Enter активирует (пресс синтезирует патч react-native-web — см. [tv-navigation.md](./tv-navigation.md) → «Патч Enter»), Space скроллит — семантика ссылки. Кнопка меню (три точки) — настоящий `<button>`: строка и кнопка используют `PressableButton` из `shared/ui/pressable-button` (role по умолчанию `button`), строка передаёт `accessibilityRole={ROW_ACCESSIBILITY_ROLE}` (`link` на web, `button` на нативе). На нативе строка и кнопка остаются `button`. **Не вкладывать кнопки друг в друга на web**: `<button>` внутри `<div role="link">` валиден, но `<button>` внутри `<button>` (или внутри другого элемента с role=button/link) — невалидный HTML и React-ошибка «`<button>` cannot be a descendant of `<button>`». Тот же контейнерный паттерн (`ROW_ACCESSIBILITY_ROLE`) применён к ряду мини-плеера (`widgets/expandable-player/ui/ExpandablePlayer/MiniPlayer.tsx`), который содержит внутреннюю кнопку play/pause.

### Фокус клавиатуры / TV (`ListFocusGate`)

Строка принимает необязательный проп `listFocus?: ListFocusGate` (`shared/lib/list-navigation`) и ничего не решает про фокус сама — это контракт между списком и строкой:

- `highlighted` — строка является roved-элементом и ввод идёт с клавиатуры/D-pad (на web клик мышью тинт не рисует): рисуется подсветка фокуса — absolute-оверлей `ListRowShell` с `left/right = gutter` и `withAlpha(theme.primary, 0.12)`; у `ListItemBase` — `focused`. На Android D-pad это же флаг даёт строке право на клавишу `MENU` пульта: `useTVMenuKey` (`shared/lib/tv`) в `useTrackListItemMenu` открывает её контекст-меню тем же хендлером, что и долгое нажатие (см. [tv-navigation.md](./tv-navigation.md) → «Android D-pad и TV»).
- `tabIndex` / `menuTabIndex` — roving tab-stop строки и её «⋯»; только roved-элемент имеет `0`, остальные `-1`. Списки передают `menuTabIndex` отдельно, потому что меню — самостоятельный стоп ленты.
- `rowRef` / `menuRef` — web: DOM-узлы для реального `.focus()` вслед за rove.
- `native` — Android D-pad: `focusable` (включён только после входа в список), `hasTVPreferredFocus` (одноразовый запрос входа), явные маршруты `nextFocusUp`/`Down`/`Left`/`Right` (плоская лента `row → ⋯ → next row` по тегам смонтированных стопов) и `onFocus` (запись фактического ordinal).
- `nativeMenu` — то же для «⋯», со своим `onFocus`; его focus-событие останавливает всплытие к строке, чтобы ordinal меню не перетирался.
- `onFocus`/`onBlur` — модельные колбэки строки.

`undefined` вместо гейта означает «платформенный дефолт»: на iOS гейт не создаётся вовсе, на нативе без D-pad-гейта строка не получает focus-пропов. Строка не импортирует модель списка — гейт ей передаёт обёртка (`PlaylistTrackItem` через `PlaylistRowFocusContext`, `PlaylistInlineRow`, `ListItemBase`); клавишу `MENU` пульта строка слушает сама через `highlighted` и общий TV-хук. Полный контракт и платформенные гейты — [tv-navigation.md](./tv-navigation.md).

### FSD-правило

`entities/track-list` — «глупая» сущность: она **не импортирует** другие сущности, владеющие состоянием (`entities/offline-cache`, `entities/player`, `entities/listening-history`), ни `features/*`. Наружу она принимает уже посчитанное состояние (`cacheState`), колбэки (`onPress`) и данные (`title`/`artwork`/`progress`/`sermon`/`menuActions`). Кэш-состояние считает `useTrackItemCache` из `entities/offline-cache`, который вызывают обёртки соседних слоёв (`pages`/`widgets`/`features`) — легальное направление вниз.

**Единственное исключение — сердечко избранного.** `FavoriteSermonButton` берёт `useFavoriteSermon` из `entities/playlist` через `@x`-точку `entities/playlist/@x/track-list`: это не состояние списка, а доменное действие над локальным плейлистом «Избранные», и строка получает его готовым хуком, не зная о хранилище плейлистов.

**Dependency inversion для онбординга.** Туру нужно подсветить пункты меню строки и открыть/закрыть её дропдаун, но сущность не может импортировать `features/onboarding`. Вместо этого строка отдаёт page-слою четыре generic-пропа: `renderMenuItem` (page оборачивает каждую строку дропдауна в `OnboardingTarget`, если у пункта есть `onboardingTargetId`), `renderPrimaryAction` (то же для плиток primary-сетки по `action.onboardingTargetId` — так подсвечиваются плитки «Добавить» и «Избранное», `onboardingTargetId` действия копируется в плитку при промоушене), `bindMenuOpener` (page получает `{ open, close }` и регистрирует tour-действия `open-playlist-row-menu` / `press-row-menu-add`) и `cacheActionOnboardingTargetIds` (page задаёт `{ add, remove }` — встроенное кэш-действие-строка получает соответствующий `onboardingTargetId` по своему состоянию: `add`, пока строка не в кэше, `remove`, когда в кэше). `onboardingTargetId` — обычное строковое поле пункта меню (`MenuActionItem`) и плитки (`MenuPrimaryActionItem`), тоже без импортов фичи. Потребитель — `pages/playlist` (`usePlaylistItemRenderer`, `usePlaylistRowMenuTourActions`); см. [onboarding.md](./onboarding.md) → «Подготовка шага».

## Паттерн тонкой обёртки

Каждое место имеет свою обёртку, которая только мапит данные → пропсы базы:

| Обёртка | Файл | Что делает |
| --- | --- | --- |
| `HistoryRow` | `src/pages/history/ui/HistoryRow.tsx` | `getEntrySermon` → данные; `cacheState` через `useTrackItemCache`; прогресс из entry (`positionMs/durationMs`); меню `buildHistoryMenuActions`; сабтайтл `formatRelativeDate`; press делегируется на экран (`onPress(entry)` → `usePlaybackChoice`). |
| `OfflineRow` | `src/pages/offline/ui/OfflineRow.tsx` | `OfflineSermonItem` → данные; `cacheState` через `useTrackItemCache`; `isPlaying` по `currentAudioAtom`; прогресс `useHistoryProgress(sermon.id)`; press делегируется на экран (`onPress(item)` → `usePlaybackChoice`). |
| `PlaylistTrackItem` | `src/pages/playlist/ui/PlaylistTrackItem.tsx` | Проброс из `PlaylistScreen`; `cacheState` через `useTrackItemCache` (внешний `cacheTrigger` — от батч-скачивания плейлиста); `isPlaying` по `currentAudioId`; прогресс из `progressMap`; `variant='playlist'` + `textColor` палитры; избранное — первым пунктом меню через `useFavoriteMenuAction`. |
| `PlaylistSheetRow` | `src/widgets/expandable-player/ui/PlaylistBottomSheet/PlaylistSheetRow.tsx` | Проброс из `PlaylistInlineRow` (инлайн-список очереди); `cacheState` через `useTrackItemCache`; прогресс `useHistoryProgress(id)`; меню `useSheetMenuActions`. |
| `SermonSearchRow` | `src/features/sermon-search/ui/SermonSearchRow.tsx` | `SermonData` → данные; `cacheState` через `useTrackItemCache`; сабтайтл `artist • книга глава:стихи`; меню `buildHistoryMenuActions`. |

Обёртки не дублируют меню-инфраструктуру и скелетоны; кэш-состояние считает общий хук `useTrackItemCache` (`entities/offline-cache`), который каждая обёртка вызывает и передаёт в строку пропсом `cacheState`.

**Снапшот для сердечка.** Пропс `sermon` передают все списки проповедей: `HistoryRow` (`getEntrySermon`), `OfflineRow` (`OfflineSermonItem.sermon`), `PlaylistTrackItem` (`TracksListData.sermon`), `PlaylistSheetRow` (`TrackListItemData.sermon`) и `SearchResultsRow` (страница поиска: выдача и «Недавние поиски»). Где снапшота нет (id-only записи), сердечко не рендерится. На экране плейлиста сердечка в строке нет: плитка избранного «Избранное» первой строки оборачивается в `OnboardingTarget` через `renderPrimaryAction` (цель `playlist.row-favorite`, см. [onboarding.md](./onboarding.md)); саму плитку собирает `useFavoriteMenuAction` на том же `useFavoriteSermon` (длинная подпись «Добавить в избранное» / «Удалить из избранного» остаётся в `text` пункта, плитка показывает `primaryLabel: 'Избранное'`).

## Скелетоны

Скелетоны доступны через **composition API** как свойства компонентов. Из барреля экспортируется только самостоятельный список-скелетон `TracksListSkeleton` (для экранов без отдельного компонента списка и для прикрепления к компоненту списка):

Все скелетоны (`TracksListItemSkeleton` из `entities/track-list`, `MarqueeTextSkeleton`, `SliderItemSkeleton`, `SliderSkeleton` из `shared/ui`) пульсируют через общий хук `useSkeletonPulse` (`src/shared/ui/skeleton/useSkeletonPulse.ts`): opacity 0.5↔1 за ~700ms (withRepeat + withTiming, cancelAnimation при размонтировании), результат — `pulseStyle`, который прикладывается к `Animated.View` скелетона.

- `TracksListItem.Skeleton` — одна пульсирующая плоская строка без заливки-карточки (обложка + две полосы текста), повторяет геометрию реальной строки (`TRACK_LIST_ITEM_SIZES`: full-bleed контейнер с content inset `gutter + 12`), пульс opacity 0.5↔1 ~700ms. Роу-скелетон доступен только как свойство строки. Скелетоны принимают тот же необязательный `rowGutter` (по умолчанию 12), поэтому поисковый скелетон в широкой раскладке выровнен со строками с gutter 24. Стиль потребителя прикладывается **первым**, базовый стиль строки и её content inset — последними: так же, как у `TracksListItemBase`, базовый `paddingHorizontal` побеждает, а скелетон остаётся выровнен с реальными строками.
- `TracksListSkeleton` — стек из N строк с разделителями. Пропсы: `rowCount` (по умолчанию 6), `showDividers` (по умолчанию true). Список-скелетон прикрепляется к **компоненту списка**, когда такой существует (канон Composition API — `Slider.Skeleton`); если отдельного компонента списка нет (экран или виджет рендерит инлайн-`FlatList`), он импортируется напрямую из барреля — так делают `HistorySkeleton`, `SearchResultsSkeleton`, `PreacherSermonsSkeleton` и офлайн-экран.

```tsx
// Экран с инлайн-списком (нет отдельного компонента списка):
import { TracksListSkeleton } from 'entities/track-list'

<TracksListSkeleton />
```

Потребители: `OfflineScreen` и `HistoryScreen` (6 строк), `SearchResultsSkeleton` и `PreacherSermonsSkeleton` (6 строк с разделителями — скелетон повторяет реальные строки поиска/проповедника).

### Конвенция «элемент + скелетон»

Пара компонента и её скелетона живёт рядом: `element/element.tsx` + `element/elementSkeleton.tsx`. Скелетон **не** реэкспортируется из барреля слайса сам по себе, а прикрепляется к родительскому элементу как свойство (`Element.Skeleton = ElementSkeleton`). Это стандарт проекта: так же устроены `Slider.Skeleton`, `SliderItem.Skeleton`, `SliderItemText.Skeleton`, `MarqueeText.Skeleton` (канон — [`conventions.md`](../conventions.md) → «Скелетоны — только через Composition API»).

Правило размещения скелетонов списка треков:

- **Роу-скелетон** — всегда свойство элемента строки: `TracksListItem.Skeleton`.
- **Список-скелетон** — свойство **компонента списка**, когда такой есть (канон `Slider.Skeleton`). Если отдельного компонента списка нет (экран рендерит инлайн-`FlatList`), список-скелетон импортируется напрямую из барреля: `TracksListSkeleton` (`OfflineScreen`, `HistoryScreen`, поиск, проповедник).

## Связанные документы

- [features/audio-cache.md](./audio-cache.md) — очередь скачивания, `playlistDownloadProgressAtom`, `resolveCacheState`, `useTrackItemCache` (`entities/offline-cache`).
- [features/listening-history.md](./listening-history.md) — `useHistoryProgress`, `buildHistoryMenuActions`.
- [screens/playlist.md](../screens/playlist.md), [screens/history.md](../screens/history.md), [screens/offline.md](../screens/offline.md).