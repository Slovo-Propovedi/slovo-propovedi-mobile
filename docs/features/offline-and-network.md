# Офлайн и сеть

**Слой:** `shared/lib/network`, `shared/model/network`, `entities/section`, `entities/offline-cache`, `widgets/network-status`
**Статус:** готов

## Мониторинг сети

- `subscribeToNetwork` (`src/shared/lib/network/networkSubscription.ts`) — подписка на `@react-native-community/netinfo`; на каждое изменение пишет `isOnlineAtom` (`src/shared/model/network.ts`) через экшен `setOnlineStatus(ctx, isNetInfoOnline(state))`. Прямая запись в `isOnlineAtom` из внешних модулей не используется — единственная точка входа. Вызывается модульно в `app/_RootLayout.tsx`.
- `NetworkBanner` (`src/widgets/network-status/ui/NetworkBanner.tsx`) — пилюля «Офлайн» поверх экрана (кнопка с видимым текстом «Офлайн», в тестах ищется по `getByRole('button', { name: /Офлайн/ })`); появляется при `!isOnline`, анимация разворота — `useNetworkIslandAnimation.ts`. При возврате онлайн скрывается.

### Семантика `isOnlineAtom` (Issue #109 follow-up)

`isOnlineAtom` отражает **реальную достижимость интернета**, а не только поднятый сетевой интерфейс. Сигнал — helper `isNetInfoOnline(state)` (`src/shared/lib/network/isNetInfoOnline.ts`):

```
isInternetReachable ?? isConnected
```

- `isInternetReachable` — результат reachability-проверки NetInfo (реальный доступ в интернет). Пока он `false`, Wi-Fi «без интернета» (подключён к роутеру, но наружу нет) считается **офлайном**: `NetworkBanner` показывается, офлайн-guard'ы (`guardOfflinePlayback`, дизейбл «добавить в офлайн») блокируют сетевые действия, `useOfflineRetry` не перезапрашивает.
- `isInternetReachable === null` (в первом эмите — `undefined`) — значение ещё неизвестно: transient-окно до первого reachability-проба. На web NetInfo **резолвит** reachability: JS-слой после mount'а делает пробу и пере-эмитит boolean (первое состояние — `undefined`, не `null`). В этом окне фолбэк на `isConnected` сохраняет прежнее поведение: web и холодный старт считаются онлайн по интерфейсу.
- `waitForOnline` использует **тот же** сигнал (`isNetInfoOnline`), поэтому retry-цикл кэша ждёт честного возврата интернета, а не просто поднятия интерфейса — это чинит «сожжённые» попытки скачивания на Wi-Fi-без-интернета.
- **Записанное решение (false-negative trade-off):** если сеть блокирует reachability-пробу (captive portals, некоторые корпоративные/VPN/цензурирующие сети), `isInternetReachable=false` при реально работающем трафике — приложение тогда показывает `NetworkBanner`, блокирует незакэшированное воспроизведение, дизейблит «добавить в офлайн» и пропускает проверки обновлений. Это осознанно: прежнее поведение на `isConnected` — баг #109.

## Доступность сервера

`src/shared/model/network.ts`:

- `serverUnreachableAtom` — сервер не ответил;
- `reportServerUnreachable(ctx)` — устанавливает флаг (только один раз за «эпизод» сбоя, авто-сброс через 4с);
- `reportServerReachable(ctx)` — сбрасывает флаг.

`ServerErrorToast` (`src/widgets/network-status/ui/ServerErrorToast.tsx`) — тост «Сервер недоступен», виден когда `isOnline && serverUnreachable`.

**Интеграция с Axios** — `src/shared/api/axiosInstance.ts`:

- response-interceptor: успех → `reportServerReachable(ctx)`; сетевая ошибка (нет `error.response`) → `reportServerUnreachable(ctx)`.
- Дополнительно: request-interceptor добавляет `Bearer`-токен, 401 → `performTokenRefresh` → повтор запроса; токены очищаются только при ответе `/auth/refresh` с 401/403, а сетевая ошибка refresh токены сохраняет для следующей попытки.

## Ожидание сети

