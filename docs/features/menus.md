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
| `MenuTouchGlow.tsx` | Мягкое белое радиальное свечение под пальцем во время drag: круг 120 px (`backgroundImage: radial-gradient`, `pointerEvents='none'`), позиция/прозрачность из shared values |
| `MenuBackdrop.tsx` | Прессуемый фон (закрытие, `hapticLight` на press-in) и анимированный dim-слой затемнения |
| `MenuDropdown.tsx` | Рендер модели меню поверх примитива (`placement='above'` по умолчанию, `minWidth: 180`, стиль поверхности: радиус 22, тень, `elevation`) |
| `MenuDropdownContent.tsx` | Раскладка: закреплённая `MenuPrimaryGrid` сверху + `ScrollView` групп строк с `MenuGroupDivider` между группами; плоский `items` — одна ведущая группа |
| `MenuDropdownItem.tsx` | Строка меню: колонка иконки, заголовок, опциональный `subtitle`; на web `role='menuitem'` |
| `MenuPrimaryGrid.tsx`, `MenuPrimaryActionTile.tsx` | Сетка до 3 плиток в ряд (лишние отбрасываются) с иконкой над подписью; каждая плитка рендерится в uniform-ячейке `flex: 1` (плитка сама без `flex`), поэтому любая обёртка `renderPrimaryAction` сохраняет равную ширину; плитка — `PressableButton` с `role='menuitem'` на web |
| `MenuGroupDivider.tsx` | Hairline-разделитель со сдвигом 52 (выровнен с заголовками строк) |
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
| `menuConstants.ts` | Константы: радиус 22, стартовый масштаб 0.2, затемнение 0.25, тайминги входа/выхода и touch glow (размер 120, fade 100/150), кэпы rubber-band (контейнер 10 px, контент 30 px), settle-пружина (`damping: 24, stiffness: 380`), лимит 3 плитки |
| `anchoredDropdownStyles.ts`, `anchorRect.ts` | Стили хрома портала и тип `AnchorRect` |

Публичный API слайса (`index.ts`): `AnchoredDropdown`, `MenuDropdown`, `computeMenuPosition`, `MENU_CORNER_RADIUS`, `useMenuAnimations`, `useMenuPresence` и типы `AnchorRect`, `MenuItem`, `MenuDropdownModel`, `MenuPrimaryAction`.

## Модель данных

`MenuDropdown` принимает либо `groups` (массив секций), либо легаси-`items` (рендерится как одна ведущая группа), плюс `primaryActions` — до трёх плиток быстрых действий. Иконка выбирается семейством (`iconFamily`): по умолчанию `ionicons`, для `material-community` семейство обязательно — типы не дают перепутать имена глифов.

