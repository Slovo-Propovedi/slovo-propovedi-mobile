import { Easing, type SharedValue, withDelay, withTiming } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import {
  MENU_CLOSE_FINAL_OPACITY,
  MENU_CLOSE_MS,
  MENU_CLOSE_OPACITY_HOLD_RATIO,
  MENU_CLOSE_RADIUS_MS,
  MENU_CORNER_RADIUS,
  MENU_RADIUS_MORPH_EASING,
} from './menuConstants'
import { type MenuDragValues } from './useMenuDragValues'

/**
 * Exit animation of one menu surface: collapses the size-driven shape back
 * into the trigger-sized circle (progress 1 -> 0). The radius starts moving
 * to the button circle immediately at close and arrives before the size
 * collapse ends, so the rest of the collapse proceeds with the circle radius.
 * Opacity holds 1 for the bulk of the shrink and only the last stretch turns
 * the bubble semi-transparent (mirror of the open blink). Only the withTiming
 * completion of the opacity fade reports `done` — the delay + fade spans the
 * whole collapse, so unmount still lands at the end — and only when the
 * animation was not interrupted (`finished=false` leaves the caller's close
 * phase intact).
 * @param values - Shared values owned by the menu surface.
 * @param values.cornerS - Radius driver (driven back to the circle start).
 * @param values.drag - Drag shared values, reset on completion.
 * @param values.opacity - Menu container opacity.
 * @param values.progress - Shape morph progress (1 = menu, 0 = button circle).
 * @param done - Called once the collapse has actually finished.
 */
export const runMenuClose = (
  {
    cornerS,
    drag,
    opacity,
    progress,
  }: {
    cornerS: SharedValue<number>
    drag: MenuDragValues
    opacity: SharedValue<number>
    progress: SharedValue<number>
  },
  done: () => void,
) => {
  const collapse = { duration: MENU_CLOSE_MS, easing: Easing.in(Easing.ease) }
  const holdMs = Math.round(MENU_CLOSE_MS * MENU_CLOSE_OPACITY_HOLD_RATIO)
  const fadeMs = MENU_CLOSE_MS - holdMs

  progress.value = withTiming(0, collapse)
  // Radius rounds to the button circle right at the start, landing before the
  // size collapse finishes so the rest of the shrink happens in circle form.
  cornerS.value = withTiming(1, {
    duration: MENU_CLOSE_RADIUS_MS,
    easing: MENU_RADIUS_MORPH_EASING,
  })
  opacity.value = withDelay(
    holdMs,
    withTiming(MENU_CLOSE_FINAL_OPACITY, { duration: fadeMs }, finished => {
      'worklet'
      if (!finished) return
      drag.contentY.value = 0
      drag.dragY.value = 0
      drag.jellyScaleX.value = 1
      drag.jellyScaleY.value = 1
      drag.jellyRadius.value = MENU_CORNER_RADIUS
      scheduleOnRN(done)
    }),
  )
}
