# inset-sync (нативная авторитет паддингов)

**Слой:** нативный модуль `modules/inset-sync` + обёртка `src/shared/ui/inset-sync` + корни экранов
**Статус:** production (stage 6.4) — единственный источник верхних и боковых инсетов

## Зачем

Верхние и боковые safe-area паддинги раньше приходили из JS-пайплайна с кэшем по ориентации. На устройстве он запаздывал на 0.3–1.9 с: первая после поворота доставка `react-native-safe-area-context` несёт инсеты **прошлой** ориентации, а в обратном направлении кэш давал лишний паддинг. Нативный `View` читает `WindowInsets` прямо в системном dispatch и применяет их в том же проходе — без JS-раундтрипа.

Проверено на устройстве (Pixel, punch-hole): система отдаёт **реальный** боковой cutout (`left=108px`) в **первом** dispatch после поворота (+41 мс от старта, без нулевой волны, ровно один dispatch на поворот), и нативный паддинг стоит в первом landscape-кадре.

## Устройство

### Нативная часть (`modules/inset-sync`)

Локальный Expo-модуль с View: `View(InsetSyncView::class)` в `ModuleDefinition`, отдельный `ViewManager` не нужен.

- `InsetSyncModule.kt` — `Name("InsetSync")`, пропы `debugLogging` и `edges`, `OnViewDidUpdateProps → requestApplyInsets()`.
- `InsetSyncView.kt` — наследник `ExpoView` (`LinearLayout`):
  - `onApplyWindowInsets(insets)` читает `statusBars`, `displayCutout`, `navigationBars` (API 30+; для API < 30 — legacy-поля), считает `top/left/right = max(status, cutout)` и применяет их **синхронно в том же проходе**;
  - `edges` (как у `SafeAreaView`): какие края применять — `top`, `left`, `right`; по умолчанию все три. `bottom` не применяется никогда — нижним хромом владеет `useBarBottomPadding` (latch). Смена `edges` пере-применяет инсеты;
  - `ExpoView` — это `LinearLayout`, а его child-аксессоры (`getChildCount`/`getChildAt`) проксированы внутрь фрейма ради React-mounting. Собственный measure/layout-проход `LinearLayout` прошёл бы по этим аксессорам в React-детей (с `FrameLayout.LayoutParams`) и упал бы на касте, поэтому `InsetSyncView` сам измеряет и размещает фрейм в `onMeasure`/`onLayout`. Смена инсетов мутирует тот же экземпляр `LinearLayout.LayoutParams` и вызывает `requestLayout()`; геометрию применяет ближайший measure/layout Fabric (RN-родители глотают `requestLayout`: `ReactViewGroup.requestLayout` — no-op);
  - инсеты **не потребляются** (`return super.onApplyWindowInsets(insets)`);
  - поворот не форсируется — система сама переотправляет инсеты; `onConfigurationChanged` пишет только маркер в лог при `debugLogging`.
- Логирование по умолчанию выключено. Формат (`adb logcat -s INSETSYNC`):

```text
[INSETSYNC] +<delta>ms insets top=<px> left=<px> right=<px> bottom=<px> edges=<...> frame=<w>x<h> status=(l,t,r,b) cutout=(l,t,r,b) nav=(l,t,r,b)
```

### Почему инсеты живут на внутреннем FrameLayout

React на следующем JS-коммите переписывает layout управляемого view, и прототипный `setPadding` на самом `InsetSyncView` терялся (на устройстве визуально оставался один паддинг 108 вместо двух). Поэтому инсеты применяются к **внутреннему `FrameLayout`**, созданному нативно и невидимому React: его layout-марджины несут `top/left/right`, а React-дети переезжают внутрь него (`addView`/`removeViewAt`/`getChildCount`/`getChildAt` проксируются в него). React никогда не переписывает этот child, поэтому нативная геометрия переживает любой JS-коммит. Марджины живут в **одном** экземпляре `LinearLayout.LayoutParams`, который передан фрейму при `addView` и мутируется на месте: чужой тип params (например, `FrameLayout.LayoutParams`) `LinearLayout` приводит кастом и падает.

**Проверяется только на устройстве** (JS-тесты не видят нативный layout): первая после поворота отрисовка и последующие JS-коммиты должны сохранять отступ от выреза, без обрезки контента справа.

### JS-обёртка (`src/shared/ui/inset-sync`)

- `InsetSyncView` — нативный view на Android; на iOS/web и при отсутствии модуля — `FallbackInsetView`: те же `edges` применяются паддингом из **живой** доставки `useSafeAreaInsets` (не из кэша — кэш удалён вместе с JS-пайплайном).
- Нативный view резолвится один раз за JS-runtime (`acquireInsetSyncNativeView`): `isInsetSyncAvailable()` → `requireNativeView('InsetSync', 'InsetSyncView')`, ошибка резолва деградирует в fallback.
- Пропы: `children`, `edges`, `debugLogging` (по умолчанию `false`).
- Константы выбора краёв: `INSET_SYNC_TOP_LEFT_RIGHT_EDGES` (верх + бока), `INSET_SYNC_LATERAL_EDGES` (только бока).

### Интеграция

- `ListenScreen`, `MoreScreen`, `AdminShellSkeleton`, 4 корня админки — `edges={INSET_SYNC_TOP_LEFT_RIGHT_EDGES}`, JS-паддинги `top/left/right` удалены.
- `SearchTabScreen` — `edges={INSET_SYNC_LATERAL_EDGES}`; его верх остаётся вычисленным JS-паддингом `max(insets.top, topChromeHeight)` (это layout-логика фиксированной шапки, а не прямая вставка инсета; `insets.top` читается из `useSafeAreaInsets`).
- Не тронуты: стек `PlaylistScreen` и полноэкранный плеер (full-bleed под прозрачным статус-баром).

## Что удалено

JS-пайплайн верхних/боковых инсетов: `useOrientationInsets`, `insetsCache`, `insetsCacheStorm`, `insetsCachePersistence` и их тесты. Ключ AsyncStorage `insets_cache_v1` никогда не участвовал в релизе и удалён. Остались: `useBarBottomPadding` (latch низа), `useTabBarMeasurement` (производная высота), `useScreenChromePadding` (нижний резерв + `topChromeHeight` широкой раскладки).

## Сплэш-гейт

`SplashInsetsGate` отпускает сплэш на первом layout корня «Слушать»: нативный паддинг применяется в том же первом layout-проходе, поэтому сплэш не может показать непаддженный кадр, а ждать JS-доставку больше нечего. Таймаут `useSplashRelease` (4 с) остаётся страховкой.

## Тесты

- JS: `src/shared/ui/inset-sync/InsetSyncView.test.tsx` — дефолтные/кастомные `edges`, `debugLogging`, fallback с живыми инсетами.
- Экраны: тесты проверяют `edges` через мок обёртки (нативные паддинги в jest не видны).
- Нативная часть — только компиляция gradle (`:inset-sync:compileDebugKotlin`) и device-проверка; отдельного JVM-теста нет.
