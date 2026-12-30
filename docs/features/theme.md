# Тема и Material You

**Слой:** `shared/ui/theme`

**Миграция:** `shared/ui/themed.ts` перемещён в `shared/ui/theme/themed.ts`. Символы темы (`COLORS`, `FONT_SIZES`, `INDENTS`, `RADIUSES`, `useTheme`) экспортируются из `shared/ui/theme`, **не** из `shared/ui`. Barrel `shared/ui/index.ts` больше не реэкспортирует символы темы.
**Статус:** готов

## Режимы темы

Три режима: `light`, `dark`, `system` (enum `ThemeMode` в `src/shared/ui/theme/types.ts`).

Атомы и экшены — `src/shared/ui/theme/model.ts`:

- `themeModeAtom` (по умолчанию `'system'`);
- `currentThemeAtom` — текущий объект `ThemeColors`;
- `systemThemeAtom` — `'dark' | 'light'` (из `Appearance.getColorScheme()`);
- `dynamicColorsEnabledAtom` — включены ли Material You цвета;
- экшены `setThemeMode`, `loadThemeMode`, `setSystemTheme`, `updateThemeBasedOnMode`, `setDynamicColors`, `loadDynamicColors`.

`setThemeMode` дополнительно вызывает `Appearance.setColorScheme(...)` и персистит режим в AsyncStorage (`THEME_MODE_KEY = 'theme_mode'`). `loadThemeMode`/`loadDynamicColors` восстанавливают сохранённые значения при старте.

### Гидратация темы и стартовый сплэш

`currentThemeAtom` на старте засевается синхронно из `Appearance.getColorScheme()` (до чтения AsyncStorage), а сохранённые `theme_mode` и `dynamic_colors` читаются только в эффекте `ThemeProvider` после mount (`loadThemeMode`/`loadDynamicColors`). На медленном устройстве (Android TV: очередь AsyncStorage за bootstrap-гидрациями, медленный eMMC) чтение завершается уже после первого layout «Слушать»: до этого момента приложение рисует тему по умолчанию, а после гидратации `currentThemeAtom` меняется и перекрашивает весь полноэкранный фон (`Stack`/табы/`ListenScreen`) — на тёмной теме сохранённая светлая тема даёт видимую светлую вспышку `LightTheme.background = #fff`. На быстром телефоне чтение успевает до первого кадра, поэтому гонка не видна.

Поэтому стартовый сплэш удерживается до гидратации темы: `ThemeProvider` после `Promise.allSettled([loadThemeMode, loadDynamicColors])` и коммита темы вызывает `markSplashThemeHydrated()` (`src/shared/ui/splash-screen/splashState.ts`), а `useSplashRelease` не отпускает сплэш раньше (см. [inset-sync.md](./inset-sync.md) → «Сплэш-гейт»). Web-сплэш `#sp-splash` по той же причине гасится только после `isThemeLoaded`. До release корневой `View` (`app/_RootLayout.tsx`) красится в цвет нативного сплэша (`getSplashBackgroundColor`: light `#f16031`, dark `#000000`), а не в тему по умолчанию. Нативный остаток — `android:windowBackground` окна (см. [debt.md](../debt.md)).

## Material You / Динамические цвета

- **Только Android.** Поддержка проверяется `isMaterialYouSupported()` (`src/shared/ui/theme/materialYou.ts`): `Platform.OS === 'android' && Platform.Version >= 31` (Android 12+).
- Динамическая тема строится `buildDynamicTheme()` (`src/shared/ui/theme/constants.ts`) через `Color.android.dynamic.*` (`expo-router`). На iOS/null-Android возвращает `null`.
- `setDynamicColors(enabled)` персистит флаг в `dynamic_colors` и пересчитывает `currentThemeAtom`.

## ThemeProvider / useTheme

- `ThemeProvider` — `src/shared/ui/theme/ThemeContext/ThemeProvider.tsx`, монтируется в `app/_layout.tsx`. Значение контекста мемоизировано по `(currentTheme, isLight, themeMode)`: смена внутреннего `isThemeLoaded` (гидратация настроек темы) перерисовывает провайдер, но не обязана перерисовывать всех потребителей `useTheme` — новый объект значения на каждый рендер провайдера давал лишний каскадный ре-рендер всего дерева после mount.
- `useTheme` — `src/shared/ui/theme/ThemeContext/useTheme.ts`, возвращает `{ currentTheme, isLight }`.
- `ThemeContext` (React-контекст) — `src/shared/ui/theme/ThemeContext/themeContext.tsx`; тип значения контекста `ThemeContextValue` — `src/shared/ui/theme/ThemeContext/ThemeContextValue.ts` (тип-only файл).
- **Правило именования:** в `ThemeContext/` нет двух файлов, отличающихся только регистром имени (`ThemeContext.ts` переименован в `ThemeContextValue.ts`): на case-insensitive ФС (macOS по умолчанию) `./themeContext` резолвится в `themeContext.ts` → case-insensitive матчинг с типом-only `ThemeContext.ts`, ломая tsc (TS1149/TS2305), jest (`Cannot read properties of undefined (reading 'Provider')`) и typed-линт. Новые файлы не должны отличаться от соседей только регистром.
- Также есть мутируемый объект `COLORS` + `updateCOLORS()` — `src/shared/ui/theme/colors.ts` (инициализируется `initializeCOLORS(ctx)` в `themed.ts`).

