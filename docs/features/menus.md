# Меню (dropdown)

**Слой:** `shared/ui/menu`, `shared/lib/arrow-group` (`menuArrowFocus.lib.ts`), потребители в `entities/track-list`, `pages/*`, `widgets/expandable-player`
**Статус:** готов (веб- и тач-поведение проверено в тестах; визуальная проверка на дев-сервере и ТВ-смоук — в [`debt.md`](../debt.md) → «Меню (dropdown)»)

Единое ядро выпадающих меню приложения: контекстное меню строки трека, меню в шапках (плейлист, офлайн, история, настройки, админка), меню плеера и широкой мини-пилюли. Редизайн в стиле iOS Music: плитки быстрых действий (primary-сетка), секции с подзаголовками и inset-разделителями, быстрое ease-out раскрытие от якоря без пружинного овершута, схлопывание при закрытии и «желейный» rubber-band drag у меню, помещающихся без внутреннего скролла. На TV анимации и жесты отключены — меню появляется и исчезает мгновенно, фокус ведёт нативный движок.

## Карта ядра

| Файл (`src/shared/ui/menu/`) | Роль |
| --- | --- |
| `AnchoredDropdown.tsx` | Примитив-портал: измерение якоря (`measureInWindow`), пересчёт позиции при ресайзе/`tick`, сборка геометрии, presence, анимаций, Escape (web) и TV-фокуса |
| `AnchoredDropdown.types.ts` | Пропсы примитива (`anchor`, `anchorRef`, `placement`, `gap`, `gridItemCount`, `returnFocusRef`, `menuStyle`) |
| `AnchoredDropdownContent.tsx` | Хром `Modal`: прозрачный `Modal`, `GestureHandlerRootView` (вне TV), `MenuBackdrop` и анимированная поверхность; на TV без gesture-root и pan-жеста |
| `AnchoredMenuSurface.tsx` | Абсолютно позиционированная `Animated.View`-поверхность: `onLayout`-замер, arrow-focus пропсы, `GestureDetector` или `MenuFocusTrap`, сброс `FocusRingSurfaceProvider` на тему; клип по скруглённым границам, внутренняя `Animated.View`-обёртка контента (сдвиг при over-drag) и слой `MenuTouchGlow` (вне TV) |
| `MenuTouchGlow.tsx` | Мягкая белая дымка под пальцем во время drag на всю ширину меню и шире: круг диаметром ширина меню × 1.3 (`MENU_TOUCH_GLOW_SIZE_RATIO`, до первого замера — `MENU_MAX_WIDTH × 1.3`, хелпер `getMenuTouchGlowSize`), `backgroundImage: radial-gradient` — пологое плато без яркого центра (стопы 0.20 → 0.16 → 0.10 → 0.04 → 0), позиция/прозрачность из shared values, `pointerEvents='none'` |
| `MenuBackdrop.tsx` | Прессуемый фон (закрытие, `hapticLight` на press-in) и анимированный dim-слой затемнения |
| `MenuDropdown.tsx` | Рендер модели меню поверх примитива (`placement='above'` по умолчанию, `minWidth: 180`, `maxWidth: 320` — `MENU_MAX_WIDTH`, стиль поверхности: радиус 28, тень, `elevation`) |
| `MenuDropdownContent.tsx` | Раскладка: закреплённая `MenuPrimaryGrid` сверху (под ней hairline-разделитель, если ниже есть строки) + `ScrollView` строк с `MenuGroupDivider` между КАЖДОЙ парой соседних строк (N−1, границы секций — один разделитель, без двойных); плоский `items` идёт перед группами |
| `MenuDropdownItem.tsx` | Строка меню: колонка иконки, заголовок, опциональный `subtitle`; без `subtitle` — компактная однострочная (вертикальный padding 10, `minHeight` 44), с `subtitle` — двухстрочная (padding 16); на web `role='menuitem'` |
| `MenuPrimaryGrid.tsx`, `MenuPrimaryActionTile.tsx` | Сетка до 3 плиток в ряд (лишние отбрасываются) с иконкой над подписью; каждая плитка рендерится в uniform-ячейке `flex: 1` (плитка сама без `flex`), поэтому любая обёртка `renderPrimaryAction` сохраняет равную ширину; плитка — `PressableButton` с `role='menuitem'` на web; подпись плитки несёт `android_hyphenationFrequency='normal'` (Android переносит длинные подписи по слогам, как Apple Music) |
| `MenuGroupDivider.tsx` | Hairline-разделитель между строками: слева сдвиг 52 (выровнен с заголовками строк), справа отступ 16 (равен горизонтальному padding строк — линия заканчивается там же, где контент), цвет `theme.text` при `opacity` 0.15 |
| `menuTypes.ts` | `MenuDropdownModel`, `MenuItem`, `MenuPrimaryAction` (иконки разветвлены по семейству: `ionicons` vs `material-community`) |
| `computeMenuPosition.ts` | Чистая геометрия: `computeMenuPosition` (выше/ниже, клампы в окно с зазором `gap`) и `getMenuMaxHeight` (`height − 2*gap`) |
| `computeMenuEntrance.ts` | Чистые формулы входа: `computeEntranceTransform`, `computeMenuPivot` (пивот у якоря) |
| `computeMenuAnimation.ts` | Чистые формулы drag/rubber-band: `computeJelly` (деформация; знак ширины по направлению тяги: вниз — сужение, вверх — расширение), `rubberBandOffset` (контейнер, pinned) и `contentRubberBandOffset` (контент, pinned) — без free-travel |
| `useMenuPivot.ts` | Пивот входа от центра якоря к центру меню |
| `useMenuAnimations.ts`, `useMenuAnimatedStyles.ts`, `runMenuClose.ts` | Модель анимаций одной поверхности (вход/выход/затемнение/drag/jelly/touch glow) и композиция `useAnimatedStyle` |
| `useMenuDragValues.ts` | Стабильный bundle drag-shared-values (`dragY`, `contentY`, `jelly*`, `glow*`) для gesture/style worklet'ов |
| `useMenuPresence.ts` | Фазы жизни `'open' \| 'closing' \| null` и одноразовый запуск выхода с guard'ом от повторного закрытия |
| `createMenuPanGesture.ts`, `useMenuPanGesture.ts` | Вертикальный pan-жест с двухслойным rubber-band (контейнер ≤10 px, контент ≤30 px), jelly и touch glow (только у меню без внутреннего скролла и не на TV) |
| `menuViewport.ts`, `useViewportSync.ts` | Web: поправка visual → layout вьюпорта (WebKit) и подписка на `visualViewport`/`resize`, пока меню открыто |
| `useTvMenuFocus.ts`, `MenuFocusTrap.tsx` | TV: одноразовый `hasTVPreferredFocus` после первого ненулевого layout, `TVFocusGuideView` с `autoFocus` и всеми `trapFocus*`, возврат фокуса на триггер при закрытии |
| `menuConstants.ts` | Константы: радиус 28, максимальная ширина меню `MENU_MAX_WIDTH` = 320, стартовый масштаб 0.2, затемнение 0.25, тайминги входа/выхода (scale 220 мс, corner morph 340 мс, ease `inOut(quad)`), хореография прозрачности (вход: старт 0.5 → непрозрачный за 30 мс; выход: удержание 0.85 → 0.4), тайминги фейда триггера (открытие delay 25/60 мс, закрытие delay 150/70 мс) и touch glow (диаметр = ширина меню × 1.3, fade 100/150), bulge-амплитуды 26/10 px и кэп круга 60, кэпы rubber-band (контейнер 10 px, контент 30 px), детерминированный settle (без пружин): коэффициент овершута 0.35 (offset, кэпы 8/20 px) и 0.4 (deform), фазы 140/160 мс, лимит 3 плитки |
| `anchoredDropdownStyles.ts`, `anchorRect.ts` | Стили хрома портала (включая kernel-кап `maxWidth: MENU_MAX_WIDTH` поверхности каждого anchored-меню) и тип `AnchorRect` |

