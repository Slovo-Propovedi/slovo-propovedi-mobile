import { Easing, type SharedValue, withTiming } from 'react-native-reanimated'
import {
  MENU_DIM_FADE_MS,
  MENU_DIM_OPACITY,
  MENU_ENTRANCE_CORNER_EASING,
  MENU_ENTRANCE_CORNER_MS,
  MENU_OPEN_INITIAL_OPACITY,
  MENU_OPEN_OPAQUE_MS,
  MENU_OPEN_SCALE_MS,
} from './menuConstants'

/**
 * Entrance animation of one menu surface: morphs the surface's own width and
 * height from the trigger-sized circle to the measured menu box while the
 * corner driver runs its own, slower timeline so the gooey corner wobble
 * outlives the size landing.
 * @param values - Shared values owned by the menu surface.
 * @param values.cornerS - Corner morph circle-ness (1 = circle, 0 = rest).
 * @param values.dimOpacity - Backdrop dim opacity.
 * @param values.opacity - Menu container opacity.
 * @param values.progress - Shape morph progress (0 = button circle, 1 = menu).
 */
export const runMenuEntrance = ({
  cornerS,
  dimOpacity,
  opacity,
  progress,
}: {
  cornerS: SharedValue<number>
  dimOpacity: SharedValue<number>
  opacity: SharedValue<number>
  progress: SharedValue<number>
}) => {
  progress.value = 0
  progress.value = withTiming(1, { duration: MENU_OPEN_SCALE_MS, easing: Easing.out(Easing.cubic) })
  cornerS.value = 1
  cornerS.value = withTiming(0, {
    duration: MENU_ENTRANCE_CORNER_MS,
    easing: MENU_ENTRANCE_CORNER_EASING,
  })
  // Bubble pops in AT the button as a semi-transparent circle (no fade from 0),
  // then snaps opaque so ~95% of the timeline is visible opaque growth.
  opacity.value = MENU_OPEN_INITIAL_OPACITY
  opacity.value = withTiming(1, { duration: MENU_OPEN_OPAQUE_MS })
  dimOpacity.value = withTiming(MENU_DIM_OPACITY, { duration: MENU_DIM_FADE_MS })
}