**Правило:** мутируемые слоты темы (`primary`, `onPrimary`, `background`, `card`, `surface`, `text`, `textMuted`, `placeholder`, `skeleton`, `icon`, `backdrop`) **никогда** не захватываются внутри `StyleSheet.create` — `StyleSheet.create` фиксирует примитив на момент вычисления модуля, и цвет перестаёт следовать за сменой темы/динамических цветов. Цвета темы задавай через `useTheme()` + инлайн-стиль; `COLORS.<slot>` в styles-файлах допустим только для статичных слотов (`white`, `black`, `disabled` и т.п.).

## Токены

Интерфейс `ThemeColors` (`src/shared/ui/theme/types.ts`): `backdrop, background, card, icon, onPrimary, placeholder, primary, skeleton, surface, text, textMuted`. Объекты `LightTheme`/`DarkTheme` — `src/shared/ui/theme/constants.ts`.

`onPrimary` — цвет подписи/иконки поверх `primary` (кнопки, бейджи): в светлой теме `#fff`, в тёмной `#000`; динамическая тема берёт `Color.android.dynamic.onPrimary`.

`placeholder` — отдельный слот для `placeholderTextColor` текстовых полей: намеренно тусклее `textMuted`, чтобы подсказка поля не читалась как введённое значение (см. [`/screens/admin-playlists.md`](../screens/admin-playlists.md), общие примитивы `shared/ui/form`).

Константы вёрстки — `src/shared/ui/theme/themed.ts`:

- `COLORS` (мутируемые слоты темы + статичные цвета),
- `FONT_SIZES`, `INDENTS`, `RADIUSES`, `PLAYER_SIZES`,
- `MIN_TOUCH_TARGET` (`48`) — минимальный размер доступной touch-зоны иконочных кнопок (Apple HIG 44pt / Android Material 48dp). Применяется централизованно в `shared/ui/icon-button` базовым стилем (`minWidth`/`minHeight` + центрирование иконки); вызывающий стиль идёт после базового и может переопределить размер.

Пример использования в стилях:

```tsx
import { StyleSheet } from 'react-native'
import { useTheme } from 'shared/ui/theme'

const { currentTheme } = useTheme()

<View style={[styles.card, { backgroundColor: currentTheme.card }]} />

const styles = StyleSheet.create({
  card: { borderRadius: RADIUSES.middle, padding: INDENTS.medium },
})
```

Тип `ThemeColors` (базовый набор слотов темы) — `src/shared/ui/theme/types.ts`.

## Размытие обложки плейлиста (`blurRadius`)

Обложка плейлиста размывается нативно самим изображением, без слоёв поверх него:

- `PlaylistHeroCover` рендерит один `CoverImage` (expo-image) с `blurRadius = 24` — радиус в точках, подобранный как визуальный эквивалент прежней тяжёлой заливке `BlurView` при `intensity = 70`. `blurRadius` размывает пиксели картинки на этапе отрисовки: ни `BlurView`, ни тинта, ни затемняющего скрима нет. Внутри того же кадра последним ребёнком живёт фейд-полоса страницы (`PlaylistHeroGradient`), поэтому она рисуется поверх картинки и её нижняя кромка совпадает со швом обложки.
- Фолбэк-обложка (`IMAGE_PLACEHOLDER`) идёт через то же размытие.
- Фон страницы (`PlaylistBackground`) красится СЫРЫМ доминантом нижней полосы той же обложки (`bottomColor`), и фейд-полоса hero (`getHeroGradientColors`) продолжает этот же цвет вверх ОДНИМ статичным слоем с явной ориентацией сверху вниз: полоса прибита к низу кадра обложки изнутри (`HERO_GRADIENT_FADE_HEIGHT`, 120 dp), полностью прозрачная верхняя кромка над размытым артворком, один равномерный переход `bottomColor` из прозрачности до ПОЛНОЙ плотности ровно на шве обложки, ниже которого шов продолжает заливка страницы того же цвета. Нижняя кромка полосы — сам шов (сплошное на сплошном без границы), верхняя — α=0, поэтому нет ни скрима, ни промежуточных оттенков, ни ступени на разрезе артворка; `primaryColor` обложки в градиенте не участвует. Прежняя геометрия (рамп через зону заголовка/контролов, стопы `[0, 0.9, 1]`) оставляла линию на шве: на шве плотность была ~⅓, а часть рампа ниже шва невидима (тот же цвет на той же заливке). Кроссфейда у градиента нет: два наложенных полупрозрачных слоя складывали альфу и после смены цвета подкрашивали полосу фейда старым цветом — цвет hero переключается сразу.
- Контраст (`derivePaletteColors`) считается по серверному `bottomColor` обложки.
- Страничный Android blur-target нижнего хрома (`BlurBackdrop` + `BlurTargetProvider`) не затронут: у обложки больше нет собственного `BlurTargetView` — он был нужен только её собственному `BlurView`.

