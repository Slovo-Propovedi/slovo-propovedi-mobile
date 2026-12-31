import { Gesture, type GestureType } from 'react-native-gesture-handler'
import { withSpring, withTiming } from 'react-native-reanimated'
import { computeJelly, rubberBandOffset } from './computeMenuAnimation'
import { MENU_TOUCH_GLOW_FADE_IN_MS, MENU_TOUCH_GLOW_FADE_OUT_MS } from './menuConstants'
import { type MenuDragValues } from './useMenuDragValues'

const SETTLE_SPRING = { damping: 20, stiffness: 220 }
// Directional gate: vertical travel claims the drag; horizontal travel past
// the same slop fails the pan so sideways swipes never engage it.
const DRAG_OFFSET = 15

/**
 * Vertical drag of the open menu: the finger tracks 1:1 inside the free space
 * toward that edge, rubber-bands past it and squashes the menu through
 * `computeJelly`; releasing springs drag and jelly back to rest. A soft touch
 * glow follows the finger (surface-local coordinates) while the pan is active.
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
      const limit = raw < 0 ? upLimit : downLimit
      drag.dragY.value = rubberBandOffset(raw, limit)
      drag.glowX.value = event.x
      drag.glowY.value = event.y
      const overDrag = Math.max(0, Math.abs(raw) - limit)
      const jelly = computeJelly({ baseRadius, overDrag })
      drag.jellyScaleX.value = jelly.scaleX
      drag.jellyScaleY.value = jelly.scaleY
      drag.jellyRadius.value = jelly.borderRadius
    })
    .onFinalize(() => {
      'worklet'
      drag.dragY.value = withSpring(0, SETTLE_SPRING)
      drag.jellyScaleX.value = withSpring(1, SETTLE_SPRING)
      drag.jellyScaleY.value = withSpring(1, SETTLE_SPRING)
      drag.jellyRadius.value = withSpring(baseRadius, SETTLE_SPRING)
      drag.glowOpacity.value = withTiming(0, { duration: MENU_TOUCH_GLOW_FADE_OUT_MS })
    })