Публичный API слайса (`index.ts`): `AnchoredDropdown`, `MenuDropdown`, `MenuGlassBody`, `MenuGroupDivider`, `MenuTouchGlow`, `computeMenuPosition`, `getMenuViewport`, `useMenuAnimations`, `useMenuPresence`, `useMenuTriggerFade` и типы `AnchorRect`, `MenuItem`, `MenuDropdownModel`, `MenuPrimaryAction`.

## Модель данных

`MenuDropdown` принимает либо `groups` (массив секций), либо легаси-`items` (рендерится как одна ведущая группа), плюс `primaryActions` — до трёх плиток быстрых действий. Иконка выбирается семейством (`iconFamily`): по умолчанию `ionicons`, для `material-community` семейство обязательно — типы не дают перепутать имена глифов.

```ts
import { MenuDropdown, type MenuDropdownModel } from 'shared/ui/menu'

const menu: MenuDropdownModel = {
  primaryActions: [
    { icon: 'add-circle', label: 'Добавить', onPress: addToPlaylist },
    { icon: 'heart-outline', label: 'Избранное', onPress: toggleFavorite },
    { icon: 'share-outline', label: 'Поделиться', onPress: openShare },
  ],
  groups: [
    [{ icon: 'cloud-download', text: 'Добавить в офлайн', onPress: toggleCache }],
    [
      {
        icon: 'time-outline',
        onPress: openHistory,
        subtitle: 'Последние прослушивания',
        text: 'История прослушивания',
      },
    ],
  ],
}

<MenuDropdown anchor={anchor} visible={visible} onClose={close} {...menu} />
```

