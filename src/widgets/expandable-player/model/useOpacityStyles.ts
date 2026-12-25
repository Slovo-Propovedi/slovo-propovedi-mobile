import { type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { type CollapseHideThresholds } from '../lib/getCollapseHideThresholds'
import { getContainerOpacity, getMiniPlayerOpacity } from '../lib/getContainerOpacity'
import { getFlightEndOpacity } from '../lib/getFlightEndOpacity'
import { getFullscreenContentOpacity } from '../lib/getFullscreenContentOpacity'

// Collapse depth over which a group fades out once its hide threshold is crossed.
const COLLAPSE_HIDE_FADE_Q = 0.1
// Full-window dim at the fullscreen rest (the old early ramp reached this too).
const BACKDROP_DIM_OPACITY = 0.5

// `progress = 1 - q`: a group is opaque until its collapse-depth threshold is
// crossed, then fades to hidden over the fade window. Symmetric on expand — the
// same ramp runs when progress grows back through the window.
const collapseGroupOpacity = (progress: number, hideQ: number): number => {
  'worklet'
  const revealEnd = 1 - hideQ
  const revealStart = revealEnd - COLLAPSE_HIDE_FADE_Q

  if (progress >= revealEnd) return 1
  if (progress <= revealStart) return 0

  return (progress - revealStart) / COLLAPSE_HIDE_FADE_Q
}

/**
 * Opacity animated styles for the fullscreen content groups that hide before the
 * whole content does (cover, then header).
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param thresholds - Collapse depths at which the cover and header start fading out.
 * @param thresholds.coverHideQ - Collapse depth at which the cover starts fading out.
 * @param thresholds.headerHideQ - Collapse depth at which the header starts fading out.
 */
export const useCollapseHideStyles = (
  progress: SharedValue<number>,
  { coverHideQ, headerHideQ }: CollapseHideThresholds,
) => {
  const coverStyle = useAnimatedStyle(() => ({
    opacity: collapseGroupOpacity(progress.value, coverHideQ),
  }))
  const headerStyle = useAnimatedStyle(() => ({
    opacity: collapseGroupOpacity(progress.value, headerHideQ),
  }))

  return { coverStyle, headerStyle }
}

// Opacity animated styles for the expandable player layers.
// Extracted from useExpandAnimation to keep the main hook within the 130-line limit.
export const useOpacityStyles = (progress: SharedValue<number>) => {
  // The page dim behind the player ramps in only at the end of the flight, so
  // the growing sheet never darkens the page through its body.
  const backdropStyle = useAnimatedStyle(() => ({
    opacity: BACKDROP_DIM_OPACITY * getFlightEndOpacity(progress.value),
  }))
  // The pill shell fades out over the same early window as its own content, so
  // it is opaque at rest and never lingers as a ghost under the sheet.
  const miniStyle = useAnimatedStyle(() => ({
    opacity: getMiniPlayerOpacity(progress.value),
  }))
  // Content stays visible for the whole sheet flight; staged windows reveal the
  // individual controls and hide only at the collapsed rest.
  const fullStyle = useAnimatedStyle(() => ({
    opacity: getFullscreenContentOpacity(progress.value),
  }))
  // Sheet layers (background and fullscreen content) hide at the collapsed
  // rest; the persistent cover stays mounted and visible (clipped to the pill).
  const sheetVisibilityStyle = useAnimatedStyle(() => ({
    opacity: getContainerOpacity(progress.value),
  }))

  return {
    backdropStyle,
    fullStyle,
    miniStyle,
    sheetVisibilityStyle,
  }
}
