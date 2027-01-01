import { Easing, type SharedValue, withDelay, withTiming } from 'react-native-reanimated'
import {
  MENU_OPEN_INITIAL_OPACITY,
  MENU_OPEN_OPAQUE_MS,
  MENU_OPEN_SCALE_MS,
  MENU_RADIUS_MORPH_EASING,
  MENU_RADIUS_MORPH_MS,
} from './menuConstants'

/**
 * Entrance animation of one menu surface: morphs the surface's own width and
 * height from the trigger-sized circle to the measured menu box while holding
 * the corner radius at the button circle for the whole size morph (fluid-glass
 * growth; the gooey bulge is driven by the morph progress), then settles the
 * radius to the resting corner with a quick timing after the morph lands.
 * @param values - Shared values owned by the menu surface.
 * @param values.cornerS - Radius driver (1 = circle, 0 = rest).
 * @param values.opacity - Menu container opacity.
 * @param values.progress - Shape morph progress (0 = button circle, 1 = menu).
 */
export const runMenuEntrance = ({
  cornerS,
  opacity,
  progress,
}: {
  cornerS: SharedValue<number>
  opacity: SharedValue<number>
  progress: SharedValue<number>
}) => {
  progress.value = 0
  progress.value = withTiming(1, { duration: MENU_OPEN_SCALE_MS, easing: Easing.out(Easing.cubic) })
  cornerS.value = 1
  cornerS.value = withDelay(
    MENU_OPEN_SCALE_MS,
    withTiming(0, { duration: MENU_RADIUS_MORPH_MS, easing: MENU_RADIUS_MORPH_EASING }),
  )
  // Bubble pops in AT the button as a semi-transparent circle (no fade from 0),
  // then snaps opaque so ~95% of the timeline is visible opaque growth.
  opacity.value = MENU_OPEN_INITIAL_OPACITY
  opacity.value = withTiming(1, { duration: MENU_OPEN_OPAQUE_MS })
}