## Стеклянные нижние острова (frosted glass)

Единый рецепт стекла для плавающих поверхностей — острова табов, морфящего поискового кадра (круг ⇄ пилюля) с его кругом «✕» и пилюли мини-плеера — живёт в `src/shared/ui/glass/`:

- `glass.ts` — константы `GLASS` (интенсивность блюра, web-фильтр, android-подсказки глубины, альфы заливки/рамки) и чистые геттеры `getGlassFill`/`getGlassBorder`/`getGlassTint` + web-геттеры `getWebGlassFill`/`getWebGlassBorder`; фабрика `createGlassStyles(isLight, radius)` собирает нативные слои (`blur`, `fill`, `rim`, `containerPlain` — хост без собственной тени) на каждый рендер. Модульного `StyleSheet.create` с цветами темы нет — это то же правило про мутируемые слоты, что и выше. `webGlass.ts` собирает из этих геттеров единый web-стиль `getWebGlassStyle(isLight, radius)`.
- `GlassSurface.tsx` — общий компонент фона: платформенный блюр, полупрозрачная заливка отдельным слоем поверх него, тематическая нормализующая wash-подложка (`getGlassWash`: белая 0.65 в светлой теме / чёрная 0.5 в тёмной — гасит цветной контент вроде брендовых skeleton-карточек, чтобы острова в покое читались белыми/тёмными, а не розовыми) и 1px белая рамка. Заливка лежит именно сверху: нативный блюр-снимок непрозрачен, поэтому `backgroundColor` под `BlurView` никогда не проступил бы. Сам клипует слои по радиусу, поэтому хост не обязан ставить `overflow: 'hidden'` (важно для пилюли поиска — иначе обрезался бы выпадающий список подсказок). Анимированный `radiusStyle` (из `useAnimatedStyle`) переопределяет радиус клипа и рамки на лету для поверхностей с анимированным скруглением; у плеера в полёте вместо него нативный слой `FlightGlassLayer` с экранным прямоугольником и точными круговыми `borderRadius`, а на resting-стоянке — статичный blur-слой `GlassSurface` с committed-радиусом. `GlassSurface` остаётся общим рецептом заливки/блюра/sheen.
- `GlassPill.tsx` — переиспользуемый хост стеклянной пилюли/круга: один `GlassSurface` плюс обработка формы. `shape='capsule'` (по умолчанию) оставляет раскладку контенту (ряд, паддинги, выпадающий список), `shape='circle'` центрирует и клипует единственный контрол. Обе формы используют full-round токен (`RADIUSES.round`): платформа клампит его до половины меньшей стороны, поэтому квадратный хост читается строгим кругом, а широкий — капсулой; отдельных радиусов у форм нет. Примитив общий, потому что через него проходят четыре поверхности одной страницы плейлиста (острова назад/меню, hero-круги, поле поиска в потоке) — правка заливки/рамки/формы живёт в одном месте. `blurTarget` пробрасывается как есть: заголовочные острова проп не передают (наследуют target провайдера, как таб-бар), hero-круги и поле поиска передают `null`, потому что живут ВНУТРИ `BlurTargetView` страницы (иначе Android-блюр рекурсирует).
- `BlurBackdrop.tsx` + `blurTargets.ts` + `BlurTargetProvider.tsx` + `usePageBlurTarget.ts` — инфраструктура реального Android-блюра: страница публикует свой `BlurTargetView`, провайдер резолвит активный маршрут, поверхности читают target из контекста (см. ниже).

Значения рецепта: `intensity = 5` (почти нулевой блюр — контент за островом читается чётко, стекло едва матовое); полупрозрачная заливка light `rgba(232, 232, 232, 0.75)`, dark `rgba(48, 48, 48, 0.6)` (заливка заметно прозрачная: страница просвечивает сквозь остров, но тело силуэта держится) — мягкий серый между чистым белым/чёрным (сливались с фоном страницы) и прежними `#d0d0d0`/`#505050` (читались слишком серыми), на полпути с уклоном в белый/чёрный; силуэт держат 1px рамка, sheen-полоса (только светлая тема — в тёмной стекло плоское, без белого сияния сверху) и сама плотность заливки; на Android заливка плотнее на `+0.06` (`0.81` / `0.66`, `GLASS.android.fillAlphaBoost`); рамка 1px `rgba(255, 255, 255, 0.25)` / `0.12`; поверх заливки и блюра лежит тематическая wash-подложка (`getGlassWash`: `rgba(255, 255, 255, 0.65)` / `rgba(0, 0, 0, 0.5)`), выравнивающая восприятие стекла по теме над цветными карточками; верхняя sheen-полоса `rgba(255, 255, 255, 0.14) → 0` рендерится на всех платформах. Web живёт по классическому глассморфизму: `blur(1px) saturate(140%)`, заливка-тинт на тех же серых каналах, но чуть ПЛОТНЕЕ нативной заливки: light `rgba(232, 232, 232, 0.8)` / dark `rgba(48, 48, 48, 0.65)` (отличаются только альфы, каналы те же: native — слой заливки над BlurView, web — `backdrop-filter`-лист) и рамка 1px `rgba(255, 255, 255, 0.45)` / `0.15`. Собственных теней у островов, поиска и пилюли нет.