`waitForOnline(timeoutMs)` (`src/shared/lib/network/waitForOnline.ts`) — асинхронное ограниченное ожидание подключения: сразу (без начальной задержки) опрашивает `NetInfo.fetch()`, при офлайне повторяет опрос раз в секунду; резолвится `true` при первом же «онлайн»-ответе или `false`, если истёк `timeoutMs`. Онлайн определяется через `isNetInfoOnline` — **реальную достижимость интернета** (`isInternetReachable ?? isConnected`), а не только поднятый интерфейс: Wi-Fi без интернета продолжает опрашиваться до честного возврата сети. Используется:

- в retry-цикле скачивания кэша (`src/entities/offline-cache/lib/cacheDownloader.ts`) — ожидание сети до 60с перед каждой повторной попыткой;
- в скачивании плейлиста (`src/pages/playlist/lib/runPlaylistCaching.ts`) — проверка перед каждым треком; если сеть не вернулась за 60с, весь прогон прерывается ошибкой «Нет подключения к интернету».

## Офлайн-повтор запроса

`useOfflineRetry` (`src/shared/lib/network/useOfflineRetry.ts`) — перезапрос данных при возврате онлайн, при выходе приложения в foreground и по фиксированному интервалу (5с без кэша / 30с с кэшем — `src/shared/lib/network/constants.ts`). Принимает `fetchFn`, `hasCachedData`, `isLoading`, `needsRetry`.

## Кэш секций

`src/entities/section/lib/sections-cache/` — `getCachedSections` / `setCachedSections`, ключ `CACHED_SECTIONS` (`src/entities/section/lib/sections-cache/cacheKey.ts`).

Поток `fetchAllSections` (`src/entities/section/lib/fetchAllSections.ts`, вызывается экраном «Слушать») — **stale-while-revalidate**:

1. сначала читается кэш (`getCachedSections`). Непустой кэш **мгновенно** коммитится в атомы (секции + `sectionDataSourceAtom = 'cache'` + `isLoadingSectionsAtom = false`) — экран показывает контент без скелетона. Флаг загрузки включается только когда кэша нет (честный холодный старт).
2. затем **всегда** идёт сетевой запрос `sectionsApi.getSections().sectionControllerFindAll()`; успешный непустой ответ перезаписывает атомы (`'network'`) и кэш (`setCachedSections`, fire-and-forget).
3. **guard пустого ответа**: если сеть вернула пустой список, а кэш был непустым — атомы не трогаются (на экране остаётся кэш, `dataSource = 'cache'`), а кэш не затирается пустотой (не мигаем пустым состоянием).
4. при сетевой ошибке: если кэш был — он остаётся на экране; если кэша не было — прежнее поведение (пустой список, `dataSource = 'unknown'`, `isLoadingSectionsAtom = false`).
5. **latest-wins guard**: module-scoped счётчик `requestId` — медленный устаревший ответ не перезапишет более свежий (гонка mount-эффекта и `useOfflineRetry`); проверка после каждого `await`.

При старте приложения `hydrateCachedSections` (`src/entities/section/lib/hydrateCachedSections.ts`, вызывается в `app/_layout.tsx` рядом с `loadHistoryAction`) читает кэш и коммитит его в атомы, если он непустой — таб «Слушать» не мигает скелетоном на тёплом старте. Коммит атомарен (read+write в одном `ctx.schedule`) и не затирает более свежий источник. Гидратация не заменяет сетевой запрос: при монтировании `DynamicSectionsSlider` ревалидирует секции всегда, когда источник не `'network'` (включая `'cache'`).

Тем же приёмом стартует кэш фича-флагов: `hydrateCachedFeatureFlags` (`src/entities/feature-flags/lib/hydrateCachedFlags.ts`) читает `cachedFeatureFlags` и коммитит карту в `featureFlagsAtom` до сетевого рефетча — гейтед-табы не мигают закрытыми на тёплом старте (см. [feature-flags.md](./feature-flags.md) → «Офлайн-режим и кеш»).

Источник фиксируется в `sectionDataSourceAtom` (`'cache' | 'network' | 'unknown'`). На главном экране `useOfflineRetry` (в `src/pages/listen/`) перезапрашивает, если последний ответ был не из сети.

### Механизм `useOfflineRetry`

`src/shared/lib/network/useOfflineRetry.ts` — использует refs (`fetchFnRef`, `needsRetryRef`, `isLoadingRef`) и `inflightRef` для защиты от дублирующих параллельных запросов. Три триггера:

