# inset-sync + per-orientation insets cache (гибрид паддингов)

**Слой:** нативный модуль `modules/inset-sync` + обёртка `src/shared/ui/inset-sync` + JS-кэш `src/shared/ui/layout/lib/insetsCache*` + корни экранов
**Статус:** prototype — механика «обёртка владеет Yoga-паддингом + один контентный контейнер, который нативно ставится в padded-бокс» с полной телеметрией; ждёт device-валидации (см. чек-лист в коммите)

## Статус прототипа (container + direct placement, round 3)

В рабочем дереве механика заменена на **прямую расстановку**: `InsetSyncView` — единственный
владелец Yoga-паддинга, а нативный view держит **ровно один** Yoga-управляемый ребёнок —
контейнер `View style={{ flex: 1 }}`, внутри которого живёт весь экранный контент (сплэш-проба,
`BlurBackdrop` вместе с blur-таргетом, скроллы). В `onApplyWindowInsets` после синхронного
`setPadding` Kotlin ставит этот контейнер напрямую в padded-бокс
`(insets.left, insets.top, width − insets.right, height)` — без reference-пропа, без `applied`,
без дельт и без state machine. Предыдущий `ChildShifter` удалён: на устройстве он двигал
**вспомогательные** дети (`ExpoBlurTargetView` уезжал в вьюпорт тёмным прямоугольником) и
сохранял транзиентную 0-высоту контентного хоста (Fabric-промежуточное состояние после поворота).

Телеметрия включается пропом `debugLogging`; Kotlin пишет строки `[PLACE]` под тегом `INSETSYNC`
(dispatch с size/insets/padding, каждая расстановка — target, `childCount`, класс поставленного
ребёнка, каждый `onLayout` с кадрами детей), JS пишет `[INSETSYNC][JS]` (инсеты обёртки в dp,
каждое layout-событие пробы сплэш-гейта). Логи временные и уйдут при финализации.

## Зачем

Верхние и боковые safe-area паддинги на полноэкранных корнях решают две разные задачи, и это доказано на устройстве дважды:

1. **Позиционирование в покое.** Fabric-дети позиционируются Yoga и **игнорируют нативный `padding` родителя**. Поэтому REST-позицию задаёт только JS-паддинг, который корень берёт из кэша по ориентации (`useOrientationInsets`). Удаление JS-пайплайна в `e51a818` оставило контент в покое без сдвига — модель «нативный view — единственный авторитет» неверна.
2. **Мост первых кадров.** Между нативным релэйаутом окна (поворот) и JS-коммитом проходит 0,1–3,3 с под нагрузкой. В этом окне работает нативный `InsetSyncView`: он читает `WindowInsets` в системном dispatch'е и применяет те же значения синхронно. Device-evidence: реальный боковой cutout (`left=108px`) приходит в **первом** dispatch'е после поворота (+41 мс, без нулевой волны), и первый landscape-кадр уже с вырезом.

Handoff между слоями бесшовный: на каждом JS-коммите Yoga-паддинг обёртки ложится с теми же значениями, что уже применил нативный слой, поэтому settled-состояние несёт **один** инсет, а не сумму.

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

