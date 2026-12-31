import { Easing, type SharedValue, withTiming } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import {
  MENU_CLOSE_MS,
  MENU_CORNER_RADIUS,
  MENU_DIM_FADE_MS,
  MENU_ENTRANCE_START_SCALE,
} from './menuConstants'

/**
 * Exit animation of one menu surface: collapses scale/opacity toward the
 * anchor while the backdrop dim fades out. Only the withTiming completion of
 * the opacity collapse reports `done`, and only when the animation was not
 * interrupted (`finished=false` leaves the caller's close phase intact).
 * @param values - Shared values owned by the menu surface.
 * @param values.dimOpacity - Backdrop dim opacity.
 * @param values.dragY - Drag translation, reset on completion.
 * @param values.jellyRadius - Jelly corner radius, reset on completion.
 * @param values.jellyScaleX - Jelly horizontal scale, reset on completion.
 * @param values.jellyScaleY - Jelly vertical scale, reset on completion.
 * @param values.opacity - Menu container opacity.
 * @param values.scale - Menu entrance scale.
 * @param done - Called once the collapse has actually finished.
 */
export const runMenuClose = (
  {
    dimOpacity,
    dragY,
    jellyRadius,
    jellyScaleX,
    jellyScaleY,
    opacity,
    scale,
  }: {
    dimOpacity: SharedValue<number>
    dragY: SharedValue<number>
    jellyRadius: SharedValue<number>
    jellyScaleX: SharedValue<number>
    jellyScaleY: SharedValue<number>
    opacity: SharedValue<number>
    scale: SharedValue<number>
  },
  done: () => void,
) => {
  const collapse = { duration: MENU_CLOSE_MS, easing: Easing.in(Easing.ease) }

  scale.value = withTiming(MENU_ENTRANCE_START_SCALE, collapse)
  dimOpacity.value = withTiming(0, { duration: MENU_DIM_FADE_MS })
  opacity.value = withTiming(0, collapse, finished => {
    'worklet'
    if (!finished) return
    dragY.value = 0
    jellyScaleX.value = 1
    jellyScaleY.value = 1
    jellyRadius.value = MENU_CORNER_RADIUS
    scheduleOnRN(done)
  })
}
