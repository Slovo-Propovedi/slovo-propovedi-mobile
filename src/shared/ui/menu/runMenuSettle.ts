import { withSequence, withTiming } from 'react-native-reanimated'
import {
  MENU_SETTLE_OVERSHOOT_CONTAINER_MAX_PX,
  MENU_SETTLE_OVERSHOOT_CONTENT_MAX_PX,
  MENU_SETTLE_OVERSHOOT_DEFORM_RATIO,
  MENU_SETTLE_OVERSHOOT_EASING,
  MENU_SETTLE_OVERSHOOT_MS,
  MENU_SETTLE_OVERSHOOT_RATIO,
  MENU_SETTLE_RETURN_EASING,
  MENU_SETTLE_RETURN_MS,
} from './menuConstants'
import { type MenuDragValues } from './useMenuDragValues'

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
const settleThrough = (overshoot: number, rest: number): number => {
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
 * Deterministic release settle of the jelly shared values (no springs): every
 * value animates through rest to one opposite overshoot, then back to rest.
 * Shared by the pan release, the wheel idle timeout and every jelly pulse.
 * @param params - Shared values to settle and the resting corner radius.
 * @param params.baseRadius - Resting corner radius of the menu.
 * @param params.drag - Shared values driven by the drag/pulse.
 */
export const runMenuSettle = ({
  baseRadius,
  drag,
}: {
  baseRadius: number
  drag: MenuDragValues
}): void => {
  'worklet'
  const dragOvershoot = offsetSettleTarget(drag.dragY.value, MENU_SETTLE_OVERSHOOT_CONTAINER_MAX_PX)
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
}
