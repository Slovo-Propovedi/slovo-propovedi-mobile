import { Gesture, type GestureType } from 'react-native-gesture-handler'
import { withSpring, withTiming } from 'react-native-reanimated'
import { computeJelly, contentRubberBandOffset, rubberBandOffset } from './computeMenuAnimation'
import {
  MENU_SETTLE_DEFORM_SPRING,
  MENU_SETTLE_OFFSETS_SPRING,
  MENU_TOUCH_GLOW_FADE_IN_MS,
  MENU_TOUCH_GLOW_FADE_OUT_MS,
} from './menuConstants'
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
 * height. Releasing returns offsets immediately with a tiny follow-through and
 * lets the deform cross rest once (size-compensation arc) before settling — no
 * back-and-forth wobble. A soft touch glow follows the finger while active.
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
      const pull = raw < 0 ? 'up' : 'down'
      const overDrag = Math.abs(raw)
      drag.dragY.value = rubberBandOffset(raw)
      drag.contentY.value = contentRubberBandOffset(raw)
      drag.glowX.value = event.x
      drag.glowY.value = event.y
      const jelly = computeJelly({ baseRadius, overDrag, pull })
      drag.jellyScaleX.value = jelly.scaleX
      drag.jellyScaleY.value = jelly.scaleY
      drag.jellyRadius.value = jelly.borderRadius
    })
    .onFinalize(() => {
      'worklet'
      // Offsets: near-critically damped — fast return, tiny follow-through.
      drag.dragY.value = withSpring(0, MENU_SETTLE_OFFSETS_SPRING)
      drag.contentY.value = withSpring(0, MENU_SETTLE_OFFSETS_SPRING)
      // Deform: softer spring overshoots rest once (size compensation), then settles.
      drag.jellyScaleX.value = withSpring(1, MENU_SETTLE_DEFORM_SPRING)
      drag.jellyScaleY.value = withSpring(1, MENU_SETTLE_DEFORM_SPRING)
      drag.jellyRadius.value = withSpring(baseRadius, MENU_SETTLE_DEFORM_SPRING)
      drag.glowOpacity.value = withTiming(0, { duration: MENU_TOUCH_GLOW_FADE_OUT_MS })
    })
