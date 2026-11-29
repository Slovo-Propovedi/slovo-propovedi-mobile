# inset-sync + per-orientation insets cache (гибрид паддингов)

**Слой:** нативный модуль `modules/inset-sync` + обёртка `src/shared/ui/inset-sync` + JS-кэш `src/shared/ui/layout/lib/insetsCache*` + корни экранов
**Статус:** prototype — механика «обёртка владеет Yoga-паддингом + нативный сдвиг детей» возвращена с полной телеметрией; предыдущий bridge-only раунд ниже ещё не переписан под неё

## Статус прототипа (child-shift round 2)

В рабочем дереве снова включена механика из `660771e`: `InsetSyncView` — единственный владелец
Yoga-паддинга, экраны больше не паддят себя, а `ChildShifter` двигает direct-children на дельту
инсетов до JS-коммита. Механика **под тестом** — она воспроизводит десинк с устройства, поэтому
в неё добавлена телеметрия: Kotlin пишет `[SHIFT]`-строки под тегом `INSETSYNC` при
`debugLogging` (reference/applied/target/increment, кадры детей до и после сдвига, каждый
`onLayout`, `hasReference` в момент dispatch'а), JS пишет `[INSETSYNC][JS]` (инсеты обёртки в dp,
`paddingInsets` в px, каждое layout-событие пробы сплэш-гейта). Логи временные и уйдут при
финализации. **Разделы ниже описывают предыдущий bridge-only раунд и ещё не переписаны под
прототип.**

## Зачем

Верхние и боковые safe-area паддинги на полноэкранных корнях решают две разные задачи, и это доказано на устройстве дважды:

1. **Позиционирование в покое.** Fabric-дети позиционируются Yoga и **игнорируют нативный `padding` родителя**. Поэтому REST-позицию задаёт только JS-паддинг, который корень берёт из кэша по ориентации (`useOrientationInsets`). Удаление JS-пайплайна в `e51a818` оставило контент в покое без сдвига — модель «нативный view — единственный авторитет» неверна.
2. **Мост первых кадров.** Между нативным релэйаутом окна (поворот) и JS-коммитом проходит 0,1–3,3 с под нагрузкой. В этом окне работает нативный `InsetSyncView`: он читает `WindowInsets` в системном dispatch'е и применяет те же значения синхронно. Device-evidence: реальный боковой cutout (`left=108px`) приходит в **первом** dispatch'е после поворота (+41 мс, без нулевой волны), и первый landscape-кадр уже с вырезом.

Handoff между слоями бесшовный (проверено прототипом `c7ed336`): на каждом JS-коммите JS-паддинг корня ложится с теми же значениями, что уже применил нативный слой, поэтому settled-состояние несёт **один** инсет, а не сумму.

## Кэш по ориентации (JS, REST-позиция)

`useOrientationInsets()` — `src/shared/ui/layout/lib/useOrientationInsets.ts` поверх `insetsCache.ts` / `insetsCacheStorm.ts` / `insetsCachePersistence.ts`.

- Значение — `{ portrait, landscape }`, ключ — `width > height` у `useWindowDimensions`.
- Seed текущей ориентации — синхронно из `initialWindowMetrics` при загрузке модуля (reload и первый кадр холодного старта); алл-зеро снимок слот не засеивает.
- Доставка записывается под ориентацией **своего собственного кадра** (`useSafeAreaFrame`): размеры окна после поворота переключаются на 197–348 мс раньше доставки, и запись по ним отравляла бы новый слот прошлыми инсетами.
- Доставка, идентичная последней записанной (в пределах допуска `1e-3` dp), пропускается (`lastRecordedRef`) — флип кадра сам по себе запись не создаёт.
- Алл-зеро (top/left/right = 0) волна «полосы спрятаны» запись не создаёт и не перезаписывает.
- Замена непустого слота в течение 500 мс после смены ориентации (`INSETS_SETTLE_MS`) откладывается в `insetsCacheStorm.ts` и применяется по истечении окна — реальное изменение (3-button ↔ gesture, обновление ОС) не теряется.
- **Доверенный источник — нативное событие.** `InsetSyncView` на каждом `onInsetsChanged` пишет `{ top, left, right }` и frame в кэш с `source: 'native-event'` (относительный импорт `../layout/lib/insetsCache`). Событие несёт **сырые пиксели** (`WindowInsets`, frame в px), а кэш — dp-домен (safe-area-context и стили экранов в dp), поэтому обёртка делит все значения события и frame на `PixelRatio.get()` на границе. Нативное событие прочитано синхронно на собственном новом кадре, поэтому такой рекорд применяется сразу: он обходит 500 мс settle-окно, пишет слот на текущем рендере и вытесняет отложенную untrusted-доставку для той же ориентации. Поздняя safe-area-доставка остаётся seed'ом/страховкой и не перетирает доверенное значение (dedupe). Сравнение инсетов — с допуском `INSET_DEDUPE_EPSILON_DP` = `1e-3` dp (`areSameInsets`): float32-значения safe-area-context отличаются от float64-значений нативного события на ~7e-7 dp, и строгое равенство пропускало бы пиксельно идентичную повторную доставку. Благодаря этому JS-паддинг готов уже к первому коммиту после флипа, а не через 300–450 мс.
- Посещённые ориентации персистятся в AsyncStorage (`insets_cache_v2`, best-effort) и догидрируются в фоне; непосещённая и негидрированная ориентация падает в живую доставку (принятый первый визит, см. `docs/conventions.md`). Ключ поднят с `v1`: та версия писала в кэш px вместо dp и в релиз не попала (введена и заменена в одном невыпущенном цикле), поэтому её стор игнорируется.