1. возврат в **foreground** (`AppState` → `'active'`);
2. восстановление **connectivity** (`isOnline` стал `true`);
3. **polling** по интервалу (только в foreground): 5с (`RETRY_INTERVAL_NO_DATA_MS`) или 30с (`RETRY_INTERVAL_CACHED_MS`) в зависимости от `hasCachedData`.

## Кэш поиска проповедей

`src/features/sermon-search/lib/searchCache.ts` — `getCachedSearchResults` / `setCachedSearchResults`, ключи `cachedSermonSearch:q:<query>` + индекс `cachedSermonSearch:index` (`src/shared/config/cache-storage-keys.ts`). Ключ запроса нормализуется (`trim` + `toLowerCase`); пустые результаты не кэшируются; индекс хранит до 30 последних ключей (`{ key, bytes }`, oldest-first) и соблюдает бюджет `SEARCH_CACHE_BYTE_BUDGET` (1.5 MiB сериализованных данных): при переполнении по количеству или по бюджету самые старые удаляются (`AsyncStorage.multiRemove`). Бюджет нужен потому, что AsyncStorage-DB на устройстве жёстко ограничена 6 MiB, а один закэшированный запрос бывает ~600 KB — 30 записей по ключам съедали почти весь лимит и ломали запись несвязанных ключей (`SQLITE_FULL`). При повреждении индекса (`cachedSermonSearch:index` есть в raw, но zod-парсинг не удался) orphaned-ключи данных (`cachedSermonSearch:q:<query>`, а также legacy `<query>`) вычищаются через `getAllKeys` + `multiRemove` (с исключением свежего ключа `latestKey`), индекс сбрасывается в `[latestKey]` — свежий поиск сохраняется в кэш бесшовно. Если чистка упала (ошибка `getAllKeys`/`multiRemove`), индекс остаётся повреждённым — следующий вызов повторит попытку чистки (self-healing). Записи кэша (data + индекс) сериализуются через единую очередь — параллельные записи атомарны относительно orphan-чистки. При создании кэша однократно выполняется проактивная чистка ключей префикса, отсутствующих в валидном индексе (в т.ч. legacy-ключей прошлой схемы без `:q:`), а legacy-индекс `string[]` догидрации добивается по фактическим размерам значений и подрезается под бюджет — уже раздутые до предела устройства лечатся при первом запуске. Если запись кэша падает с `SQLITE_FULL`/`database or disk is full` (код 13), кэш освобождает место (половинный бюджет; без бюджета — все записи), повторяет запись один раз и при повторном провале тихо логирует `console.warn` — кэш остаётся оптимизацией и не роняет поиск. Общая параметризованная реализация — `createQueryCache` (`src/shared/lib/cache/createQueryCache.ts`), индекс/бюджет — `src/shared/lib/cache/queryCacheIndex.ts` и `pruneStaleKeys.ts`; обёртки JSON — `getCachedJson` / `setCachedJson` (`src/shared/lib/cache/`).

Поток страницы поиска (`usePagedSearch`, `src/pages/search/lib/usePagedSearch.ts`):

1. при активном запросе после дебаунса 400 мс страница **параллельно** грузит первые страницы обеих групп: проповеди (`sermonControllerFindAll({ search, take: 20 })`) и плейлисты (`playlistControllerFindAll({ search, page: 1, limit: 20 })`);
2. успешный ответ каждой ветки пишется в свой per-query кэш (fire-and-forget `setCachedSearchResults` / `setCachedPlaylistSearch`) — **только первая страница**; сетевые запросы и фолбэки — `src/features/sermon-search/lib/searchSources.ts`;
3. при сетевой ошибке каждой ветки первая страница читает её кэш; последующие страницы (курсор проповедей, номер страницы плейлистов) при ошибке возвращают пустой результат и в кэш не пишут;
4. защита от устаревших ответов — счётчик `requestId` внутри хука: смена запроса его инкрементирует, ответ старого запроса (включая медленное чтение кэша) не применяется; при закрытии поиска страница размонтируется вместе со счётчиком.

Выдача сводится на клиенте (см. [screens/search.md](../screens/search.md) → «Откуда данные»): плейлисты — совпадения сервера по названию/описанию, проповедники — уникальные `artist` накопленных страниц проповедей, содержащие запрос (`collectMatchingPreachers`, `src/features/sermon-search/lib/composeSearchResults.ts`). Отдельных запросов под эти группы нет, поэтому офлайн-восстановить можно только первую страницу проповедей и плейлистов.