**Иконки и текст на стекле следуют светлости стекла, а не фоновой палитре контента:** на светлом стекле (светлая тема) — `currentTheme.text` (чёрный), на тёмном — `currentTheme.text` (белый). Это правило распространяется на стеклянные острова шапки, hero-круги, поле поиска и его иконки; контраст по палитре обложки сохраняется только у не-стеклянных элементов (play-пилюля, точки меню строк).

**Один прогресс на ось.** Каждая ось морфа нижнего хрома живёт в модульном драйвере на общей фабрике `createAtomMorphDriver`: фабрика `createAtomMorphDriver` (`shared/lib/hooks/atomMorphDriver.ts`) держит одно `makeMutable`-значение и заводит кадровые часы (`shared/lib/hooks/atomMorphClock.ts`) в подписке на атом (в том же тике, что и флип). Прогресс идёт по дельтам кадров с потолком `MAX_FRAME_DELTA_MS` (приём `useMarqueeFrameClock`), поэтому зависший main thread не телепортирует морф в конечное состояние; React-обёртка `useAtomMorphDriver.ts` отдаёт `progress` и settled-флаг для resting-геометрии. Оси: **A** — форма/ширина острова табов (`tabIslandMorphDriver` из `widgets/tab-bar/model/tabIslandMorphDriver.ts`, `isTabIslandCollapsedAtom`, кросс-импорт `widgets/tab-bar/@x/morph.ts`); **B** — открытие поиска (`searchOpenMorphDriver` из `widgets/search-island/model/searchOpenDriver.ts`, `isSearchOpenAtom`); **C** — фокус поля (`.../searchFocusDriver.ts`, `isSearchFieldFocusedAtom`); **✕** — присутствие внешнего крестика (`.../searchCloseDriver.ts`, `isSearchCloseVisibleAtom` = фокус ∨ активный запрос); **D** — «одна линия» бара (`oneLineBarMorphDriver` из `widgets/tab-bar/model/oneLineBarMorphDriver.ts`, `isOneLineBarAtom`; кросс-импорт `widgets/tab-bar/@x/morph`) — одна ось двигает паддинг ряда островов, высоту острова табов и его слотов (68 ⇄ 48), открытие поля поиска и геометрию мини-пилюли. Оси B/C/✕ отдаются наружу через `widgets/search-island/@x/morphDrivers.ts`. Каждая поверхность читает **один и тот же инстанс** значения своей оси, поэтому дрейф поверхностей относительно друг друга невозможен по построению.

Контейнер таб-бара (`floatingContainer`) держит только ряд островов (и отдельный круг поиска в компактной раскладке): в компактной раскладке он прижат к нижнему краю (на web поднимается над полосой visual viewport, на нативе остаётся внизу под клавиатурой), в широкой — плавает под верхней safe-area (`getFloatingContainerStyle`). `elevation: 12` теперь у поднятого слоя, а не у контейнера таб-бара: в компактной раскладке — у ряда островов (остров табов и отдельный круг поиска), в широкой — у самого острова (`floatingIslandElevated`), поэтому ряд остаётся плоским и стекло рисуется только в границах пилюли; корень поддерева плеера (`recoveryOverlay`) несёт `zIndex: 20`, поэтому нижний хром остаётся под плеером — плеер и бар теперь делят stacking context элемента `tabBar`, так что `zIndex` сравнивается с баром (10) напрямую (elevation упорядочивает только внутри групп сиблингов). Прежний `elevation` на контейнере проецировал всё поддерево таб-бара, включая градиент подложки, поверх поддерева плеера: на Android градиент композитился поверх мороза пилюли (темнее в светлой теме, светлее-серый в тёмной), тогда как острова внутри контейнера оставались чистыми — это и был root cause репорта 2026-11-10 (подтверждено непрозрачным красным зондом). Радиусы островов больше не передаются поверхностями — `GlassIsland` сам применяет full-round, который платформа клампит до половины высоты (пилюля/круги любой высоты остаются строгими полу-цилиндрами).

Платформы:

