import { Gesture, type GestureType } from 'react-native-gesture-handler'
import { withSequence, withTiming } from 'react-native-reanimated'
import { computeJelly, contentRubberBandOffset, rubberBandOffset } from './computeMenuAnimation'
import {
  MENU_SETTLE_OVERSHOOT_CONTAINER_MAX_PX,
  MENU_SETTLE_OVERSHOOT_CONTENT_MAX_PX,
  MENU_SETTLE_OVERSHOOT_DEFORM_RATIO,
  MENU_SETTLE_OVERSHOOT_EASING,
  MENU_SETTLE_OVERSHOOT_MS,
  MENU_SETTLE_OVERSHOOT_RATIO,
  MENU_SETTLE_RETURN_EASING,
  MENU_SETTLE_RETURN_MS,
  MENU_TOUCH_GLOW_FADE_IN_MS,
  MENU_TOUCH_GLOW_FADE_OUT_MS,
} from './menuConstants'
import { type MenuDragValues } from './useMenuDragValues'

// Directional gate: vertical travel claims the drag; horizontal travel past
// the same slop fails the pan so sideways swipes never engage it.
const DRAG_OFFSET = 15

// Offset settle target: `MENU_SETTLE_OVERSHOOT_RATIO` of the pull, capped in
// px and signed against the drag direction (pull down overshoots upward).
const offsetSettleTarget = (current: number, maxPx: number): number => {
  'worklet'
  if (current === 0) return 0
  const magnitude = Math.min(Math.abs(current) * MENU_SETTLE_OVERSHOOT_RATIO, maxPx)
  return current > 0 ? -magnitude : magnitude
}

// Deform settle target: crosses rest to the opposite side by
// `MENU_SETTLE_OVERSHOOT_DEFORM_RATIO` of the displaced delta.
const deformSettleTarget = (current: number, rest: number): number => {
  'worklet'
  return rest - MENU_SETTLE_OVERSHOOT_DEFORM_RATIO * (current - rest)
}

// Two-phase deterministic settle: ease-out to the overshoot, then back to rest.
const settleThrough = (overshoot: number, rest: number) => {
  'worklet'
  return withSequence(
    withTiming(overshoot, {
      duration: MENU_SETTLE_OVERSHOOT_MS,
      easing: MENU_SETTLE_OVERSHOOT_EASING,
    }),
    withTiming(rest, { duration: MENU_SETTLE_RETURN_MS, easing: MENU_SETTLE_RETURN_EASING }),
  )
}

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
      // Deterministic single overshoot past rest, then back — no springs.
      const dragOvershoot = offsetSettleTarget(
        drag.dragY.value,
        MENU_SETTLE_OVERSHOOT_CONTAINER_MAX_PX,
      )
      const contentOvershoot = offsetSettleTarget(
        drag.contentY.value,
        MENU_SETTLE_OVERSHOOT_CONTENT_MAX_PX,
      )
      drag.dragY.value = settleThrough(dragOvershoot, 0)
      drag.contentY.value = settleThrough(contentOvershoot, 0)
      // Deform crosses rest once (size compensation), then returns to rest.
      drag.jellyScaleX.value = settleThrough(deformSettleTarget(drag.jellyScaleX.value, 1), 1)
      drag.jellyScaleY.value = settleThrough(deformSettleTarget(drag.jellyScaleY.value, 1), 1)
      drag.jellyRadius.value = settleThrough(
        deformSettleTarget(drag.jellyRadius.value, baseRadius),
        baseRadius,
      )
      drag.glowOpacity.value = withTiming(0, { duration: MENU_TOUCH_GLOW_FADE_OUT_MS })
    })