```ts
import { MenuDropdown, type MenuDropdownModel } from 'shared/ui/menu'

const menu: MenuDropdownModel = {
  primaryActions: [
    { icon: 'heart-outline', label: 'Избранное', onPress: toggleFavorite },
    { icon: 'share-outline', label: 'Поделиться', onPress: openShare },
    { icon: 'cloud-download-outline', label: 'В офлайн', onPress: toggleCache },
  ],
  groups: [
    [{ icon: 'add-outline', text: 'Добавить в плейлист', onPress: addToPlaylist }],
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
- Пока высота не измерена, поверхность имеет `opacity: 0` и `pointerEvents='none'` (`isMeasured`/`isOpen`); на TV в этот момент к `Animated.View` не применяется анимированный стиль, чтобы не перебить гейт.

## Анимации (Reanimated)

Одна поверхность меню = `scale` / `opacity` / `dimOpacity` + drag-значения (`dragY`, `contentY`, `jellyScaleX/Y`, `jellyRadius`) + touch glow (`glowOpacity`, `glowX`, `glowY`). Worklet-формулы живут в `computeMenuEntrance.ts` и `computeMenuAnimation.ts` и покрыты юнит-тестами.

- **Вход (droplet):** после первого ненулевого `onLayout` (`menuHeight > 0`, `hasOpened`-guard) — `scale` 0.2 → 1 через `withTiming(220 мс, Easing.out(Easing.cubic))` (быстрое ease-out раскрытие, точно приходит в 1 без пружинного овершута), `opacity` 0 → 1 за 100 мс, `dimOpacity` 0 → 0.25 за 150 мс. Opacity завершается раньше масштаба, поэтому рост виден (меню появляется, пока ещё растёт). Пивот у якоря — сдвиг `translate = (1 − scale) × (anchorCenter − menuCenter)` (`computeMenuEntrance.ts`) — без `transformOrigin`, одинаково на нативе и web.
  - **Gooey-морф углов (droplet):** четыре угла анимируются long-form свойствами (без shorthand `borderRadius` в animated-стиле) от того же `scale` (`s = clamp((1-scale)/(1-0.2),0,1)`, без новых shared values/worklet'ов): `TL = 22+20s`, `TR = 22+6s`, `BR = 22+20s`, `BL = 22+6s` (чередующееся вздутие), плюс антифазный wobble по осям `scaleX *= 1 + 0.04*sin(s*2π)`, `scaleY *= 1 - 0.04*sin(s*2π)`. В покое (`s=0`) все углы ровно 22, wobble = 0. Морф накладывается на jelly-дельту радиуса при drag.
- **Выход:** `runMenuClose` схлопывает `scale`/`opacity` к 0.2/0 через `withTiming(220, Easing.in(Easing.ease))`, затемнение гаснет за 150 мс; размонтирование — по `finished`-колбэку анимации `opacity` через `scheduleOnRN` (не синхронный вызов JS из worklet'а). Прерывание (`finished=false`) не вызывает `done`.
- **Фазы жизни:** `useMenuPresence` держит `'open' | 'closing' | null`; `requestClose` срабатывает только в `'open'`, все close-триггеры (фон, web Escape, аппаратный Back/`Modal.onRequestClose`, повторный `onClose`) во время `'closing'` игнорируются — второй анимации и повторного открытия нет. Стрелочная навигация (`useMenuArrowFocus`) взводится только в фазе `'open'` — в `'closing'` стрелки уже не маршрутизируются (у `AnchoredDropdown` и `PlayerMenuSheet` одинаково).
- **Pinned rubber-band (iOS-стиль, два слоя):** pan-жест (`Gesture.Pan`, `activeOffsetY ±15`, `failOffsetX ±15`) существует только когда `!isTV && menuHeight < viewportHeight − 2*gap` — меню помещается без внутреннего скролла. Свободного 1:1-хода НЕТ: меню визуально «пришпилено». С первого пикселя drag — rubber-band с демпфированием 30 % от сырого смещения: контейнер `rubberBandOffset(dragPx)` ограничен 10 px, контент `contentRubberBandOffset(dragPx)` скользит внутри до 30 px (контент опережает контейнер), деформация `computeJelly` — прогресс `clamp(overDrag/60, 0, 1)`, `k = 0.08p`, `scaleY = 1 + k`, радиус `22 × (1 + 0.5p)`. Ширина зависит от направления тяги: вниз — сужение (`scaleX = 1 − k`), вверх — расширение (`scaleX = 1 + k`); высота всегда растёт. Отпускание: offsets (контейнер/контент) возвращаются near-critically damped пружиной (`MENU_SETTLE_OFFSETS_SPRING`, stiffness 380, damping 36, ratio ≈0.92 — сразу, с крошечной попутной инерцией), а deform (scaleX/scaleY/radius) — более мягкой (`MENU_SETTLE_DEFORM_SPRING`, stiffness 380, damping 28, ratio ≈0.72) с одноразовой компенсацией размера (один пересчёт покоя в противоположную сторону, без маятника).

  | Перетяг | Контейнер (доп.) | Контент (доп.) | scaleX | scaleY | радиус |
  | --- | --- | --- | --- | --- | --- |
  | Тянем вниз | ≤10 px (сразу rubber-band) | ≤30 px | `1 − k` (сужается) | `1 + k` | `22 × (1 + 0.5p)` |
  | Тянем вверх | ≤10 px (сразу rubber-band) | ≤30 px | `1 + k` (расширяется) | `1 + k` | `22 × (1 + 0.5p)` |
  | Покой | 0 | 0 | `1` | `1` | `22` |
- **Touch glow:** во время активного pan-жеста (после `onStart`) под пальцем появляется мягкое белое свечение: круг 120 px с радиальным градиентом (`backgroundImage: 'radial-gradient(...)'`), позиция следует за `event.x`/`event.y` в локальных координатах поверхности, `opacity` 0 → 1 за 100 мс на старте и → 0 за 150 мс на `onFinalize` (worklet-драйв shared values, без JS-состояния). Свечение лежит внутри поверхности меню, обрезается `overflow: 'hidden'` её скруглённых границ, `pointerEvents='none'`; на TV не рендерится, у скроллящихся (без pan) меню прозрачность остаётся 0.
- **Длинные меню** (переполнение по `maxHeight`) получают нативный внутренний скролл вместо drag/jelly — pan/scroll-конкуренции нет (долг — [`debt.md`](../debt.md) → «Меню (dropdown)», jelly-over-scroll).
- **TV:** анимации отключены (значения покоятся на полном масштабе/непрозрачности, затемнение сразу 0.25), закрытие синхронное, pan-жест не монтируется, `GestureHandlerRootView` не оборачивает `Modal`.

### Паритет PlayerMenuSheet

`PlayerMenuSheet` (меню полноэкранного плеера / anchored-вариант, без `Modal`) использует тот же kernel (`useMenuAnimations`/`useMenuPresence`/`computeMenuPosition`), тот же контракт вьюпорта (`getMenuViewport` + `useWindowDimensions` fallback) и рендерит полный набор эффектов: `MenuTouchGlow` + `contentAnimatedStyle` на обёртке контента + анимированный радиус (`menuRadiusStyle`, long-form corners) на узле, который реально рисует фон (`PlayerMenuContent`, `overflow: hidden`), а не на прозрачном wrapper. Поэтому droplet-вход, pinned rubber-band, glow и морф радиуса видны и здесь.

## Фокус и навигация

- **Web-клавиатура:** `useMenuArrowFocus` (`shared/lib/arrow-group`) вешает roving-модель на пункты меню; при клавиатурной модальности открытие фокусирует первый `menuitem`, открытие тапом/кликом — нет. `←`/`→` ровят внутри сетки primary-действий с заворотом, `↑`/`↓` мостят сетку ↔ секции (`menuArrowFocus.lib.ts`); `Tab` выходит из меню, `role='menu'`/`role='menuitem'`. Подробности — [`tv-navigation.md`](./tv-navigation.md) → «Группы стрелок и меню».
- **TV:** `MenuFocusTrap` (`TVFocusGuideView` с `autoFocus` и всеми `trapFocus*`) удерживает фокус внутри меню; одноразовый `hasTVPreferredFocus` взводится после первого ненулевого layout (`useTvMenuFocus`), закрытие возвращает фокус на триггер через `returnFocusRef` (`requestNativeFocus`). Сетка плиток и строки обходятся нативным пространственным `FocusFinder` (явных `nextFocus*`-тегов у пунктов меню нет). Полное описание TV-фокуса меню — [`tv-navigation.md`](./tv-navigation.md) → «Фокус меню на TV»; смоук 2D-сетки на устройстве — [`debt.md`](../debt.md) → «Меню (dropdown)».
- **Возврат фокуса на web** после закрытия меню, открытого с клавиатуры, не реализован (фокус падает на `body`) — также в [`debt.md`](../debt.md) → «Меню (dropdown)».
- **Web Escape:** `AnchoredDropdown` регистрирует слой в общем стеке `shared/lib/escape-key` (`useEscapeKey`, только web, пока меню открыто). Backdrop'ы меню `tabIndex={-1}`/`focusable={false}` и в Tab-цикл не входят (см. [`web.md`](./web.md)).

## Потребители

| Потребитель | Что открывает |
| --- | --- |
| `src/entities/track-list/ui/TracksListItemContextMenu.tsx` (раскладка — `trackMenuLayout.ts`) | Контекстное меню строки трека (долгий тап / правый клик на десктоп-вебе / `MENU` на TV): сетка «Избранное / Поделиться / В офлайн», секции с подзаголовками, модалка «Поделиться» |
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
