import { Easing, type SharedValue, withTiming } from 'react-native-reanimated'
import { type AnchorRect } from './anchorRect'
import { clampMenuStartScale } from './computeMenuEntrance'
import {
  MENU_DIM_FADE_MS,
  MENU_DIM_OPACITY,
  MENU_ENTRANCE_CORNER_EASING,
  MENU_ENTRANCE_CORNER_MS,
  MENU_ENTRANCE_START_SCALE,
  MENU_ENTRANCE_START_SCALE_MAX,
  MENU_ENTRANCE_START_SCALE_MIN,
  MENU_OPEN_INITIAL_OPACITY,
  MENU_OPEN_OPAQUE_MS,
  MENU_OPEN_SCALE_MS,
} from './menuConstants'

/**
 * Entrance animation of one menu surface: morphs from the trigger button
 * (scale matched to the anchor width) while the corner driver runs its own,
 * slower timeline so the gooey corner wobble outlives the scale landing.
 * @param values - Shared values owned by the menu surface.
 * @param values.anchorRect - Trigger anchor rect in window coordinates.
 * @param values.cornerS - Corner morph circle-ness (1 = circle, 0 = rest).
 * @param values.dimOpacity - Backdrop dim opacity.
 * @param values.menuWidth - Measured menu width in px.
 * @param values.opacity - Menu container opacity.
 * @param values.scale - Menu entrance scale.
 * @param values.startScale - Entrance start scale (anchor width / menu width).
 */
export const runMenuEntrance = ({
  anchorRect,
  cornerS,
  dimOpacity,
  menuWidth,
  opacity,
  scale,
  startScale,
}: {
  anchorRect: AnchorRect | null
  cornerS: SharedValue<number>
  dimOpacity: SharedValue<number>
  menuWidth: number
  opacity: SharedValue<number>
  scale: SharedValue<number>
  startScale: SharedValue<number>
}) => {
  // Morph origin = trigger button: start width matches anchor width.
  const next = clampMenuStartScale(
    anchorRect?.width ?? 0,
    menuWidth,
    MENU_ENTRANCE_START_SCALE,
    MENU_ENTRANCE_START_SCALE_MIN,
    MENU_ENTRANCE_START_SCALE_MAX,
  )
  startScale.value = next
  scale.value = next
  cornerS.value = 1
  scale.value = withTiming(1, { duration: MENU_OPEN_SCALE_MS, easing: Easing.out(Easing.cubic) })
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