`useOfflineRetry` для поиска **не** используется (нет UI-индикатора источника данных — см. `docs/debt.md`).

**Экран проповедника** (`usePreacherSermons`, `src/pages/preacher/lib/`) ходит в тот же `sermonControllerFindAll({ search: artist, take: 20, cursor? })`, но per-query кэш поиска **не** использует: первая страница при сетевой ошибке показывает пустое состояние («Проповедей пока нет»), дозагрузка — футер «Повторить загрузку»; офлайн-фолбэка у этого drill-down нет. Кэшировать `search=<artist>` намеренно не стали: выдача нужна только внутри экрана, а ключ совпал бы с обычным поисковым запросом и вытеснял бы его из лимита 30 записей.

## Кэш поиска плейлистов

`src/features/sermon-search/lib/playlistSearchCache.ts` — `getCachedPlaylistSearch` / `setCachedPlaylistSearch`, ключи `cachedPlaylistSearch:q:<query>` + индекс `cachedPlaylistSearch:index` (`src/shared/config/cache-storage-keys.ts`). Использует тот же параметризованный `createQueryCache` (`src/shared/lib/cache/createQueryCache.ts`), что и кэш проповедей: нормализация ключа (`trim` + `toLowerCase`), пустые результаты не кэшируются, индекс до 30 последних ключей (`{ key, bytes }`; byte-бюджет для плейлистов не задан) с само-лечением повреждённого индекса, сериализованная очередь записей. Zod-валидация при чтении через `playlistsArraySchema` (`playlistDataSchema[]`). При создании кэша однократно выполняется проактивная чистка ключей префикса, отсутствующих в валидном индексе (в т.ч. legacy-ключей прошлой схемы без `:q:`). `useOfflineRetry` не используется (ветка живёт в той же сессии, что и поиск проповедей).

## Кэш подсказок поиска

`src/features/sermon-search/lib/distinctValuesCache.ts` — `getCachedDistinctValues` / `setCachedDistinctValues` над ключом `cachedDistinctValues` (`CACHED_DISTINCT_VALUES` в `src/shared/config/cache-storage-keys.ts`) с zod-схемой `distinctValuesSchema` (`{ artists: string[], books: string[] }`); невалидный кэш на чтении трактуется как отсутствующий. Универсальные обёртки — `src/shared/lib/cache/` (`getCachedJson` / `setCachedJson`).

Поток `fetchDistinctValues` (`src/features/sermon-search/model-distinctValues.ts`):

1. однократный запрос `sermonsApi.getSermons().sermonControllerGetDistinctValues()` при открытии поиска (повторные сессии не перезапрашивают: guard `distinctValuesAtom !== null` + in-flight guard + `requestId` от stale-ответов);
2. успешный сетевой ответ пишется в кэш (fire-and-forget `setCachedDistinctValues`);
3. при сетевой ошибке — чтение кэша (`getCachedDistinctValues`); кэша нет — подсказки тихо не показываются (ошибки логируются `console.error` и не ломают существующий поиск).

`useOfflineRetry` для подсказок **не** используется (однократная загрузка на сессию поиска).

## Кэш аудио

Офлайн-прослушивание обеспечивает кэш аудио — [audio-cache.md](./audio-cache.md). При старте трека `AudioLoader` сначала берёт закэшированный файл, иначе стартует фоновое кэширование. С экрана «Офлайн» воспроизведение стартует через выбор контекста (плейлист или вся скачанная коллекция) — `features/playback-choice`, см. [playback-choice.md](./playback-choice.md); кандидаты собираются локально, сеть для выбора не нужна.

На web отдельного «частичного файла» нет: его эквивалент — **незакоммиченный** entry в Cache Storage (скачивание, прерванное cancel/kill до коммита в манифест). `deletePartialFile` (`src/entities/offline-cache/lib/partialFile.web.ts`) удаляет только заведомо частичные записи: он пропускает закоммиченный (финальный) кэш **и** запись, чей `cache.put` завершился в этой сессии, даже если коммит в манифест упал (`wasDownloadCompleted`, `webCacheApi.ts`) — это полные данные, их не трогаем, остальное согласует orphan-sweep. Нативный `deletePartialFile` удаляет `.cache.mp3`. Вызов общий (`cacheAudioWithProgress.ts`), без `Platform`-гейта. Web-плеер понижает `AbortError` из `audio.play()` (отменённый сменой источника) до `console.warn` без диалога — `src/entities/player/lib/PlayerService/web/audioHandlers.ts`.