- Плиток в сетке максимум `MENU_MAX_PRIMARY_ACTIONS` (3): лишние `primaryActions` отбрасываются при рендере, а сборщики раскладки (например, `trackMenuLayout.ts`) сами переносят переполнение в строки.
- `renderItem` / `renderPrimaryAction` — опциональные обёртки строки/плитки (онбординг-таргеты: `OnboardingTarget`). `renderPrimaryAction` получает плитку уже внутри ячейки `flex: 1` от `MenuPrimaryGrid`, поэтому обёртка без собственного flex (например, измерительный `View` онбординга) не ломает равную ширину плиток.
- Деструктивные пункты не красятся в красный: все пункты используют общий `theme.text` (см. [`decisions.md`](../decisions.md) → «Other fixed decisions»).
- `MenuDropdownItem` после `onPress` вызывает `onClose`; disabled-пункты не вызывают действие и получают `opacity: 0.5`.

## Позиционирование и максимальная высота

- Якорь измеряется `measureInWindow` и пересчитывается при ресайзе/`tick`, пока меню открыто (`anchorRef`). Web-специфика (viewport-fixed `Modal`, visual/layout-вьюпорт WebKit, `getMenuViewport`) — в [`web.md`](./web.md) → «Позиционирование меню (дропдауны) на web».
- `computeMenuPosition(anchor, menuSize, windowSize, gap, placement)` — чистая функция: предпочитает сторону `placement` (`above` по умолчанию, `below` у кнопок верхних шапок), перекидывает на другую, если не помещается, и клампит `top`/`right` так, чтобы меню с зазором `gap` (4 px) не выходило за вьюпорт.
- `getMenuMaxHeight(viewport, gap)` = `height − 2*gap` ограничивает `maxHeight` поверхности: длинные меню прокручиваются внутренним `ScrollView` (стиль `flexShrink: 1`, не `flex: 1` — контейнер auto-height), а сетка primary-действий остаётся закреплённой сверху и не скроллится.
- **Максимальная ширина** (`MENU_MAX_WIDTH` = 320, Apple Music-стиль): меню не растёт бесконечно от длинных подписей — `maxWidth` стоит в kernel-стиле поверхности (`getAnchoredSurfaceStyle`, `MenuDropdown` `styles.menu`) и на painted-контейнере шторки плеера (`PlayerMenu.styles.menuContainer`); длинные подписи строк переносятся внутри поверхности, а плитки на Android дополнительно переносятся по слогам (`android_hyphenationFrequency='normal'` на подписи `MenuPrimaryActionTile`; на web CSS-переносы не используются — RNW `hyphens` не поддерживает).
- Пока высота не измерена, поверхность имеет `opacity: 0` и `pointerEvents='none'` (`isMeasured`/`isOpen`); на TV в этот момент к `Animated.View` не применяется анимированный стиль, чтобы не перебить гейт.