## Устройство

### Нативная часть (`modules/inset-sync`)

Локальный Expo-модуль с View: `View(InsetSyncView::class)` в `ModuleDefinition`, отдельный `ViewManager` не нужен.

- `InsetSyncModule.kt` — `Name("InsetSync")`, событие `onInsetsChanged`, пропы `debugLogging`, `edges` и `paddingInsets`, `OnViewDidUpdateProps → requestApplyInsets()`. Проп `paddingInsets` объявлен, но **сейчас не передаётся из JS** (эхо удалено): без него `OnViewDidUpdateProps → requestApplyInsets` срабатывает только на маунте с начальными пропами, то есть один раз, а не на каждом коммите.
- `InsetSyncView.kt` — наследник `ExpoView` (`LinearLayout`):
  - `onApplyWindowInsets(insets)` читает `statusBars`, `displayCutout`, `navigationBars` (API 30+; для API < 30 — legacy-поля), считает `top/left/right = max(status, cutout)` и применяет их **синхронно в том же проходе** через `setPadding` — это мост, который закрывает первые кадры после поворота без JS-раундтрипа;
  - тем же вызовом эмитит `onInsetsChanged` с `{ top, left, right, frameWidth, frameHeight }` в **пикселях** на каждом dispatch; JS-обёртка не держит состояние, поэтому повторный dispatch не рендерит дерево — она только конвертирует событие в dp и пишет в кэш;
  - `edges` (как у `SafeAreaView`): какие края применять — `top`, `left`, `right`; по умолчанию все три. `bottom` не применяется никогда — нижним хромом владеет `useBarBottomPadding` (latch). Смена `edges` пере-применяет инсеты;
  - `generateDefaultLayoutParams()` возвращает `LinearLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT)`: React-дети маунтятся обычным путём и получают родные для `LinearLayout` параметры — каноническое лечение cast-краша;
  - инсеты **не потребляются** (`return super.onApplyWindowInsets(insets)`);
  - поворот не форсируется — система сама переотправляет инсеты; `onConfigurationChanged` пишет только маркер в лог при `debugLogging`.
- Логирование по умолчанию выключено. Формат (`adb logcat -s INSETSYNC`):

```text
[INSETSYNC] +<delta>ms insets top=<px> left=<px> right=<px> bottom=<px> edges=<...> frame=<w>x<h> status=(l,t,r,b) cutout=(l,t,r,b) nav=(l,t,r,b)
```

### Как padding переживает JS-коммиты (bridge-only)

1. **Синхронный `setPadding` в `onApplyWindowInsets` работает** — прототип закрывал вырез уже в первом landscape-кадре.
2. **React-коммит перезаписывает `setPadding`**: RN применяет JS style padding тем же `setPadding` (`SurfaceMountingManager.updatePadding`). На каждом коммите нативный слой снимается, а JS-паддинг корня ложится с теми же значениями — handoff бесшовный (проверено прототипом).
3. **Марджины внутреннего `FrameLayout` не работают**: `requestLayout` глотается RN-родителями (`ReactViewGroup.requestLayout` — no-op), measure/layout замирает (отменено).

**Принятая механика — bridge-only, без эха:**