## Офлайн-guard при воспроизведении (Issue #81)

Общий guard `guardOfflinePlayback(audioUrl, isOnline)` (`src/entities/player/lib/playOfflineGuard.ts`) проверяет сеть и кэш перед стартом воспроизведения:

- **офлайн + трек не закэширован** → вместо попытки воспроизведения (которая раньше падала с глобальной ошибкой «Ошибка при воспроизведении аудио / The media resource … was not suitable») показывается информационная модалка `showInfo(OFFLINE_PLAYBACK_MESSAGE)` (в стиле `ConfirmDialog`, без иконки, заголовок «Информация» по умолчанию) с текстом «Невозможно воспроизвести незакешированную проповедь без интернета», и воспроизведение блокируется (guard вернул `true`);
- **офлайн + трек закэширован** → воспроизведение из кэша идёт нормально;
- **офлайн + трек не закэширован, но частично пробуферизирован в этой сессии** (toggle-play и web media-session) → воспроизведение разрешено: слушатель дослушивает буферизованную часть, при исчерпании буфера срабатывает штатная обработка столла;
- **онлайн** → поток без изменений.

Guard покрывает все пути старта воспроизведения:

1. **Тап на трек** — `usePlayNewSermon` (`src/entities/player/lib/usePlaySermon.ts`): при блокировке `currentAudio`/`currentPlaylist` не задаются, `replaceAudio`/`play` не вызываются, полноэкранный плеер не открывается.
2. **Toggle-play (пауза → play)** — единый хук `useGuardedTogglePlay` (`src/entities/player/lib/useGuardedTogglePlay.ts`): при блокировке `play()` не вызывается, плеер остаётся на паузе. Пауза (play → pause) guard'ом не блокируется. При разрешённом resume `resumeAfterPause` меняет источник на закэшированный `file://`, когда он доступен (Issue #107) — это же лечит офлайн+cached resume от устаревшего серверного URI. Хук используется всеми play/pause-кнопками: полноэкранный плеер (`useFullscreenHandlers`), мини-плеер (`ExpandablePlayer`) и кнопка play в `PlayerControls`.
3. **Next/Prev переключение трека** — `usePlayerToggleTrack` (`src/entities/player/ui/PlayerControls/usePlayerToggleTrack.ts`) вызывает guard перед `executeTrackSwitch` (когда у целевого трека есть `audioUrl`): при блокировке переключение не происходит, wrap-уведомление не показывается.
4. **Web media-session play** — play-хендлер `webMediaSession.ts` вызывает guard при паузе (когда `currentAudio.audioUrl` существует): при блокировке `play()` не вызывается.
5. **Нативный авто-переход по окончании трека** — guard'ом не покрыт: очередь `AudioPlaylist` переключает треки нативно, а источник каждого трека — завершённый кэш или сетевой URL (`resolveQueueSource`), частичные загрузки в очередь не попадают. JS догоняет переключение событием `trackChanged`: `TrackAutoAdvanceService.handleTrackChanged` (`src/entities/player/lib/PlayerService/native/TrackAutoAdvanceService/TrackAutoAdvanceService.ts`) вызывает `switchNativeTrack`, который сверяет хранимый трек с движком (`playlistEngine.getTrackAt`) и обновляет `currentAudio`, историю, прогресс и lock-screen-метаданные; конец очереди обрабатывает `handleQueueEnd` — завершает историю последнего трека и ставит очередь на паузу. Офлайн-переход на незакэшированный трек не блокируется, а упирается в штатную обработку столла (Issue #109).

Guard проверяет `isOnlineAtom` (NetInfo) и `audioCacheService.isCached(audioUrl)` (с молчаливым `catch(() => false)` — сбой проверки кэша трактуется как «не закэшировано»). Работает на обеих платформах.

## Офлайн: UI добавления в кеш дизейблится

При `!isOnline` все действия «добавить в офлайн» недоступны (требуют интернета), а «удалить из офлайн» работает офлайн:

