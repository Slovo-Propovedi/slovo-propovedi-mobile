import { Gesture, type GestureType } from 'react-native-gesture-handler'
import { withSpring, withTiming } from 'react-native-reanimated'
import { computeJelly, contentRubberBandOffset, rubberBandOffset } from './computeMenuAnimation'
import {
  MENU_SETTLE_SPRING,
  MENU_TOUCH_GLOW_FADE_IN_MS,
  MENU_TOUCH_GLOW_FADE_OUT_MS,
} from './menuConstants'
import { type MenuDragValues } from './useMenuDragValues'

// Directional gate: vertical travel claims the drag; horizontal travel past
// the same slop fails the pan so sideways swipes never engage it.
const DRAG_OFFSET = 15

/**
 * Vertical drag of the open menu with a two-layer rubber-band: the finger
 * tracks the container 1:1 inside the free space toward that edge; past it the
 * container is capped at `MENU_RUBBER_BAND_CONTAINER_PX` extra travel while
 * the content layer slides inside it up to `MENU_RUBBER_BAND_CONTENT_PX` in
 * the same direction, and `computeJelly` narrows the width at the top edge or
 * widens it at the bottom edge while growing the height. Releasing springs
 * drag, content and jelly back to rest together. A soft touch glow follows the
 * finger (surface-local coordinates) while the pan is active.
 * @param params - Drag shared values, free-space limits and drag enablement.
 * @param params.baseRadius - Resting corner radius of the menu.
 * @param params.canDrag - False when the menu scrolls internally (or on TV).
 * @param params.downLimit - Free space toward the bottom edge in px.
 * @param params.drag - Shared values driven by the drag.
 * @param params.upLimit - Free space toward the top edge in px.
 * @returns The pan gesture to attach over the menu container.
 */
export const createMenuPanGesture = ({
  baseRadius,
  canDrag,
  downLimit,
  drag,
  upLimit,
}: {
  baseRadius: number
  canDrag: boolean
  downLimit: number
  drag: MenuDragValues
  upLimit: number
}): GestureType =>
  Gesture.Pan()
    .enabled(canDrag)
    .activeOffsetY([-DRAG_OFFSET, DRAG_OFFSET])
    .failOffsetX([-DRAG_OFFSET, DRAG_OFFSET])
    .onStart(event => {
      'worklet'
      drag.dragStart.value = drag.dragY.value
      drag.glowX.value = event.x
      drag.glowY.value = event.y
      drag.glowOpacity.value = withTiming(1, { duration: MENU_TOUCH_GLOW_FADE_IN_MS })
    })
    .onChange(event => {
      'worklet'
      const raw = drag.dragStart.value + event.translationY
      const edge = raw < 0 ? 'top' : 'bottom'
      const limit = edge === 'top' ? upLimit : downLimit
      const overDrag = Math.max(0, Math.abs(raw) - limit)
      drag.dragY.value = rubberBandOffset(raw, limit)
      drag.contentY.value = contentRubberBandOffset(raw, limit)
      drag.glowX.value = event.x
      drag.glowY.value = event.y
      const jelly = computeJelly({ baseRadius, edge, overDrag })
      drag.jellyScaleX.value = jelly.scaleX
      drag.jellyScaleY.value = jelly.scaleY
      drag.jellyRadius.value = jelly.borderRadius
    })
    .onFinalize(() => {
      'worklet'
      drag.dragY.value = withSpring(0, MENU_SETTLE_SPRING)
      drag.contentY.value = withSpring(0, MENU_SETTLE_SPRING)
      drag.jellyScaleX.value = withSpring(1, MENU_SETTLE_SPRING)
      drag.jellyScaleY.value = withSpring(1, MENU_SETTLE_SPRING)
      drag.jellyRadius.value = withSpring(baseRadius, MENU_SETTLE_SPRING)
      drag.glowOpacity.value = withTiming(0, { duration: MENU_TOUCH_GLOW_FADE_OUT_MS })
    })
