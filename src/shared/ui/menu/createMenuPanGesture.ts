import { Gesture, type GestureType } from 'react-native-gesture-handler'
import { withTiming } from 'react-native-reanimated'
import { applyMenuDragPath } from './applyMenuDragPath'
import { MENU_TOUCH_GLOW_FADE_IN_MS, MENU_TOUCH_GLOW_FADE_OUT_MS } from './menuConstants'
import { runMenuSettle } from './runMenuSettle'
import { type MenuDragValues } from './useMenuDragValues'

// Directional gate: vertical travel claims the drag; horizontal travel past
// the same slop fails the pan so sideways swipes never engage it.
const DRAG_OFFSET = 15

/**
 * Vertical drag of the open menu with a pinned iOS-style rubber-band: from the
 * very first pixel the container barely moves (capped at
 * `MENU_RUBBER_BAND_CONTAINER_PX`) while the content layer slides inside it up
 * to `MENU_RUBBER_BAND_CONTENT_PX` in the same direction, and `computeJelly`
 * narrows the width on a pull down or widens it on a pull up while growing the
 * height. Releasing returns offsets deterministically with exactly one
 * overshoot past rest (two timing phases, no spring) and lets the deform cross
 * rest once (size-compensation arc) before settling — no back-and-forth wobble.
 * A soft touch glow follows the finger while active.
 * @param params - Drag shared values and drag enablement.
 * @param params.baseRadius - Resting corner radius of the menu.
 * @param params.canDrag - False when the menu scrolls internally (or on TV).
 * @param params.drag - Shared values driven by the drag.
 * @returns The pan gesture to attach over the menu container.
 */
export const createMenuPanGesture = ({
  baseRadius,
  canDrag,
  drag,
}: {
  baseRadius: number
  canDrag: boolean
  drag: MenuDragValues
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
      applyMenuDragPath({ baseRadius, drag, raw })
      drag.glowX.value = event.x
      drag.glowY.value = event.y
    })
    .onFinalize(() => {
      'worklet'
      // Deterministic single overshoot past rest, then back — no springs.
      runMenuSettle({ baseRadius, drag })
      drag.glowOpacity.value = withTiming(0, { duration: MENU_TOUCH_GLOW_FADE_OUT_MS })
    })