- **iOS** — нативный `BlurView` с `tint` light/dark; refraction уже даёт сам материал, поверх — общая верхняя sheen-полоса.
- **Web** — `expo-blur` на web ограничивает `backdrop-filter` и не даёт нужного контроля, поэтому `GlassSurface` **не рендерит** `BlurView`, а кладёт один слой классического глассморфизма (`getWebGlassStyle(isLight, radius)` из `src/shared/ui/glass/webGlass.ts`): `backdrop-filter: blur(1px) saturate(140%)` (`GLASS.web.backdropFilter`) с плотной полупрозрачной заливкой и рамкой 1px, скруглённый по радиусу хоста. Фильтр эмитится дважды — обычным `backdropFilter` и `WebkitBackdropFilter` для Safari, который понимает только префиксную форму. Тени нет; поверх листа рендерится та же верхняя sheen-полоса (`LinearGradient` web-safe) — световая кромка рефракции. Стиль описан интерфейсом `WebGlassStyle extends ViewStyle`, потому что в типах RN `ViewStyle` этих ключей нет (без `as`). Браузеры без `backdrop-filter` показывают только заливку и рамку — контент под островом остаётся виден. Нативное стекло (expo-blur) не изменилось. См. [web.md](./web.md#стекло-и-backdrop-filter).
- **Android 12+** — реальный backdrop blur (dimezis). `expo-blur` включает его только при `blurTarget` — ref на `BlurTargetView`, **внутри** которого рендерится размываемый контент; сам `BlurView` обязан быть его сиблингом, а не потомком (иначе захватывает сам себя). Поэтому в `BlurBackdrop` (`glass/BlurBackdrop.tsx`) обёрнут корень **каждого экрана, над которым видна нижняя строка**: корневые маршруты таб-группы (`/listen`, `/search`, `/read`, `/more`), вложенные маршруты стеков «Слушать» и «Поиск» (`/listen/playlist`, `/listen/playlist-list`, `/listen/my-playlists`, `/listen/playlist-edit`, `/search/playlist`, `/search/preacher`) и табы админки (`/admin`, `/admin/sections`, `/admin/playlists`, `/admin/sermons`). Списочные экраны админки, открывающиеся из «Главной» (`/admin/covers`, `/admin/tools`, `/admin/flags`, `/admin/users`), — обычные стековые экраны с нативной шапкой: `BlurBackdrop` им не нужен (нижней строки на них нет). На первом `onLayout` экран регистрирует ref нативного target в реестре `glass/blurTargets.ts` по ключу маршрута (`BLUR_TARGET_ROUTES`), `BlurTargetProvider` в `app/(tabs)/_layout.tsx` и `app/admin/(tabs)/_layout.tsx` резолвит `usePathname()` в этот ref и раздаёт через контекст, а `GlassSurface` прокидывает `blurMethod: 'dimezisBlurViewSdk31Plus'` + `blurTarget` только когда ref реально есть. Ключи — точные значения `usePathname()`: Expo Router не включает в pathname групповые сегменты (`(tabs)`) и query-параметры, поэтому маршрут с параметрами (`/listen/playlist?playlist=…`) резолвится по своему стабильному пути. Реестр живёт вне React-дерева: переход между экранами и размонтирование страницы обновляют target без пересоздания островов, `BlurView` перецеливается на лету (`expo-blur` пересоздаёт dimezis-контроллер при смене `blurTarget`). Страница поиска (`/search`) публикует свой target с непрозрачным фоном темы внутри — иначе blur читал бы фон окна (светло-серый в тёмной теме). Весь нижний хром — остров табов, пилюля поиска и мини-пилюля плеера — берёт backdrop через `usePageBlurTarget` (`glass/usePageBlurTarget.ts`): это target страницы по текущему маршруту, одинаковый в любом состоянии. Отдельного target'а у подложки больше нет: прежние `ShadeBlurTarget.tsx`, ключ `BOTTOM_CHROME_SHADE_KEY` и `getChromeBlurTarget` удалены. Хром, размывавший собственную градиентную подложку, получал плоский серый тон — на странице поиска острова выглядели светлее в тёмной теме и темнее в светлой, чем на остальных экранах; теперь у хрома нет собственного градиента, а мороз одинаков везде. Пока target не зарегистрирован (страница ещё не разложена, экран вне нижней строки — детали админки, логин) — tint-фолбэк: `GlassSurface` в этом случае передаёт явный `blurMethod='none'`, а не `dimezis` (иначе `expo-blur` пишет warning и молча откатывается). Тот же явный `none` просит декоративная feather-тень `PillTabs` на странице поиска: у неё нет target по построению. Стекло, которое само рендерится **внутри** target страницы, обязано отказываться от него: поле поиска, его «✕» и трек области передают `blurTarget={null}` (`SearchPageField`, `SearchFieldCancelButton`, `PillTabsScopeTrack`) — device-краш 2026-11-30: BlurView внутри собственного `BlurTargetView` захватывает сам себя, RenderThread рекурсивно строит SkiaDisplayList/RenderNode и умирает с SEGV_ACCERR (12 tombstone'ов), а живой blur на плоской странице под полем ничего не добавлял — остаются заливка, рамка и sheen. Этот же контракт защищён структурно: `BlurBackdrop` оборачивает своё поддерево в `BlurTargetContext.Provider value={null}`, поэтому любое стекло, оказавшееся внутри target страницы (например, острова плавающей шапки плейлиста на широкой раскладке после переноса оверлея в контент), не наследует target и безопасно получает tint-фолбэк вместо само-захвата.
- **Android 11 и ниже** — dimezis на этих API ненадёжен по производительности, поэтому `supportsAndroidBackdropBlur()` (SDK ≥ 31) отключает и обёртку target, и сам метод: остаются подсказки глубины — верхняя внутренняя «sheen»-градиентная полоса `rgba(255,255,255,0.14) → 0` на 40% высоты (`GLASS.android.sheen`, рендерится на всех платформах) и чуть более плотная заливка (`GLASS.android.fillAlphaBoost`, +0.06 к альфе, только Android).

