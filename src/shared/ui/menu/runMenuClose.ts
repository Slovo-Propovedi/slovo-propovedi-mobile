import { Easing, type SharedValue, withTiming } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { MENU_CLOSE_MS, MENU_CORNER_RADIUS, MENU_DIM_FADE_MS } from './menuConstants'
import { type MenuDragValues } from './useMenuDragValues'

/**
 * Exit animation of one menu surface: collapses scale/opacity toward the
 * anchor while the backdrop dim fades out. Only the withTiming completion of
 * the opacity collapse reports `done`, and only when the animation was not
 * interrupted (`finished=false` leaves the caller's close phase intact).
 * @param values - Shared values owned by the menu surface.
 * @param values.dimOpacity - Backdrop dim opacity.
 * @param values.drag - Drag shared values, reset on completion.
 * @param values.opacity - Menu container opacity.
 * @param values.scale - Menu entrance scale.
 * @param values.startScale - Entrance start scale to collapse back to.
 * @param done - Called once the collapse has actually finished.
 */
export const runMenuClose = (
  {
    dimOpacity,
    drag,
    opacity,
    scale,
    startScale,
  }: {
    dimOpacity: SharedValue<number>
    drag: MenuDragValues
    opacity: SharedValue<number>
    scale: SharedValue<number>
    startScale: SharedValue<number>
  },
  done: () => void,
) => {
  const collapse = { duration: MENU_CLOSE_MS, easing: Easing.in(Easing.ease) }

  scale.value = withTiming(startScale.value, collapse)
  dimOpacity.value = withTiming(0, { duration: MENU_DIM_FADE_MS })
  opacity.value = withTiming(0, collapse, finished => {
    'worklet'
    if (!finished) return
    drag.contentY.value = 0
    drag.dragY.value = 0
    drag.jellyScaleX.value = 1
    drag.jellyScaleY.value = 1
    drag.jellyRadius.value = MENU_CORNER_RADIUS
    scheduleOnRN(done)
  })
}