- «Добавить все в офлайн» на экране плейлиста — `usePlaylistOfflineMenu` (`src/pages/playlist/lib/usePlaylistOfflineMenu.ts`): `isAddAllToOfflineDisabled` включает `!isOnline`;
- плитка «В офлайн» (кэш-действие) в контекстном меню строки трека — `useTrackItemCache.isCacheDisabled` (`src/entities/offline-cache/ui/useTrackItemCache.ts`) + no-op guard в `toggleCache`;
- «Добавить в офлайн» в меню полноэкранного плеера — `PlayerMenuItems.isCacheDisabled` (`src/widgets/expandable-player/ui/PlayerMenu/PlayerMenuItems.tsx`).

Подробнее — [audio-cache.md](./audio-cache.md) → «Офлайн: добавление в офлайн недоступно».

## Поток: offline ↔ online

- **Offline:** `NetInfo` → `isOnlineAtom = false` → показывается `NetworkBanner`; API-вызовы падают с сетевой ошибкой → `reportServerUnreachable` → `ServerErrorToast`; `fetchAllSections` показывает кэш секций; поиск проповедей показывает per-query кэш (`cachedSermonSearch:q:<query>`), если он есть; подсказки поиска берутся из кэша `cachedDistinctValues`, если он есть (иначе скрываются); аудио играет из кэша, а **частично скачанный трек** (сохранённый `.cache.mp3` после обрыва закачки) тоже играбелен офлайн — слушатель слушает/перематывает скачанную часть (см. [audio-cache.md](./audio-cache.md) → «Офлайн-воспроизведение частично скачанного трека»). На web Service Worker при `navigator.onLine === false` отвечает `504 Offline` на аудио-запрос, который не удалось отдать из кэша, вместо зависшего `fetch` — плеер получает ошибку/столл, а не вечную буферизацию (см. [web.md](./web.md) → «Service Worker»). Если стрим оборвался посреди закачки, прогресс-бары плеера продолжают показывать замороженный объём буферизации (`bufferedProgressStateAtom`, Issue #109 follow-up), а зависший офлайн трек автоматически возобновится при возврате сети (`isStalledOfflineAtom`).
- **Online:** `isOnlineAtom = true` → баннер скрывается; `useOfflineRetry` немедленно перезапрашивает данные; успешные ответы → `reportServerReachable`; поиск пишет свежие результаты в кэш; `reconnectRecovery` (Issue #109) пере-ставит фоновое кэширование текущего трека и «вылечит» стрим — пере-постановка переживает закачку, которая осела с ошибкой уже после reconnect-ребра (см. [audio-cache.md](./audio-cache.md) → «Возобновление после восстановления сети»).

### Различие баннера и тоста

- `NetworkBanner` — состояние **интернета** (`isOnlineAtom`, NetInfo). Показывается, когда устройство офлайн.
- `ServerErrorToast` — состояние **сервера** (`serverUnreachableAtom`). Показывается, когда интернет есть, но сервер не ответил. `reportServerUnreachable` не срабатывает при `!isOnline`, чтобы не дублировать баннер.

### Экраны и widgets

- `widgets/network-status` — `NetworkBanner`, `ServerErrorToast`, `useNetworkIslandAnimation` (анимация пилюли). Экспорт — `src/widgets/network-status/index.ts`.
- Оба виджета рендерятся в корневом стеке `app/_RootLayout.tsx` поверх навигации и не перекрывают контент (position: absolute, zIndex 100).
- Внешние зависимости: `@react-native-community/netinfo` (мониторинг), `expo-file-system` + `entities/offline-cache` (офлайн-аудио).

### Константы повторов

`src/shared/lib/network/constants.ts`:

- `RETRY_INTERVAL_NO_DATA_MS = 5_000` — повтор каждые 5с, если кэша нет (нужны свежие данные);
- `RETRY_INTERVAL_CACHED_MS = 30_000` — повтор каждые 30с, если показывается кэш (меньше нагрузки).

## Связанные документы

- [state.md](./state.md) — атомы сети (`isOnlineAtom`, `serverUnreachableAtom`)
- [audio-cache.md](./audio-cache.md) — кэш аудио
- [storage.md](../contracts/storage.md) — ключи `cachedSections`, `cachedFeatureFlags` и `cachedSermonSearch:q:*`
- [../screens/listen.md](../screens/listen.md) — офлайн-состояние главного экрана