**Живое стекло на морфах (без деградации).** Во время морфов (остров табов, пилюля поиска и мини-плеер) живой блюр продолжается на всех платформах, включая Android 12+ с реально зарегистрированным target: эталон — web, где стекло всегда живое. Статичного фолбэка больше нет: раньше на время морфа стекло Android 12+ подменялось непрозрачной заливкой `currentTheme.background` + tint + sheen + 1px рамка ради бюджета кадров, но сплошная заливка фоном читалась как полностью белая/чёрная плита вместо стекла, и такой вид отвергнут. Если на слабых устройствах бюджет кадров морфов всё же просядет, фолбэк возвращать только полупрозрачным — не сплошной заливкой фоном (см. [debt.md](../debt.md)).

**Мини-пилюля: общее стекло на всех платформах.** Единственная стеклянная подложка плеера — `ContainerGlassLayer` (`ui/ExpandablePlayer/ContainerGlassLayer.tsx`) с тем же общим `GlassSurface`, что и остальные острова: на всех платформах морозит реальную подложку страницы (dimezis-таргет страницы на Android 12+, нативный материал на iOS, `backdrop-filter` на web, tint-фолбэк на Android 11 и ниже) — без панелей и платформенных развилок. В свёрнутом покое слой занимает ровно прямоугольник пилюли и её радиус, поэтому это её стекло; при развороте та же стеклянная подложка кроссфейдится (~100 мс) в нативный flight surface `FlightGlassLayer` (экранный прямоугольник + точные круговые `borderRadius`, без MaskedView, CPU-блюра и SVG-перерисовок), а после settle возвращается blur-слой на статичной resting-раскладке (см. [player.md](./player.md) → «Transform-модель полёта»). Её мороз, как у любого стекла, отражает то, что реально находится за ней (при прокрутке контент уезжает под остров), поэтому полупрозрачность и механизм размытия идентичны кружкам табов и поиска. В режиме тюка под поле поиска подложка едет и гаснет по общему `miniPillOpacitySv`, как и контент пилюли. Все четыре нижних острова рендерятся через общий компонент-рамку `GlassIsland` (`shared/ui/glass`), но у мини-пилюли `showGlass={false}`: хост прозрачный, держит только слот контента, фокус/D-pad и a11y-инерцию, а стекло рисует подложка контейнера — одного `GlassSurface` на весь полёт (без отдельной оболочки-призрака).

**Стекло в нативной шапке.** Острова шапки плейлиста (назад/меню) и кнопки hero — тоже общая стеклянная поверхность, без собственного тинта/рамки: острова идут через `GlassPill` (`shape='circle'` для «назад», `shape='capsule'` для меню), hero-круги — через `HeroGlassButton` поверх того же `GlassPill` (`shape='circle'`), поле поиска в потоке — `GlassPill` (`shape='capsule'`). Острова рендерятся в НАТИВНОЙ шапке, то есть СНАРУЖИ `BlurTargetView` страницы (шапка — сиблинг контента), поэтому наследуют target из `BlurTargetProvider` ровно как таб-бар и мини-пилюля; на широкой раскладке (desktop web, Android TV) те же острова рендерит плавающий `PlaylistFloatingHeader` внутри `BlurBackdrop`, чьё поддерево скрывает провайдер-target и даёт tint-фолбэк (`BlurTargetContext.Provider value={null}`). `blurTarget={null}` обязателен только поверхностям ВНУТРИ target (поле поиска плейлиста, кнопки hero) — иначе BlurView захватывает сам себя. Отступ островов от краёв тоже производный: нативная шапка уже даёт своим подвью ~16 dp, поэтому `PlaylistIslandGlass` измеряет реальный зазор и добавляет только разницу до `SLIDER_REST_INSET`.