## Анимации (Reanimated)

Одна поверхность меню = `scale` / `opacity` / `dimOpacity` + drag-значения (`dragY`, `contentY`, `jellyScaleX/Y`, `jellyRadius`) + touch glow (`glowOpacity`, `glowX`, `glowY`). Worklet-формулы живут в `computeMenuEntrance.ts` и `computeMenuAnimation.ts` и покрыты юнит-тестами.

- **Вход (one-surface morph «кнопка → пузырь → меню»):** меню растёт ИЗ кнопки-триггера, а кнопка и меню — одно поверхность в двух состояниях. После первого ненулевого `onLayout` (`menuHeight > 0`, `hasOpened`-guard) стартовый масштаб вычисляется по якорю: `startScale = clamp(anchorRect.width / menuWidth, 0.15, 0.9)` (fallback 0.2, если ширина якоря/меню неизвестна) — пузырь в старте совпадает по ширине с кнопкой и сидит пиксельно над ней (пивот `translate = (1 − scale) × (anchorCenter − menuCenter)`, `computeMenuEntrance.ts`). Рост — `scale: startScale → 1` через `withTiming(220 мс, Easing.out(Easing.cubic))` (без пружинного овершута), `opacity` на старте мгновенно ставится в 0.5 (пузырь появляется НА кнопке полупрозрачным кружком, без фейда из 0) и затем за 30 мс доходит до 1 — непрозрачность наступает в первые ~5% таймлайна, оставшиеся ~95% — видимый непрозрачный рост; `dimOpacity` 0 → 0.25 за 150 мс. Триггер при этом гаснет с задержкой (opacity 1→0, `withDelay(25, withTiming(0, 60))`, хук `useMenuTriggerFade`): кнопка остаётся видимой, пока пузырь её не накроет, и растворяется под ним; триггер остаётся смонтированным (layout/якорь стабильны).
  - **Форма «кружок кнопки → скруглённый прямоугольник»:** углы в собственной (немасштабированной) системе координат элемента (border-radius масштабируется вместе с transform, поэтому визуальный радиус = `corner * scale`). Морф углов ведёт СВОЙ shared-value `cornerS` (1 = круг → 0 = покой) на отдельном, более медленном таймлайне `MENU_ENTRANCE_CORNER_MS = 340` мс с ease `inOut(quad)`: scale садится за 220 мс, а gooey-вздутие и осадка углов продолжаются ещё ~120 мс и видны после приземления масштаба. На старте (`s=1`) все четыре угла = `min(menuHeight/2, 60)` — визуально круг поверх кнопки; к покою (`s=0`) сходятся к 28. Mid-flight накладывается gooey-вздутие чередующихся углов (`±26/±10` × `sin(s*π)`) и антифазный wobble `scaleX/Y *= 1 ± 0.04*sin(s*2π)` (тоже от `cornerS`). Формула: `corner_i = lerp(menuHeight/2, 28, 1−s) + bulgePhase_i + jellyDelta`. Все углы — long-form (`border*Radius`), без shorthand.
  - **Кроссфейд иконка ↔ пункты:** контент меню (строки) проявляется поздно в раскрытии — opacity контента = `smoothstep` по `s` (0 при `s > ~0.55`, 1 к `s ≈ 0.2`), то есть иконка уже погасла, когда появляются пункты; на закрытии симметрично. Материал стекла (`MenuGlassBody`) постоянный по всему морфу (только контент фейдится).