- `InsetSyncModule.kt` — `Name("InsetSync")`, событие `onInsetsChanged`, пропы `debugLogging`, `edges` и `paddingInsets`, `OnViewDidUpdateProps` не переопределён. Проп `paddingInsets` объявлен, но **не передаётся из JS**: бокс расстановки считается из собственного размера view и dispatch'нутых инсетов, поэтому committed-паддинг больше не нужен как база. Сеттер оставлен no-op'ом; удаление пропа из Kotlin не делалось (потребовало бы пересборки без пользы).
- `InsetSyncView.kt` — наследник `ExpoView` (`LinearLayout`):
  - `onApplyWindowInsets(insets)` читает `statusBars`, `displayCutout`, `navigationBars` (API 30+; для API < 30 — legacy-поля), считает `applied` (см. ниже) и применяет `top`/`left`/`right` **синхронно в том же проходе** через `setPadding`;
  - тем же вызовом ставит **единственного** direct-child в padded-бокс напрямую:
    `child.layout(left, top, width − right, height)`, где выключенный край (`edges`) даёт 0, а `bottom` не паддится никогда. Никаких дельт/`applied`/reference-состояния: если кадр уже равен target, расстановка пропускается (идемпотентно). Бокс берётся из собственного текущего размера view — после JS-коммита Yoga кладёт тот же контейнер в тот же бокс, потому что стиль-паддинг обёртки и нативные инсеты используют одну модель краёв;
  - `InsetMetrics.applied` — **единая модель краёв с JS safe-area:** `top = max(status.top, cutout.top)`, `left = max(cutout.left, navigation.left)`, `right = max(cutout.right, navigation.right)`, `bottom = max(navigation.bottom, cutout.bottom)`. Боковые навигационной полосы включены намеренно (3-кнопочная навигация в landscape может стоять сбоку): раньше нативный `applied` исключал их, и reference/паддинг на Redmi Pad расходились с JS safe-area на ±130 px;
  - тем же вызовом эмитит `onInsetsChanged` с `{ top, left, right, frameWidth, frameHeight }` в **пикселях** на каждом dispatch; JS-обёртка не держит состояние, поэтому повторный dispatch не рендерит дерево — она только конвертирует событие в dp и пишет в кэш;
  - `edges` (как у `SafeAreaView`): какие края применять/ставить — `top`, `left`, `right`; по умолчанию все три. `bottom` не применяется никогда — нижним хромом владеет `useBarBottomPadding` (latch). Смена `edges` пере-применяет инсеты;
  - `generateDefaultLayoutParams()` возвращает `LinearLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT)`: React-дети маунтятся обычным путём и получают родные для `LinearLayout` параметры — каноническое лечение cast-краша;
  - инсеты **не потребляются** (`return super.onApplyWindowInsets(insets)`);
  - поворот не форсируется — система сама переотправляет инсеты; `onConfigurationChanged` пишет только маркер в лог при `debugLogging`.
- Логирование по умолчанию выключено. Формат (`adb logcat -s INSETSYNC`):

```text
[INSETSYNC] +<delta>ms insets top=<px> left=<px> right=<px> bottom=<px> edges=<...> frame=<w>x<h> status=(l,t,r,b) cutout=(l,t,r,b) nav=(l,t,r,b)
[PLACE] placed index=0 class=<...> childCount=<n> target=(l,t,r,b)
```

### Как padding переживает JS-коммиты

1. **Синхронный `setPadding` в `onApplyWindowInsets` работает** — прототип закрывал вырез уже в первом landscape-кадре.
2. **React-коммит перезаписывает `setPadding`**: RN применяет JS style padding тем же `setPadding` (`SurfaceMountingManager.updatePadding`). На каждом коммите нативный слой снимается, а Yoga-паддинг обёртки ложится с теми же значениями — handoff бесшовный.
3. **Марджины внутреннего `FrameLayout` не работают**: `requestLayout` глотается RN-родителями (`ReactViewGroup.requestLayout` — no-op), поэтому отдельного внутреннего фрейма нет; расстановка идёт прямой `child.layout` на единственном контейнере.

**Принятая механика — один контейнер + прямая расстановка:**

- обёртка рендерит `<NativeView><View style={{ flex: 1 }}>{children}</View></NativeView>` — ровно один Yoga-ребёнок, поэтому нативная логика не может двинуть вспомогательные view (blur-таргет, сплэш-проба);
- view синхронно применяет `setPadding` в системном dispatch'е, ставит контейнер в padded-бокс и эмитит `onInsetsChanged` (сырые px);
- JS-обёртка **не держит состояние** и **не передаёт `paddingInsets`**: событие только конвертируется в dp и пишется в кэш, из которого JS-паддинг обёртки задаёт REST-позицию;
- reference-состояние (`applied`) удалено вместе с `ChildShifter`: повторный dispatch с теми же инсетами — идемпотентная проверка кадра, а не накопление дельты.