**Смена системной темы не сбрасывает геометрию островов.** У всех нижних островов (остров табов, пилюля поиска с её кругом «✕», мини-пилюля плеера) animated-геометрия дублируется последним plain resting-стилем, вычисленным из **settled**-состояния, а не из живых атомов (таб — `getTabIslandRestingStyles` от settled-флагов формы и одной линии (`settledCollapsed`/`settledOneLine` из `useAtomMorphDriver`), поиск — resting-кадр из `getSearchIslandGeometry` по settled-флагам одной линии, открытия, фокуса и крестика, плеер — `getRestingTransformStyle` (resting-transform контейнера) и `getRestingGlassStyle` (resting-layout blur-слоя) от `settledCollapsed`/`settledExpanded`). Причина: `GlassSurface` получает remount-ключ от темы (пересоздание `BlurView` с новым `tint`), Fabric клонирует хост-ноду острова и пере-применяет из shadow tree значения animated-стилей **первого** рендера (Reanimated PropsFilter коммитит только первые значения, а mapper UI-потока не перезапускается — shared value не менялось), поэтому свёрнутый бар откатывался в развёрнутую launch-геометрию до следующего порога скролла. Resting-слой идёт после animated-слоя в массиве стилей и в покое совпадает с ним. **Settled-флаг запаздывает до завершения морфа:** на самом флипе он коммитит СТАРТОВОЕ состояние новой анимации (`!isTarget`), а цель — только по completion; иначе resting-слой красит остров в конечной позиции на кадр раньше анимированного слоя — видимый скачок «прыжок в цель → возврат → морф». Новый флип владеет коммитом сразу, поэтому потерянный или доставленный с опозданием settle прерванного морфа не может подменить геометрию чужой целью. Та же механика и защита, что у плеера (Issue #63, [player.md](./player.md)).

**Стекло требует прозрачного фона под ним.** Стеклянная подложка плеера — слот `ContainerGlassLayer` внутри `ContainerView` — всегда смонтирована: в свёрнутом покое это blur-слой пилюли (`GlassSurface` на статичной resting-раскладке), в полёте — нативный слой `FlightGlassLayer` (экранный прямоугольник с точными круговыми `borderRadius`) с blurhash-фоном `PlayerBackdropContent`. Корень контейнера (`zIndex: 200`, обложка и фуллскрин) теперь прозрачен и не закрашивает её прямоугольник; слои листа (`sheetVisibilityStyle` → `getContainerOpacity`: 0 только при точном `progress = 0`) скрываются только в покое, а подложка остаётся на месте. Отдельной стеклянной оболочки пилюли нет (её собственный fade `miniStyle`/`getMiniPlayerOpacity` удалён вместе с `glassStyle` у `GlassIsland`), поэтому под растущим листом нечему оставаться призраком: поверхность одна и растёт вместе с листом. `getFullscreenContentOpacity` бинарный (1 при `progress > 0`, 0 только в покое); тёмные градиенты краёв (`PlayerEdgeFadesLayer`, смонтированы с первого коммита) и полнооконное затемнение (`backdropStyle`) работают только на хвостовом окне `[0.85, 1]` (`getFlightEndOpacity`, чистая функция прогресса) и лежат НИЖЕ обложки и полноэкранного контента, поэтому обложка и текст не оказываются под тёмным слоем в полёте. Прозрачность держим только в анимированном слое сознательно: React-коммит `opacity: 0` из resting-стиля сработал бы в кадре старта сворачивания и на один кадр погасил бы развёрнутый лист; resting-слой по-прежнему отвечает за геометрию (Issue #63). Новые слои под стеклянной поверхностью не должны закрашивать её прямоугольник. Для остальных стеклянных слоёв правило остаётся в силе.

## Разрешение текущей темы

Функция `resolveTheme(mode, systemTheme, dynamicEnabled)` (`src/shared/ui/theme/model.ts`):

1. если `dynamicEnabled` — пробует `buildDynamicTheme()`, при успехе использует её;
2. иначе `isLight = mode === 'system' ? systemTheme === 'light' : mode === 'light'`;
3. возвращает `LightTheme` / `DarkTheme`.

Та же логика дублируется в `getTheme(mode, systemTheme)` (`constants.ts`, без учёта динамики). `updateThemeBasedOnMode` пересчитывает `currentThemeAtom` из текущих атомов без побочных эффектов.

### Навигационная тема react-navigation (форк expo-router)

Expo Router (эпоха SDK 58+) несёт собственный форк react-navigation (`node_modules/expo-router/build/react-navigation/`) со своим `ThemeContext`. `ThemeProvider` из `@react-navigation/native` на форк не влияет — это другой экземпляр контекста. Правильная точка — сабпас-экспорт `expo-router/react-navigation`, который реэкспортирует `ThemeProvider`, `DarkTheme` и `DefaultTheme` форка.

Без навигационной темы форк рисует светлый `DefaultTheme` (фон `rgb(242, 242, 242)`) в двух местах: элемент `Background` из `elements/Screen.js`, которым обёрнут **каждый** экран — и стековые, и таб-сцены, — и `nativeContainerStyle` нативного стека на iOS. На переходах назад (pop) пересобирающийся или анимирующийся экран на 1–2 кадра показывает этот светлый слой под собой, и полупрозрачное стекло нижних островов (таб-бар, поиск, мини-плеер) читает его как белую вспышку в тёмной теме. То же при выходе из админки — pop корневого стека к табам.

**Мост к теме приложения.** Чистая фабрика `buildNavigationTheme(isLight, currentTheme)` — `src/shared/ui/theme/navigationTheme.ts`; `NavThemeProvider` — `src/shared/ui/theme/NavThemeProvider.tsx`, монтируется в `app/_layout.tsx` внутри `ThemeProvider`. Слот-маппинг:

- `primary`, `background`, `card`, `text` — одноимённые слоты `ThemeColors`;
- `border` → `textMuted`, `notification` → `primary`;
- `fonts` наследуется от базовой темы форка.

Слоты `border` и `notification` в приложении не видны: хром собственный, у экранов явные `headerStyle`/`contentStyle`, поэтому заливка служебных рамок и бейджей нигде не проявляется.

**Android-блюр вспышку не даёт.** В `RenderNodeBlurController` (dimezis, Android 12+) кадры, когда у blur-target ещё нет записанного `RenderNode`, закрашиваются `frameClearDrawable` — это `decorView.background`. Фон окна следует night mode приложения (`Appearance.setColorScheme`), поэтому при тёмной теме приложения эта вспышка тёмная и не видна.

## Синхронизация `Appearance`

`setThemeMode` и `loadThemeMode` вызывают `Appearance.setColorScheme?.(...)` (`'system'` → `'unspecified'`), чтобы системный статус-бар и нативные элементы соответствовали выбранному режиму. При `setSystemTheme` (смена системной темы) `currentThemeAtom` пересчитывается, а `Appearance` не трогается. Опциональный вызов (`?.`) — на `react-native-web` метода `setColorScheme` нет.

## Системный навбар (Android)

- Навбар **всегда прозрачный** (включая область жестовой полоски): фон задаётся edge-to-edge + `android:navigationBarColor` transparent в `styles.xml`, а системная контрастная подложка отключена атрибутами `android:enforceNavigationBarContrast` / `expoEnforceNavigationBarContrast` в `android/app/src/main/res/values/styles.xml` (это то, что генерирует плагин `expo-navigation-bar` на prebuild; `enforceContrast: false` в `app.config.ts`).
- Таб-бар полупрозрачно закрашивает область навбара: размытый `BlurView` (`CustomTabBar`) с `paddingBottom: getBarBottomPadding(bottom)` покрывает и ряд кнопок, и полосу инсета — контент скроллится под полупрозрачную полосу (glass-эффект).
- Цвет кнопок/иконок следует теме приложения: тёмные глифы на светлой теме, светлые на тёмной. Реализовано в `ThemeProvider` (эффект по `isLight`): `NavigationBar.setStyle(isLight ? 'dark' : 'light')` — только Android, обёрнут в try-catch + `reportError` (косметика не должна ронять приложение).
- Требует нативной пересборки (`yarn run:android` / EAS build) — модуль и плагин применяются на этапе prebuild; атрибуты контраста закоммичены в `android/` (см. выше), поэтому работают и без повторного prebuild.
- **QA:** проверять на физическом устройстве — на эмуляторе Android 15 известный баг скрима (см. документацию `expo-navigation-bar`).

## Скроллбары на web

`ThemeProvider` (эффект только при `Platform.OS === 'web'`) прокидывает цвета активной темы в CSS-переменные `--sp-scrollbar-thumb` (`currentTheme.textMuted`), `--sp-scrollbar-thumb-hover` (`currentTheme.text`) и `--sp-focus-color` (`currentTheme.primary`) на `document.documentElement`. Там же он красит фон `documentElement` и `body` в `currentTheme.background` — перекрывая статичный бренд-фолбэк `#f16031` из `public/index.html`, чтобы тёмная тема не мигала светлым в зоне overscroll. Сами правила `::-webkit-scrollbar*` / `scrollbar-width` / `scrollbar-color`, перекраска штатного UA-фокус-кольца в `--sp-focus-color` (`<style id="sp-focus-outline">`: только `outline-color`, геометрия UA не трогается) и сброс `html`/`body` (`overflow: hidden`, `overscroll-behavior: none`) — в `public/index.html` (фолбэк — нейтральный серый / бренд-цвет). Переключение светлая/тёмная перекрашивает скроллбары, фон и фокус-кольца автоматически. Подробнее — [web.md](./web.md#скроллбары).

Тот же эффект синхронизирует `<meta name="theme-color">` с `currentTheme.background` (хелпер `syncThemeColorMeta`): статус-бар/тулбар Chrome на Android следуют теме, а не статичному бренд-акценту. До загрузки JS в `public/index.html` стоят два scheme-scoped значения (`#ffffff` / `#000000`) — правильный цвет уже на первом кадре. Подробнее — [web.md](./web.md#цвет-системных-панелей-браузера-theme-color).

## Настройки

Компоненты — `src/pages/settings/ui/`:

- `ThemeDialog.tsx` — модальное окно выбора темы (на web закрывается по `Escape` — слой в общем стеке Escape `shared/lib/escape-key`, см. [web.md](./web.md#клавиатура-полноэкранного-плеера-web));
- `ThemeSelector.tsx` + `ThemeSelectorOption.tsx` + `themeOptions.ts` — список режимов (light/dark/system);
- `DynamicColorsItem.tsx` — чекбокс Material You (рендерится только при `isMaterialYouSupported()`);
- `SettingsScreen.tsx` собирает пункты настроек.

## Связанные документы

- [state.md](./state.md) — атомы темы в карте состояния
- [../screens/settings.md](../screens/settings.md) — экран настроек
- [storage.md](../contracts/storage.md) — ключи `theme_mode` / `dynamic_colors`