- **Выход (обратное зеркало входа):** `runMenuClose` схлопывает `scale` к `startScale` через `withTiming(220, Easing.in(Easing.ease))`, затемнение гаснет за 150 мс; `opacity` держится на 1 большую часть схлопывания (первые 85% = 187 мс), а в последней растяжке (33 мс) пузырь становится полупрозрачным — `withDelay(187, withTiming(0.4, 33))`; триггер возвращается под ним (`withDelay(150, withTiming(1, 70))` из `useMenuTriggerFade`) — кнопка появляется, когда сжимающийся пузырь доходит до неё. Размонтирование — по `finished`-колбэку анимации `opacity` (delay + fade = 220 мс, конец схлопывания) через `scheduleOnRN` (не синхронный вызов JS из worklet'а). Прерывание (`finished=false`) не вызывает `done`.
- **Фазы жизни:** `useMenuPresence` держит `'open' | 'closing' | null`; `requestClose` срабатывает только в `'open'`, все close-триггеры (фон, web Escape, аппаратный Back/`Modal.onRequestClose`, повторный `onClose`) во время `'closing'` игнорируются — второй анимации и повторного открытия нет. Стрелочная навигация (`useMenuArrowFocus`) взводится только в фазе `'open'` — в `'closing'` стрелки уже не маршрутизируются (у `AnchoredDropdown` и `PlayerMenuSheet` одинаково).
- **Pinned rubber-band (iOS-стиль, два слоя):** pan-жест (`Gesture.Pan`, `activeOffsetY ±15`, `failOffsetX ±15`) существует только когда `!isTV && menuHeight < viewportHeight − 2*gap` — меню помещается без внутреннего скролла. Свободного 1:1-хода НЕТ: меню визуально «пришпилено». С первого пикселя drag — rubber-band с демпфированием 30 % от сырого смещения: контейнер `rubberBandOffset(dragPx)` ограничен 10 px, контент `contentRubberBandOffset(dragPx)` скользит внутри до 30 px (контент опережает контейнер), деформация `computeJelly` — прогресс `clamp(overDrag/60, 0, 1)`, `k = 0.08p`, `scaleY = 1 + k`, радиус `28 × (1 + 0.5p)`. Ширина зависит от направления тяги: вниз — сужение (`scaleX = 1 − k`), вверх — расширение (`scaleX = 1 + k`); высота всегда растёт. Отпускание: детерминированный двухфазный возврат БЕЗ пружин (`withSequence` из двух `withTiming`) — ровно один овершут мимо покоя, затем возврат, без повторных колебаний и нечувствителен к настройке пружин. Offsets (контейнер/контент): фаза 1 — в противоположную тяге сторону на `clamp(0.35·|offset|, 0, 8)` px (контейнер) / `clamp(0.35·|offset|, 0, 20)` px (контент), `140 мс, Easing.out(Easing.cubic)`; фаза 2 — в покой `0`, `160 мс, Easing.inOut(Easing.quad)`. Deform (scaleX/scaleY/radius) — та же конструкция: сквозь покой на 40% смещённой дельты (`1 − 0.4·(scaleX − 1)`, `1 − 0.4·(scaleY − 1)`, `28 − 0.4·(radius − 28)`), затем обратно в `1/1/28`. Константы — `MENU_SETTLE_OVERSHOOT_*` / `MENU_SETTLE_RETURN_*` в `menuConstants.ts`. Закрытие меню (`runMenuClose`) по-прежнему схлопывается `withTiming` с completion-колбэком (от него зависит размонтирование).

  | Перетяг | Контейнер (доп.) | Контент (доп.) | scaleX | scaleY | радиус |
  | --- | --- | --- | --- | --- | --- |
  | Тянем вниз | ≤10 px (сразу rubber-band) | ≤30 px | `1 − k` (сужается) | `1 + k` | `28 × (1 + 0.5p)` |
  | Тянем вверх | ≤10 px (сразу rubber-band) | ≤30 px | `1 + k` (расширяется) | `1 + k` | `28 × (1 + 0.5p)` |
  | Покой | 0 | 0 | `1` | `1` | `28` |
- **Touch glow:** во время активного pan-жеста (после `onStart`) под пальцем появляется мягкая белая дымка на всю ширину меню и шире: диаметр круга = измеренная ширина поверхности × `MENU_TOUCH_GLOW_SIZE_RATIO` (1.3; до первого замера — `MENU_MAX_WIDTH × 1.3`), центр по точке касания (`translateX/Y = glow − diameter/2`), градиент `radial-gradient(circle at center, ...)` — низкий пологий профиль без горячего центра (0.20 на 0%, 0.16 на 30%, 0.10 на 55%, 0.04 на 80%, 0 на 100%, как в iOS-референсе). Позиция следует за `event.x`/`event.y` в локальных координатах поверхности, `opacity` 0 → 1 за 100 мс на старте и → 0 за 150 мс на `onFinalize` (worklet-драйв shared values, без JS-состояния). Свечение шире поверхности и выходит за её края, но обрезается `overflow: 'hidden'` скруглённых границ — видимая часть и есть ровная дымка на всю ширину; `pointerEvents='none'`; на TV не рендерится, у скроллящихся (без pan) меню прозрачность остаётся 0.
- **Длинные меню** (переполнение по `maxHeight`) получают нативный внутренний скролл вместо drag/jelly — pan/scroll-конкуренции нет (долг — [`debt.md`](../debt.md) → «Меню (dropdown)», jelly-over-scroll).
- **TV:** анимации отключены (значения покоятся на полном масштабе/непрозрачности — поверхность сразу непрозрачна, без старта с 0.5; затемнение сразу 0.25; триггер скрывается и возвращается мгновенно, `useMenuTriggerFade` без тайминга), закрытие синхронное, pan-жест не монтируется, `GestureHandlerRootView` не оборачивает `Modal`.
- **Материал поверхности:** `MenuGlassBody` (`src/shared/ui/menu/MenuGlassBody.tsx`) рендерит стеклянные слои как `pointerEvents='none'` absolute-fill; родитель клипует по анимированному радиусу. **TV** — сплошной непрозрачный `theme.surface` (без blur) ради стабильности perf/focus. **Web** — реальное CSS-стекло через тот же `getWebGlassStyle`/`webGlass.ts`, что и острова (`GlassSurface`): `backdrop-filter: blur(1px) saturate(140%)` (+ `-webkit-`), полупрозрачный tint и hairline-рим (`GLASS.web.*`) + theme-wash (`getGlassWash`) для читаемости; рим получает `radiusStyle` (анимированный `menuRadiusStyle`) и следует за скруглением поверхности на всём droplet-морфе, поэтому клип родителя его не режет. Фокус-кольцо строк меню инсетится на 8 px (`MENU_FOCUS_RING_INSET` через `FocusRingSurfaceProvider ringInset`) — flush-кольцо обрезалось бы скруглённым `overflow: hidden` поверхности; остальные поверхности сохраняют inset 0. Фича-гейт: `CSS.supports('backdrop-filter'|'-webkit-backdrop-filter', 'blur(1px)')` — при отсутствии поддержки fallback на полупрозрачную подложку (`theme.surface`, opacity 0.72). Прецедент/цена фильтра на web уже приняты островами; blur блюрит и dim-подложку под меню — это и есть liquid-glass. **Native (iOS/Android)** — `BlurView` (iOS — реальный backdrop blur; Android без target — только tint) + полупрозрачный tint поверхности темы + wash, чтобы текст читался поверх dim-бэкдропа. Тон — токены темы (`useTheme`).

  > **Почему dim, а не «молочный» blur-материал:** реальный системный frosted-material (iOS `UIVisualEffectView`) делал подложку молочной и шумной. Дефолт — мягкое затемнение (`MenuBackdrop`, dimOpacity 0.25) + стеклянная подложка. На web стекло настоящее (CSS backdrop-filter, как у островов), но лёгкое (blur 1px) и поверх dim — контент читается.

### Паритет PlayerMenuSheet

`PlayerMenuSheet` (меню полноэкранного плеера / anchored-вариант, без `Modal`) использует тот же kernel (`useMenuAnimations`/`useMenuPresence`/`computeMenuPosition`), тот же контракт вьюпорта (`getMenuViewport` + `useWindowDimensions` fallback) и рендерит полный набор эффектов: `MenuTouchGlow` + `contentAnimatedStyle` на обёртке контента + анимированный радиус (`menuRadiusStyle`, long-form corners) на узле, который реально рисует фон (`PlayerMenuContent`, `overflow: hidden`), а не на прозрачном wrapper; покойный радиус (28) приходит из того же kernel-стиля `menuRadiusStyle`. Поэтому droplet-вход, pinned rubber-band, glow и морф радиуса видны и здесь. Строки меню плеера (`PlayerMenuRow` в `PlayerMenuItems`/`PlayerSpeedMenu`) следуют тому же компактному виду и per-item разделителям, что и `MenuDropdownItem`/`MenuDropdownContent`: без вторичного текста — компактная однострочная строка (padding 10, `minHeight` 44), с вторичным — двухстрочный padding 16, между соседними строками — inset hairline `MenuGroupDivider` (в основном списке — соседями между обёртками `OnboardingTarget`, не внутри них). Основной список меню плеера (`PlayerMenuItems`) возглавляет та же **primary-сетка `MenuPrimaryGrid` + `MenuGroupDivider`**, что и у дропдауна: ровно три плитки «Добавить · Избранное · Поделиться» (далее разделитель, затем строки Подробнее / кэш / Скорость / Настройки звука / удаление из плейлиста; дублирующих строк «Поделиться проповедью» и «Добавить в плейлист» нет).

## Фокус и навигация

- **Web-клавиатура:** `useMenuArrowFocus` (`shared/lib/arrow-group`) вешает roving-модель на пункты меню; при клавиатурной модальности открытие фокусирует первый `menuitem`, открытие тапом/кликом — нет. `←`/`→` ровят внутри сетки primary-действий с заворотом, `↑`/`↓` мостят сетку ↔ секции (`menuArrowFocus.lib.ts`); `Tab` выходит из меню, `role='menu'`/`role='menuitem'`. Подробности — [`tv-navigation.md`](./tv-navigation.md) → «Группы стрелок и меню».
- **TV:** `MenuFocusTrap` (`TVFocusGuideView` с `autoFocus` и всеми `trapFocus*`) удерживает фокус внутри меню; одноразовый `hasTVPreferredFocus` взводится после первого ненулевого layout (`useTvMenuFocus`), закрытие возвращает фокус на триггер через `returnFocusRef` (`requestNativeFocus`). Сетка плиток и строки обходятся нативным пространственным `FocusFinder` (явных `nextFocus*`-тегов у пунктов меню нет). Полное описание TV-фокуса меню — [`tv-navigation.md`](./tv-navigation.md) → «Фокус меню на TV»; смоук 2D-сетки на устройстве — [`debt.md`](../debt.md) → «Меню (dropdown)».
- **Возврат фокуса на web** после закрытия меню, открытого с клавиатуры, не реализован (фокус падает на `body`) — также в [`debt.md`](../debt.md) → «Меню (dropdown)».
- **Web Escape:** `AnchoredDropdown` регистрирует слой в общем стеке `shared/lib/escape-key` (`useEscapeKey`, только web, пока меню открыто). Backdrop'ы меню `tabIndex={-1}`/`focusable={false}` и в Tab-цикл не входят (см. [`web.md`](./web.md)).

## Потребители

| Потребитель | Что открывает |
| --- | --- |
| `src/entities/track-list/ui/TracksListItemContextMenu.tsx` (раскладка — `trackMenuLayout.ts`) | Контекстное меню строки трека (долгий тап / правый клик на десктоп-вебе / `MENU` на TV): сетка «Добавить / Избранное / Поделиться», секции с подзаголовками, кэш-действие всегда строкой, последняя строка «Подробнее», модалки «Поделиться» и «Подробнее» |

### «Подробнее» в меню строки

Последняя строка контекст-меню строки трека (после всех групп; есть только у строк с `shareSermon`-снапшотом проповеди) — plain-`MenuItem` с иконкой `information-circle-outline` и текстом «Подробнее». Нажатие закрывает меню (стандартный `onClose` пункта) и открывает **`SermonDetailsModal`** (`shared/ui/sermon-details-modal`, на базе общего `Modal` + `ModalHeader`, по прецеденту `SermonShareModal`): заголовок «Подробнее о проповеди „{title}“», тело — только информационные поля без запуска воспроизведения: «Описание» (текст), «Проповедник» (`artist`), «Писание» (форматированная ссылка `formatSermonReference`), «Длительность» (`formatDurationText`); отсутствующие поля скрыты, пустой набор — «Нет информации». Полезная нагрузка собирается `buildSermonDetails` (`entities/track-list/ui/sermonDetails.ts`) из `SermonShape` строки (`shareSermon` расширен с `{id,title}` до `SermonShape`); даты в `SermonData` нет, поэтому поле не выводится. Проп `shareSermon` передают `TracksListItemMenuHost` (снапшот `sermon` строки) и `PlayerMenuAnchor` (`audio`), поэтому «Подробнее» доступно и в меню играющей проповеди полноэкранного плеера.
| `src/pages/playlist/ui/PlaylistHeaderMenuDropdown.tsx` | Меню шапки плейлиста: группы пунктов, строки с `OnboardingTarget` для тура |
| `src/pages/offline/ui/OfflineHeaderMenu.tsx` | Меню офлайн-библиотеки: «Воспроизвести всё», очистка кэша (с подтверждением) |
| `src/pages/history/ui/HistoryHeaderMenuDropdown.tsx` | Меню истории: «Очистить историю» (легаси-`items`) |
| `src/pages/settings/ui/SettingsHeaderMenu.tsx` | Меню шапки настроек: вход/выход администратора (легаси-`items`) |
| `src/pages/admin-home/ui/AdminHomeUserMenu.tsx` | Меню пользователя админки: «Выйти из аккаунта», `placement='below'` |
| `src/pages/admin-playlist-detail/ui/PlaylistSermonsMenu.tsx` | Меню проповедей плейлиста в админке: «Установить обложки из плейлиста» |
| `src/widgets/expandable-player/ui/PlayerMenu/PlayerMenuSheet.tsx` | `PlayerMenu` (полноэкранный плеер и anchored-вариант): переиспользует `useMenuAnimations`/`useMenuPresence`/`computeMenuPosition` без `Modal` (абсолютное позиционирование в контейнере плеера; dim-инсеты подложки считаются от измеренного якоря и окна, чтобы покрывать весь вьюпорт на широком web, см. [`web.md`](./web.md)) |
| `src/widgets/expandable-player/ui/ExpandablePlayer/MiniPlayerMenuAnchor.tsx` | ⋯ широкой мини-пилюли: `PlayerMenu` внутри `AnchoredDropdown` |

## Долги и решения

- Долги меню: [`debt.md`](../debt.md) → «Меню (dropdown)» — jelly только без внутреннего скролла, ТВ-смоук 2D-сетки, возврат фокуса на web, визуальная проверка вёрстки длинных меню на дев-сервере.
- Решения: [`decisions.md`](../decisions.md) → «Other fixed decisions» — dim-затемнение вместо blur-материала, `GestureHandlerRootView` внутри `Modal`, jelly только для меню без скролла, единый цвет деструктивных пунктов.
- Связанные документы: [`web.md`](./web.md) («Позиционирование меню (дропдауны) на web»), [`tv-navigation.md`](./tv-navigation.md) («Группы стрелок и меню», «Фокус меню на TV»).
