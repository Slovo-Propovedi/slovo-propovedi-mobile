# inset-sync (нативная авторитет паддингов)

**Слой:** нативный модуль `modules/inset-sync` + обёртка `src/shared/ui/inset-sync` + корни экранов
**Статус:** production (stage 6.5) — единственный источник верхних и боковых инсетов

## Зачем

Верхние и боковые safe-area паддинги раньше приходили из JS-пайплайна с кэшем по ориентации. На устройстве он запаздывал на 0.3–1.9 с: первая после поворота доставка `react-native-safe-area-context` несёт инсеты **прошлой** ориентации, а в обратном направлении кэш давал лишний паддинг. Нативный `View` читает `WindowInsets` прямо в системном dispatch и применяет их в том же проходе — без JS-раундтрипа; значения дополнительно возвращаются пропом, чтобы паддинг пережил последующие JS-коммиты.

Проверено на устройстве (Pixel, punch-hole): система отдаёт **реальный** боковой cutout (`left=108px`) в **первом** dispatch после поворота (+41 мс от старта, без нулевой волны, ровно один dispatch на поворот), и нативный паддинг стоит в первом landscape-кадре.

## Устройство

### Нативная часть (`modules/inset-sync`)

Локальный Expo-модуль с View: `View(InsetSyncView::class)` в `ModuleDefinition`, отдельный `ViewManager` не нужен.

- `InsetSyncModule.kt` — `Name("InsetSync")`, событие `onInsetsChanged`, пропы `debugLogging`, `edges` и `paddingInsets`, `OnViewDidUpdateProps → requestApplyInsets()`.
- `InsetSyncView.kt` — наследник `ExpoView` (`LinearLayout`):
  - `onApplyWindowInsets(insets)` читает `statusBars`, `displayCutout`, `navigationBars` (API 30+; для API < 30 — legacy-поля), считает `top/left/right = max(status, cutout)` и применяет их **синхронно в том же проходе** через `setPadding` — это мост, который закрывает первые кадры после поворота без JS-раундтрипа;
  - тем же вызовом эмитит `onInsetsChanged` с `{ top, left, right, frameWidth, frameHeight }` на каждом dispatch; одинаковые значения отсекает JS-сторона (сравнение перед `setState`), поэтому повторный dispatch не рендерит дерево;
  - `edges` (как у `SafeAreaView`): какие края применять — `top`, `left`, `right`; по умолчанию все три. `bottom` не применяется никогда — нижним хромом владеет `useBarBottomPadding` (latch). Смена `edges` пере-применяет инсеты;
  - `generateDefaultLayoutParams()` возвращает `LinearLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT)`: React-дети маунтятся обычным путём и получают родные для `LinearLayout` параметры — каноническое лечение cast-краша, без проксирования child-аксессоров;
  - инсеты **не потребляются** (`return super.onApplyWindowInsets(insets)`);
  - поворот не форсируется — система сама переотправляет инсеты; `onConfigurationChanged` пишет только маркер в лог при `debugLogging`.
- Логирование по умолчанию выключено. Формат (`adb logcat -s INSETSYNC`):

```text
[INSETSYNC] +<delta>ms insets top=<px> left=<px> right=<px> bottom=<px> edges=<...> frame=<w>x<h> status=(l,t,r,b) cutout=(l,t,r,b) nav=(l,t,r,b)
```

### Как padding переживает JS-коммиты (event → state → prop)

Device-evidence и две измеренные причины, почему прежние варианты не жили:

1. **Синхронный `setPadding` в `onApplyWindowInsets` работает** — прототип закрывал вырез уже в первом landscape-кадре.
2. **Но React-коммит перезаписывает `setPadding`**: RN применяет JS style padding тем же `setPadding` (`SurfaceMountingManager.updatePadding`), а JS-обёртка раньше сама держала top/lateral padding. Убрать style padding недостаточно: любое нативное значение должно пере-применяться после коммита.
3. **Марджины внутреннего `FrameLayout` не работают**: `requestLayout`, вызванный сменой марджинов, глотается RN-родителями (`ReactViewGroup.requestLayout` — no-op), поэтому собственный measure/layout замирает.

**Принятая механика — prop-driven padding authority:**

- view синхронно применяет `setPadding` и эмитит `onInsetsChanged`;
- JS-обёртка держит значения события в `useState` (через ref, чтобы одинаковое событие не вызывало рендер) и возвращает их нативному view пропом `paddingInsets`;
- `Prop("paddingInsets")` вызывает `setPadding` с этими значениями снова — паддинг переживает каждый JS-коммит;
- JS style padding на `InsetSyncView` не задаётся (только `flex: 1`), поэтому конкурирующего источника нет; синхронный мост покрывает латентность раундтрипа.

**Проверяется только на устройстве** (JS-тесты не видят нативный layout): первая после поворота отрисовка и последующие JS-коммиты должны сохранять отступ от выреза, без обрезки контента справа.

### JS-обёртка (`src/shared/ui/inset-sync`)

- `InsetSyncView` — нативный view на Android; на iOS/web и при отсутствии модуля — `FallbackInsetView`: те же `edges` применяются паддингом из **живой** доставки `useSafeAreaInsets` (не из кэша — кэш удалён вместе с JS-пайплайном).
- Нативный view резолвится один раз за JS-runtime (`acquireInsetSyncNativeView`): `isInsetSyncAvailable()` → `requireNativeView('InsetSync', 'InsetSyncView')`, ошибка резолва деградирует в fallback.
- Пропы обёртки: `children`, `edges`, `debugLogging` (по умолчанию `false`). Внутренние пропы нативного view: `onInsetsChanged` (событие) и `paddingInsets` (эхо значений).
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

- JS: `InsetSyncView.test.tsx` — дефолтные/кастомные `edges`, `debugLogging`, event → state → prop (`onInsetsChanged` → `paddingInsets`), защита от повторного рендера на идентичном событии; `InsetSyncView.fallback.test.tsx` — fallback с живыми инсетами.
- Экраны: тесты проверяют `edges` через мок обёртки (нативные паддинги в jest не видны).
- Нативная часть — только компиляция gradle (`:inset-sync:compileDebugKotlin`) и device-проверка; отдельного JVM-теста нет.