**Проверяется только на устройстве** (JS-тесты не видят нативный layout): после поворота полосы должны устояться **один раз**, в покое — без пульсаций, величины корректные (портрет top ≈ 41 dp ≈ 108 px; на Redmi Pad landscape `applied` = `(94, 94, 130, 0)`).

### JS-обёртка (`src/shared/ui/inset-sync`)

- `InsetSyncView` — нативный view на Android; на iOS/web и при отсутствии модуля — **прозрачный layout-passthrough** (`View style={{ flex: 1 }}` + тот же JS-паддинг из кэша).
- Нативный view резолвится один раз за JS-runtime (`acquireInsetSyncNativeView`): `isInsetSyncAvailable()` → `requireNativeView('InsetSync', 'InsetSyncView')`, ошибка резолва деградирует в passthrough.
- Пропы обёртки: `children`, `edges`, `debugLogging` (по умолчанию `false`). Нативному view передаются `edges`, `debugLogging` и `onInsetsChanged`; `paddingInsets` из JS не передаётся. На нативном пути контент рендерится в единственном контейнере `View style={{ flex: 1 }}`; на fallback-пути дополнительный контейнер не нужен. Граница единиц — здесь: событие в px делится на `PixelRatio.get()` (и инсеты, и `frameWidth`/`frameHeight`) перед `recordInsets`.
- Константы выбора краёв: `INSET_SYNC_TOP_LEFT_RIGHT_EDGES` (верх + бока), `INSET_SYNC_LATERAL_EDGES` (только бока).

### Интеграция

- `ListenScreen`, `MoreScreen`, `AdminShellSkeleton`, 4 корня админки — `InsetSyncView` с `edges={INSET_SYNC_TOP_LEFT_RIGHT_EDGES}`; паддинг `top/left/right` из `useOrientationInsets()` задаёт **обёртка**, экраны своих safe-area паддингов не несут. Нативное событие обёртки — доверенный ранний вход кэша, поэтому JS-паддинг применяется на первом коммите после флипа.
- `SearchTabScreen` — `edges={INSET_SYNC_LATERAL_EDGES}`: бока паддит обёртка, верх остаётся вычисленным `max(cachedTop, topChromeHeight)` на корне экрана.
- Не тронуты: стек `PlaylistScreen` и полноэкранный плеер (full-bleed под прозрачным статус-баром).

## Сплэш-гейт

`SplashInsetsGate` отпускает сплэш на **первом layout** своей пробы. Проба рендерится внутри единственного контейнера обёртки: нативная расстановка гарантирует, что первый отрисованный кадр уже стоит в padded-боксе (до JS-коммита), а на iOS/web паддинг задаёт Yoga-стиль обёртки, — поэтому ранний release безопасен. Таймаут `useSplashRelease` (4 с) — страховка.

## Тесты

- JS-кэш: `insetsCache.test.ts` (seed, кадровая запись, шторм и отложенная доставка, гидрация, битое хранилище), `insetsCacheStorm.test.ts`, `useOrientationInsets.test.tsx` (кэш vs живая доставка, флип кадра, settle).
- JS-обёртка: `InsetSyncView.test.tsx` — единственный контейнер внутри нативного view, дефолтные/кастомные `edges`, `debugLogging`, паддинг на нативном view (не на контейнере), отсутствие `paddingInsets`-пропа, конверсия px → dp для инсетов и frame (мок `PixelRatio.get`), отсутствие ре-рендера; `InsetSyncView.fallback.test.tsx` — passthrough с паддингом. Кэш — `insetsCache.test.ts` (в т.ч. ключ `insets_cache_v2` и игнор px-отравленного `v1`).
- Экраны: тесты проверяют `edges` через мок обёртки и отсутствие собственных safe-area паддингов (паддинг — у обёртки); сохранённые вычисленные верхние отступы (Search, admin) — как раньше.
- Сплэш-гейт: `SplashInsetsGate.test.tsx` — release на первом layout, ровно один release.
- Нативная часть — только компиляция gradle (`:inset-sync:compileDebugKotlin`) и device-проверка; отдельного JVM-теста нет.