- view синхронно применяет `setPadding` в системном dispatch'е и эмитит `onInsetsChanged` (сырые px);
- JS-обёртка **не держит состояние** и **не передаёт `paddingInsets`**: событие только конвертируется в dp и пишется в кэш, из которого JS-паддинг корня задаёт REST-позицию;
- без пропа `OnViewDidUpdateProps → requestApplyInsets` срабатывает лишь на маунте с начальными пропами, поэтому второго dispatch'а на поворот нет — и нет гонки с held safe-area-доставкой;
- JS style padding на `InsetSyncView` не задаётся (только `flex: 1`), поэтому конкурирующего источника нет; JS-паддинг живёт на контенте **внутри** обёртки.

**Почему эхо удалено:** эхо возвращало значения события нативному view пропом, и `OnViewDidUpdateProps → requestApplyInsets` порождал второй dispatch на поворот; `recordInsets('native-event')` сбрасывал held-доставку до проверки на идентичность, и корректная dp-доставка safe-area гибла за ~16 мс до применения. Без эха второй dispatch исчезает, а правильная запись не вытесняется.

**Проверяется только на устройстве** (JS-тесты не видят нативный layout): после поворота полосы должны устояться **один раз**, в покое — без пульсаций, величины корректные (портрет top ≈ 41 dp ≈ 108 px).

### JS-обёртка (`src/shared/ui/inset-sync`)

- `InsetSyncView` — нативный view на Android; на iOS/web и при отсутствии модуля — **прозрачный layout-passthrough** (`View style={{ flex: 1 }}` без собственного паддинга: REST-позицию там задаёт JS-слой из кэша).
- Нативный view резолвится один раз за JS-runtime (`acquireInsetSyncNativeView`): `isInsetSyncAvailable()` → `requireNativeView('InsetSync', 'InsetSyncView')`, ошибка резолва деградирует в passthrough.
- Пропы обёртки: `children`, `edges`, `debugLogging` (по умолчанию `false`). Нативному view передаётся только `onInsetsChanged`; `paddingInsets` из JS не передаётся (объявлен в Kotlin, но не используется). Граница единиц — здесь: событие в px делится на `PixelRatio.get()` (и инсеты, и `frameWidth`/`frameHeight`) перед `recordInsets`.
- Константы выбора краёв: `INSET_SYNC_TOP_LEFT_RIGHT_EDGES` (верх + бока), `INSET_SYNC_LATERAL_EDGES` (только бока).

### Интеграция

- `ListenScreen`, `MoreScreen`, `AdminShellSkeleton`, 4 корня админки — `InsetSyncView` с `edges={INSET_SYNC_TOP_LEFT_RIGHT_EDGES}` **и** JS-паддинги `top/left/right` из `useOrientationInsets()` на корневом `View` внутри обёртки (двойной слой: картина и мост). Нативное событие обёртки — доверенный ранний вход кэша, поэтому JS-паддинг применяется на первом коммите после флипа.
- `SearchTabScreen` — `edges={INSET_SYNC_LATERAL_EDGES}` плюс JS-паддинги боков из кэша; его верх остаётся вычисленным `max(cachedTop, topChromeHeight)`.
- Не тронуты: стек `PlaylistScreen` и полноэкранный плеер (full-bleed под прозрачным статус-баром).

## Сплэш-гейт

`SplashInsetsGate` отпускает сплэш, когда layout-смещение его пробы достигло кэш-производного паддинга (`layout.y >= insets.top`, `layout.x >= insets.left`): это точный признак, что паддинг жив. Экран с нулевыми инсетами отпускает на первом layout. Таймаут `useSplashRelease` (4 с) — страховка.

## Тесты

- JS-кэш: `insetsCache.test.ts` (seed, кадровая запись, шторм и отложенная доставка, гидрация, битое хранилище), `insetsCacheStorm.test.ts`, `useOrientationInsets.test.tsx` (кэш vs живая доставка, флип кадра, settle).
- JS-обёртка: `InsetSyncView.test.tsx` — дефолтные/кастомные `edges`, `debugLogging`, конверсия px → dp для инсетов и frame (мок `PixelRatio.get`), отсутствие `paddingInsets`-пропа, отсутствие ре-рендера; `InsetSyncView.fallback.test.tsx` — passthrough без паддинга. Кэш — `insetsCache.test.ts` (в т.ч. ключ `insets_cache_v2` и игнор px-отравленного `v1`).
- Экраны: тесты проверяют и `edges` через мок обёртки, и JS-паддинги из кэша на корне, и сплэш-гейт.
- Нативная часть — только компиляция gradle (`:inset-sync:compileDebugKotlin`) и device-проверка; отдельного JVM-теста нет.
